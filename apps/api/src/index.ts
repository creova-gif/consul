import express, { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import dotenv from 'dotenv';
import { orchestratorService } from './orchestrator/orchestrator.js';
import { whatsAppWebhookController } from './webhooks/whatsapp.js';
import { stripeWebhookController } from './webhooks/stripe.js';
import { aiProviderService } from './ai/provider.js';
import { requireApiKey, attachPrincipal, consulGuard, requireRole } from './middleware/auth.js';
import { bootstrap, register, login, logout } from './auth/auth.js';
import { localBackend, waitForRun } from './runtime/local-backend.js';
import { registerDefaultExecutors, resolverRunSpec, runAgentSync, supervisedResearchSpec } from './runtime/executors.js';
import { consulBrain } from './brain/brain.js';
import { consulDb } from './db/sqlite.js';
import { rateLimit, createRateLimiter } from './middleware/rate-limit.js';
import { validateIntakeApplication } from './agents/intake.js';
import { TOOL_REGISTRY, TIER_RANK } from './runtime/tool-registry.js';
import { EXECUTION_MODES, MODE_PRESETS, isExecutionMode } from './runtime/modes.js';
import { RunStatus } from './runtime/types.js';
import { AIProviderType } from './ai/types.js';
import { deleteEntity, getEntity, listDomain, listDomains, putEntity, VENTURE_DOMAINS, VentureDomain } from './venture/service.js';
import { decisionService } from './decisions/service.js';
import { vaultWebAuthn } from './agents/webauthn.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 8080;

const corsOrigins = (process.env.CONSUL_CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000').split(',');
app.use(cors({ origin: corsOrigins }));
// Stripe webhook needs the raw body for signature verification — mount the
// raw parser on that path alone, before the JSON parser consumes it.
app.use('/api/v1/webhooks/stripe', express.raw({ type: '*/*' }));
app.use(express.json());

if (!process.env.CONSUL_API_KEY) {
  console.warn(
    '[Auth] CONSUL_API_KEY is not set — orchestrator endpoints are unauthenticated ' +
    '(local dev mode). Set CONSUL_API_KEY to require Bearer auth.'
  );
}

// GCP Cloud Run Health Check
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'founderos-orchestrator',
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    activeAIProvider: process.env.AI_PROVIDER || 'simulation',
    gcpRegion: process.env.GCP_REGION || 'us-central1',
    storageMode: process.env.GOOGLE_CLOUD_PROJECT ? 'Firestore (ADC)' : 'InMemoryStateStore (Local)',
  });
});

// --- WhatsApp Webhook Routes ---
app.get('/api/v1/webhooks/whatsapp', whatsAppWebhookController.verifyWebhook);
app.post('/api/v1/webhooks/whatsapp', whatsAppWebhookController.handleInbound);
// Stripe settlement webhook — signed event confirms an issued payment link.
app.post('/api/v1/webhooks/stripe', stripeWebhookController.handleEvent);

// --- Multi-Agent Orchestrator Routes ---
// Bearer auth applies when CONSUL_API_KEY is set; webhook routes above stay
// public because Meta/WhatsApp calls them with their own verify/signature scheme.
app.use('/api/v1', rateLimit);
app.use('/api/v1', attachPrincipal, consulGuard);
app.use('/api/v1/orchestrator', requireApiKey);
app.use('/api/v1/runs', requireApiKey);
app.use('/api/v1/brain', requireApiKey);
app.use('/api/v1/audit', requireApiKey);

// OpenAPI document for the full /api/v1 surface — served from the package
// root; probe both launch contexts (apps/api cwd and repo-root cwd).
app.get('/api/v1/openapi.yaml', (_req: Request, res: Response) => {
  const candidates = [
    path.resolve(process.cwd(), 'openapi.yaml'),
    path.resolve(process.cwd(), 'apps/api/openapi.yaml'),
  ];
  const specPath = candidates.find(p => fs.existsSync(p));
  if (!specPath) return res.status(404).json({ error: 'OpenAPI spec not found' });
  res.type('text/yaml').send(fs.readFileSync(specPath, 'utf8'));
});

// --- Auth: accounts + sessions (self-hosted, local-first) ---
// bootstrap/login are exempt from consulGuard; register/users require ADMIN.
app.post('/api/v1/auth/bootstrap', (req: Request, res: Response) => {
  try {
    const { email, name, password } = req.body ?? {};
    if (!email || !name || !password) {
      return res.status(400).json({ error: 'email, name, and password are required' });
    }
    return res.status(201).json({ user: bootstrap({ email, name, password }) });
  } catch (err: any) {
    return res.status(403).json({ error: err.message });
  }
});

app.post('/api/v1/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }
    return res.json(login(email, password));
  } catch (err: any) {
    return res.status(401).json({ error: err.message });
  }
});

app.post('/api/v1/auth/logout', (req: Request, res: Response) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  if (token) logout(token);
  return res.json({ ok: true });
});

app.get('/api/v1/auth/me', (_req: Request, res: Response) => {
  return res.json({ principal: res.locals.principal, authMode: consulDb.userCount() > 0 ? 'accounts' : 'solo' });
});

app.post('/api/v1/auth/register', requireRole('ADMIN'), (req: Request, res: Response) => {
  try {
    const { email, name, password, role } = req.body ?? {};
    if (!email || !name || !password) {
      return res.status(400).json({ error: 'email, name, and password are required' });
    }
    return res.status(201).json({ user: register({ email, name, password, role }) });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

app.get('/api/v1/auth/users', requireRole('ADMIN'), (_req: Request, res: Response) => {
  return res.json({ users: consulDb.listUsers() });
});


// --- Public Intake ---
// Deliberately exempt from consulGuard (see isExemptPath): applicants have
// no account. Guarded instead by a tighter rate limit + strict validation,
// and scored via the simulation provider only — an anonymous caller must
// never spend member API keys. Provenanced as 'public-intake' in the ledger.
const intakeLimiter = createRateLimiter({
  maxRequests: Number(process.env.CONSUL_INTAKE_RATE_LIMIT || 12),
});
app.post('/api/v1/intake/apply', intakeLimiter, async (req: Request, res: Response) => {
  const validation = validateIntakeApplication(req.body);
  if (!validation.ok) {
    return res.status(400).json({ error: validation.error });
  }
  try {
    const { output, runId } = await runAgentSync(
      localBackend, 'scoreApplication', 'Score intake application',
      [validation.application, 'simulation']
    );
    consulDb.appendAuditEvent('intake.application_scored', {
      runId,
      startupName: (validation.application as Record<string, unknown>).startupName,
      source: 'public-intake',
    });
    return res.status(200).json({ ...(output as object), runId, provider: 'simulation', source: 'public-intake' });
  } catch (err: any) {
    console.error('[API] Error in intake scoring:', err);
    return res.status(500).json({ error: err.message || 'Intake scoring failure' });
  }
});

// Agent 1: Score Application
app.post('/api/v1/orchestrator/score', async (req: Request, res: Response) => {
  try {
    const { application, provider, model } = req.body;
    if (!application || !application.startupName) {
      return res.status(400).json({ error: 'Missing required startup application details' });
    }

    const { output, runId } = await runAgentSync(
      localBackend, 'scoreApplication', 'Score application',
      [application, provider, model]
    );
    return res.status(200).json({ ...(output as object), runId });
  } catch (err: any) {
    console.error('[API] Error in scoring:', err);
    return res.status(500).json({ error: err.message || 'Scoring agent failure' });
  }
});

// Agent 2: Match Mentors
app.post('/api/v1/orchestrator/match-mentors', async (req: Request, res: Response) => {
  try {
    const { startup, provider, model } = req.body;
    if (!startup || !startup.name) {
      return res.status(400).json({ error: 'Missing startup details for mentor matching' });
    }

    const { output, runId } = await runAgentSync(
      localBackend, 'matchMentorsForStartup', 'Match mentors',
      [startup, provider, model]
    );
    return res.status(200).json({ ...(output as object), runId });
  } catch (err: any) {
    console.error('[API] Error in mentor matching:', err);
    return res.status(500).json({ error: err.message || 'Mentor matcher failure' });
  }
});

// Agent 3: Analyze Cohort
app.post('/api/v1/orchestrator/analyze-cohort', async (req: Request, res: Response) => {
  try {
    const { cohortId, cohortName, metrics, provider, model } = req.body;
    const { output, runId } = await runAgentSync(
      localBackend, 'analyzeCohort', 'Analyze cohort',
      [cohortId || 'cohort_2026_a', cohortName || 'Batch 2026-A (Decent Work & Tech)', metrics, provider, model]
    );
    return res.status(200).json({ ...(output as object), runId });
  } catch (err: any) {
    console.error('[API] Error in portfolio analysis:', err);
    return res.status(500).json({ error: err.message || 'Portfolio analyst failure' });
  }
});

// Agent 4: Match Investors & Generate Deal Capsule
app.post('/api/v1/orchestrator/match-investors', async (req: Request, res: Response) => {
  try {
    const { startup, provider, model } = req.body;
    if (!startup || !startup.name) {
      return res.status(400).json({ error: 'Missing startup details for investor matching' });
    }

    const { output, runId } = await runAgentSync(
      localBackend, 'matchInvestorsForStartup', 'Match investors',
      [startup, provider, model]
    );
    return res.status(200).json({ ...(output as object), runId });
  } catch (err: any) {
    console.error('[API] Error in investor matching:', err);
    return res.status(500).json({ error: err.message || 'Investor matcher failure' });
  }
});

// Agent 5: Verify Milestone & Mobile Money Grant Disbursal
app.post('/api/v1/orchestrator/verify-milestone', async (req: Request, res: Response) => {
  try {
    const { submission, provider, model } = req.body;
    if (!submission || !submission.milestoneTitle) {
      return res.status(400).json({ error: 'Missing milestone submission details' });
    }

    const { output, runId } = await runAgentSync(
      localBackend, 'verifyAndDisburseMilestone', 'Verify milestone and disburse',
      [submission, provider, model]
    );
    return res.status(200).json({ ...(output as object), runId });
  } catch (err: any) {
    console.error('[API] Error in milestone verification:', err);
    return res.status(500).json({ error: err.message || 'Milestone escrow failure' });
  }
});

// Agent 6: Assess Regulatory Compliance & Cross-Border Expansion
app.post('/api/v1/orchestrator/assess-regulatory', async (req: Request, res: Response) => {
  try {
    const { input, provider, model } = req.body;
    if (!input || !input.startupName) {
      return res.status(400).json({ error: 'Missing regulatory assessment input details' });
    }

    const result = await orchestratorService.assessRegulatoryCompliance(
      input,
      provider as AIProviderType,
      model
    );
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in regulatory copilot:', err);
    return res.status(500).json({ error: err.message || 'Regulatory copilot failure' });
  }
});

// Agent 7: Customer Discovery & PMF Reality Check Validator
app.post('/api/v1/orchestrator/validate-discovery', async (req: Request, res: Response) => {
  try {
    const { request: validationReq, provider } = req.body;
    if (!validationReq || !validationReq.startupName || !validationReq.verticalId) {
      return res.status(400).json({ error: 'Missing customer discovery validation request details' });
    }

    const result = await orchestratorService.validateCustomerDiscovery(
      validationReq,
      provider as AIProviderType
    );
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in customer discovery validator:', err);
    return res.status(500).json({ error: err.message || 'Customer discovery validation failure' });
  }
});

// Agent 8: Venture Pitch Deck & Data Room Generator
app.post('/api/v1/orchestrator/generate-dataroom', async (req: Request, res: Response) => {
  try {
    const { request: dataRoomReq, provider } = req.body;
    if (!dataRoomReq || !dataRoomReq.startupName || !dataRoomReq.verticalId) {
      return res.status(400).json({ error: 'Missing dataroom generation request details' });
    }

    const result = await orchestratorService.generateVentureDataRoom(
      dataRoomReq,
      provider as AIProviderType
    );
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in dataroom agent:', err);
    return res.status(500).json({ error: err.message || 'Data room generation failure' });
  }
});

// Venture Covenants & Tranche Disbursement Gatekeeper
app.post('/api/v1/orchestrator/audit-covenants', (req: Request, res: Response) => {
  try {
    const { request: covReq, totalGrantAmountUSD } = req.body;
    if (!covReq || !covReq.startupName) {
      return res.status(400).json({ error: 'Missing covenant audit request details' });
    }
    const result = orchestratorService.auditVentureCovenants(covReq, totalGrantAmountUSD);
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in covenant audit:', err);
    return res.status(500).json({ error: err.message || 'Covenant audit failure' });
  }
});

// SAFE Note & Cap Table Dilution Simulator
app.post('/api/v1/orchestrator/simulate-captable', (req: Request, res: Response) => {
  try {
    const { request: capReq } = req.body;
    if (!capReq || !capReq.startupName || !capReq.founders) {
      return res.status(400).json({ error: 'Missing cap table simulation details' });
    }
    const result = orchestratorService.simulateCapTable(capReq);
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in cap table simulation:', err);
    return res.status(500).json({ error: err.message || 'Cap table simulation failure' });
  }
});

// Human-in-the-Loop (HITL) Cryptographic Approval Vault Routes
app.get('/api/v1/orchestrator/vault/pending', (_req: Request, res: Response) => {
  res.json({ pendingActions: orchestratorService.getVaultPendingActions() });
});

app.post('/api/v1/orchestrator/vault/sign', async (req: Request, res: Response) => {
  try {
    const { actionId, signer } = req.body;
    if (!actionId || !signer || !signer.signerRole || !signer.signerName) {
      return res.status(400).json({ error: 'Missing actionId or signer credentials' });
    }
    const result = await orchestratorService.signVaultAction(actionId, signer);
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error signing action request:', err);
    return res.status(500).json({ error: err.message || 'Vault signing failure' });
  }
});

app.get('/api/v1/orchestrator/vault/audit', (_req: Request, res: Response) => {
  res.json({ auditLedger: orchestratorService.getVaultAuditLog() });
});

app.get('/api/v1/orchestrator/vault/action/:actionId', (req: Request, res: Response) => {
  const all = [...orchestratorService.getVaultPendingActions(), ...orchestratorService.getVaultAuditLog()];
  const request = all.find((a) => a.actionId === req.params.actionId);
  if (!request) return res.status(404).json({ error: 'Vault action not found' });
  res.json({ request });
});

// Ed25519 signer-key registry — ADMIN registers a signer's public key;
// afterwards that role+name must present a valid signature to sign.
app.get('/api/v1/orchestrator/vault/keys', (_req: Request, res: Response) => {
  res.json({ signerKeys: consulDb.listSignerKeys() });
});

app.post('/api/v1/orchestrator/vault/keys', requireRole('ADMIN'), (req: Request, res: Response) => {
  try {
    const { signerRole, signerName, publicKey } = req.body;
    if (!signerRole || !signerName || !publicKey) {
      return res.status(400).json({ error: 'signerRole, signerName, and publicKey (spki der hex) are required' });
    }
    // Validate the key parses as an spki public key before trusting it.
    crypto.createPublicKey({ key: Buffer.from(publicKey, 'hex'), format: 'der', type: 'spki' });
    const principal = res.locals.principal as { kind: string; userId?: string };
    const row = consulDb.registerSignerKey({
      signer_role: signerRole,
      signer_name: signerName,
      public_key: publicKey,
      registered_by: principal.kind === 'user' ? principal.userId : 'service',
      registered_at: new Date().toISOString(),
    });
    consulDb.appendAuditEvent('vault.signer_key_registered', { signerRole, signerName, registeredBy: row.registered_by });
    return res.status(201).json({ signerKey: row });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

app.get('/api/v1/orchestrator/vault/adapters', (_req: Request, res: Response) => {
  return res.json({ adapters: orchestratorService.listSettlementAdapters() });
});

// WebAuthn signing ceremonies — hardware-bound vault signatures.
// Register: issue a credential for a signer role+name (MEMBER+ can register
// their own hardware key). Sign: the vault requires a verified assertion
// bound to the actionId once a credential exists for that signer.
app.get('/api/v1/orchestrator/vault/webauthn/credentials', (_req: Request, res: Response) => {
  return res.json({ credentials: vaultWebAuthn.listCredentials() });
});

app.post('/api/v1/orchestrator/vault/webauthn/register/options', async (req: Request, res: Response) => {
  try {
    const { signerRole, signerName } = req.body ?? {};
    if (!signerRole || !signerName) {
      return res.status(400).json({ error: 'signerRole and signerName are required' });
    }
    return res.json({ options: await vaultWebAuthn.issueRegistrationOptions(signerRole, signerName) });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/v1/orchestrator/vault/webauthn/register/verify', async (req: Request, res: Response) => {
  try {
    const { challenge, response } = req.body ?? {};
    if (!challenge || !response) {
      return res.status(400).json({ error: 'challenge and attestation response are required' });
    }
    const credential = await vaultWebAuthn.verifyRegistration(challenge, response);
    return res.status(201).json({ credential });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/v1/orchestrator/vault/webauthn/sign/options', async (req: Request, res: Response) => {
  try {
    const { actionId, signerRole, signerName } = req.body ?? {};
    if (!actionId || !signerRole || !signerName) {
      return res.status(400).json({ error: 'actionId, signerRole, and signerName are required' });
    }
    return res.json({ options: await vaultWebAuthn.issueSignOptions(actionId, signerRole, signerName) });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// Settlement lifecycle: APPROVED/AWAITING_EXECUTION → EXECUTING → CONFIRMED.
// 'manual' adapter → EXECUTING, operator attests via /confirm.
// Programmable adapters → settle() auto-confirms with its own ref+proof;
// failures are recorded in settlementError and stay EXECUTING.
app.post('/api/v1/orchestrator/vault/:actionId/execute', async (req: Request, res: Response) => {
  try {
    const request = await orchestratorService.executeVaultAction(req.params.actionId, req.body?.adapter);
    return res.json({ request });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/v1/orchestrator/vault/:actionId/confirm', (req: Request, res: Response) => {
  try {
    const { externalRef, proof, attestedBy } = req.body ?? {};
    const request = orchestratorService.confirmVaultSettlement(req.params.actionId, { externalRef, proof, attestedBy });
    return res.json({ request });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// --- Autonomous Resolver & "Workforce Made of Markdown" Routes ---
app.post('/api/v1/orchestrator/resolve', async (req: Request, res: Response) => {
  try {
    const { request: resolverReq, provider, mode } = req.body;
    if (!resolverReq || !resolverReq.founderGoal) {
      return res.status(400).json({ error: 'Missing founderGoal in resolver request' });
    }
    const resolvedMode = mode ?? 'research';
    if (!isExecutionMode(resolvedMode)) {
      return res.status(400).json({ error: `Unknown mode '${mode}' — expected one of ${EXECUTION_MODES.join(', ')}` });
    }
    // Submit as a durable run: decompose → per-skill execution → aggregate.
    // The run and every task/event persist to sqlite, so the result is real
    // execution state (see /api/v1/runs/:id), not a fabricated plan.
    const spec = resolverRunSpec(resolverReq, provider as AIProviderType, resolvedMode);
    const submitted = await localBackend.submit(spec);
    const run = await waitForRun(submitted.runId, 60_000);

    if (run.status === 'DONE') {
      return res.status(200).json({ ...(run.output as object), runId: run.runId, simulated: run.simulated });
    }
    if (run.status === 'FAILED' || run.status === 'CANCELLED') {
      return res.status(500).json({ error: run.error || `Run ${run.status.toLowerCase()}`, runId: run.runId });
    }
    return res.status(202).json({ runId: run.runId, status: run.status });
  } catch (err: any) {
    console.error('[API] Error in autonomous resolver:', err);
    return res.status(500).json({ error: err.message || 'Resolver failure' });
  }
});

// Supervisor/worker delegation: submit a goal; a supervisor run hands the
// work to a correlated child resolver run and collects the cited output.
app.post('/api/v1/orchestrator/delegate', async (req: Request, res: Response) => {
  try {
    const { request: delegateReq, provider, mode } = req.body;
    if (!delegateReq || !delegateReq.founderGoal) {
      return res.status(400).json({ error: 'Missing founderGoal in delegate request' });
    }
    const resolvedMode = mode ?? 'research';
    if (!isExecutionMode(resolvedMode)) {
      return res.status(400).json({ error: `Unknown mode '${mode}' — expected one of ${EXECUTION_MODES.join(', ')}` });
    }
    const spec = supervisedResearchSpec(delegateReq, provider as AIProviderType, resolvedMode);
    const submitted = await localBackend.submit(spec);
    const run = await waitForRun(submitted.runId, 120_000);

    if (run.status === 'DONE') {
      return res.status(200).json({
        output: run.output,
        runId: run.runId,
        simulated: run.simulated,
        delegations: localBackend.getDelegations(run.runId),
      });
    }
    if (run.status === 'FAILED' || run.status === 'CANCELLED') {
      return res.status(500).json({ error: run.error || `Run ${run.status.toLowerCase()}`, runId: run.runId });
    }
    return res.status(202).json({ runId: run.runId, status: run.status });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Delegation failure' });
  }
});

// --- Execution Runtime: run introspection ---
app.get('/api/v1/runs', (req: Request, res: Response) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  res.json({ runs: localBackend.listRuns(limit) });
});

app.get('/api/v1/runs/:runId', (req: Request, res: Response) => {
  const run = localBackend.getRun(req.params.runId);
  if (!run) return res.status(404).json({ error: `Run ${req.params.runId} not found` });
  res.json({ run, tasks: localBackend.getTasks(run.runId) });
});

app.get('/api/v1/runs/:runId/events', (req: Request, res: Response) => {
  const run = localBackend.getRun(req.params.runId);
  if (!run) return res.status(404).json({ error: `Run ${req.params.runId} not found` });
  const afterId = Number(req.query.after) || 0;
  res.json({ events: localBackend.getEvents(run.runId, afterId) });
});

app.get('/api/v1/runs/:runId/delegations', (req: Request, res: Response) => {
  const run = localBackend.getRun(req.params.runId);
  if (!run) return res.status(404).json({ error: `Run ${req.params.runId} not found` });
  res.json({ delegations: localBackend.getDelegations(run.runId) });
});

// SSE stream of the durable event trail — replays events already persisted
// (?after= resumes mid-stream), then polls for new ones until the run is
// terminal. Poll-based on purpose: state lives in sqlite, so the stream
// survives restarts and never depends on in-process pub/sub.
const SSE_MAX_STREAM_MS = 5 * 60 * 1000;
app.get('/api/v1/runs/:runId/events/stream', (req: Request, res: Response) => {
  const run = localBackend.getRun(req.params.runId);
  if (!run) return res.status(404).json({ error: `Run ${req.params.runId} not found` });

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  let lastId = Number(req.query.after) || 0;
  let closed = false;
  const send = (event: string, data: unknown) => {
    if (!closed) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(poller);
    clearInterval(heartbeat);
    clearTimeout(lifetime);
    res.end();
  };

  const TERMINAL: RunStatus[] = ['DONE', 'FAILED', 'CANCELLED'];
  const drain = () => {
    try {
      for (const e of localBackend.getEvents(run.runId, lastId)) {
        lastId = e.id;
        send('event', e);
      }
      const current = localBackend.getRun(run.runId);
      if (current && TERMINAL.includes(current.status)) {
        // Final drain so an event appended between polls can't be missed.
        for (const e of localBackend.getEvents(run.runId, lastId)) {
          lastId = e.id;
          send('event', e);
        }
        send('terminal', { runId: run.runId, status: current.status });
        cleanup();
      }
    } catch (err: any) {
      send('error', { message: err.message });
      cleanup();
    }
  };

  const poller = setInterval(drain, 400);
  const heartbeat = setInterval(() => { if (!closed) res.write(': hb\n\n'); }, 15_000);
  const lifetime = setTimeout(() => {
    send('stream.timeout', { runId: run.runId, resumeAfter: lastId });
    cleanup();
  }, SSE_MAX_STREAM_MS);
  req.on('close', cleanup);
  drain();
});

app.post('/api/v1/runs/:runId/cancel', (req: Request, res: Response) => {
  const cancelled = localBackend.cancel(req.params.runId);
  if (!cancelled) return res.status(409).json({ error: 'Run is not cancellable (terminal or unknown)' });
  res.json({ runId: req.params.runId, status: 'CANCEL_REQUESTED' });
});

// --- Consul Brain: tenant-scoped memory search with provenance ---
app.post('/api/v1/brain/search', (req: Request, res: Response) => {
  const { query, limit } = req.body || {};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Missing query string' });
  }
  const hits = consulBrain.search(query, 'local', Math.min(Number(limit) || 20, 100));
  res.json({ hits, count: hits.length });
});

// Explicit correction: upsert by (org, kind, sourceId) — overwrites in place.
app.put('/api/v1/brain/memories', (req: Request, res: Response) => {
  const { kind, content, sourceId, source } = req.body || {};
  if (!kind || !content || !sourceId) {
    return res.status(400).json({ error: 'Missing kind, content, or sourceId' });
  }
  const row = consulBrain.correct({
    kind,
    content,
    provenance: { source: source || 'correction', sourceId, actor: 'api' },
  });
  res.json({ memoryId: row.memory_id });
});

app.delete('/api/v1/brain/memories/:memoryId', (req: Request, res: Response) => {
  const deleted = consulDb.deleteMemory('local', req.params.memoryId);
  if (!deleted) return res.status(404).json({ error: `Memory ${req.params.memoryId} not found` });
  res.json({ deleted: req.params.memoryId });
});

// --- Venture domain store (backs the venture dashboard surfaces) ---
function isVentureDomain(v: string): v is VentureDomain {
  return (VENTURE_DOMAINS as string[]).includes(v);
}

app.get('/api/v1/venture/domains', (_req: Request, res: Response) => {
  res.json({ domains: listDomains('local') });
});

app.get('/api/v1/venture/:domain', (req: Request, res: Response) => {
  const { domain } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  res.json({ domain, entities: listDomain('local', domain) });
});

app.get('/api/v1/venture/:domain/:entityId', (req: Request, res: Response) => {
  const { domain, entityId } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  const entity = getEntity('local', domain, entityId);
  if (!entity) return res.status(404).json({ error: `Entity ${entityId} not found in ${domain}` });
  res.json(entity);
});

app.put('/api/v1/venture/:domain/:entityId', (req: Request, res: Response) => {
  const { domain, entityId } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  const { payload } = req.body || {};
  if (payload === undefined) {
    return res.status(400).json({ error: 'Missing payload' });
  }
  const entity = putEntity('local', domain, entityId, payload, 'user');
  res.json(entity);
});

app.delete('/api/v1/venture/:domain/:entityId', (req: Request, res: Response) => {
  const { domain, entityId } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  if (!deleteEntity('local', domain, entityId)) {
    return res.status(404).json({ error: `Entity ${entityId} not found in ${domain}` });
  }
  res.status(204).end();
});

// --- Sourced decision records (Phase 5 decision loop) ---
app.post('/api/v1/decisions', async (req: Request, res: Response) => {
  const { question, provider, mode } = req.body || {};
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Missing question' });
  }
  try {
    const decision = await decisionService.ask(question.trim(), { provider, mode });
    res.status(201).json(decision);
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Decision analysis failed' });
  }
});

app.get('/api/v1/decisions', (_req: Request, res: Response) => {
  res.json({ decisions: decisionService.list() });
});

app.get('/api/v1/decisions/:id', (req: Request, res: Response) => {
  const record = decisionService.get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Decision record not found' });
  res.json({ ...record, sources: record.sources_json ? JSON.parse(record.sources_json) : [] });
});

// --- Append-only audit ledger (hash-chained) ---
app.get('/api/v1/audit', (req: Request, res: Response) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  res.json({ events: consulDb.listAuditEvents(limit) });
});

app.get('/api/v1/audit/verify', (_req: Request, res: Response) => {
  res.json(consulDb.verifyAuditChain());
});

// --- Tool registry: every runtime capability + its permission tier ---
app.get('/api/v1/tools', (_req: Request, res: Response) => {
  res.json({ tools: TOOL_REGISTRY, tiers: TIER_RANK });
});

// --- Execution modes: policy presets + prompt assembly (Phase 4) ---
app.get('/api/v1/modes', (_req: Request, res: Response) => {
  res.json({
    modes: EXECUTION_MODES.map(m => {
      const preset = MODE_PRESETS[m];
      return {
        mode: preset.mode,
        label: preset.label,
        description: preset.description,
        allowedTiers: preset.allowedTiers,
        requiresApprovalFor: preset.approvalTier ? [preset.approvalTier] : [],
      };
    }),
  });
});

app.get('/api/v1/orchestrator/skills', (_req: Request, res: Response) => {
  res.json({ skills: orchestratorService.listSovereignSkills() });
});

app.get('/api/v1/orchestrator/skills/:id', (req: Request, res: Response) => {
  try {
    const content = orchestratorService.getSovereignSkillContent(req.params.id);
    res.json({ skillId: req.params.id, content });
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

app.put('/api/v1/orchestrator/skills/:id', (req: Request, res: Response) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ error: 'Missing markdown content' });
    }
    orchestratorService.updateSovereignSkillContent(req.params.id, content);
    res.json({ success: true, skillId: req.params.id });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- Agent Studio v1: create/test/delete agents from markdown templates ---
app.post('/api/v1/orchestrator/skills', (req: Request, res: Response) => {
  try {
    const { name, role, category, description, operatingPrinciple, markdown } = req.body || {};
    if (!name || !role) {
      return res.status(400).json({ error: 'Missing required fields: name, role' });
    }
    const skill = orchestratorService.createSovereignSkill({ name, role, category, description, operatingPrinciple, markdown });
    res.status(201).json({ skill });
  } catch (err: any) {
    const status = /already exists/.test(err.message) ? 409 : 400;
    res.status(status).json({ error: err.message });
  }
});

app.delete('/api/v1/orchestrator/skills/:id', (req: Request, res: Response) => {
  try {
    orchestratorService.deleteSovereignSkill(req.params.id);
    res.json({ deleted: req.params.id });
  } catch (err: any) {
    const status = /not found/.test(err.message) ? 404 : /cannot be deleted/.test(err.message) ? 409 : 500;
    res.status(status).json({ error: err.message });
  }
});

// Test an agent: real run through the spine — one execute_skill task with
// a probe objective, result inspected via the run record.
app.post('/api/v1/orchestrator/skills/:id/test', async (req: Request, res: Response) => {
  try {
    const contract = orchestratorService.getSovereignSkillContract(req.params.id);
    if (!contract) return res.status(404).json({ error: `Skill ${req.params.id} not found` });
    const { objective, provider } = req.body || {};
    const submitted = await localBackend.submit({
      kind: 'AGENT_SKILL_TEST',
      input: { skillId: contract.id, objective },
      tasks: [{
        kind: 'resolver.execute_skill',
        name: `Test skill: ${contract.name}`,
        input: {
          skill: {
            skillId: contract.id,
            skillName: contract.name,
            assignedRole: contract.role,
            markdownSkillPath: contract.markdownPath,
            executionObjective: objective || `Self-test: execute "${contract.name}" on the probe input and return structured output.`,
            status: 'IN_PROGRESS',
            keyInsightsOrOutput: [],
          },
          founderGoal: objective || `Validate the ${contract.name} agent contract`,
          provider,
        },
        maxAttempts: 1,
      }],
    });
    const run = await waitForRun(submitted.runId, 60_000);
    res.status(run.status === 'DONE' ? 200 : 500).json({
      runId: run.runId,
      status: run.status,
      output: run.output,
      error: run.error,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Agentic Co-Founder Endpoints
app.post('/api/v1/orchestrator/cofounder/evaluate', async (req: Request, res: Response) => {
  try {
    const provider = (req.body.provider || process.env.AI_PROVIDER || 'simulation') as AIProviderType;
    const { output, runId } = await runAgentSync(
      localBackend, 'evaluateCofounderProposal', 'Evaluate cofounder proposal',
      [req.body, provider]
    );
    res.json({ ...(output as object), runId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/orchestrator/cofounder/standup', async (req: Request, res: Response) => {
  try {
    const provider = (req.body.provider || process.env.AI_PROVIDER || 'simulation') as AIProviderType;
    const { output, runId } = await runAgentSync(
      localBackend, 'conductCofounderStandup', 'Conduct cofounder standup',
      [req.body, provider]
    );
    res.json({ ...(output as object), runId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/orchestrator/cofounder/decisions', (_req: Request, res: Response) => {
  try {
    const decisions = orchestratorService.getCofounderDecisionRecords();
    res.json({ decisions });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/orchestrator/cofounder/decisions', (req: Request, res: Response) => {
  try {
    const { adr } = req.body;
    if (!adr || !adr.title) {
      return res.status(400).json({ error: 'Missing ADR title or specification' });
    }
    const result = orchestratorService.saveCofounderDecisionRecord(adr);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 1-Click YC Application Dossier Generator
app.get('/api/v1/orchestrator/yc-dossier', (_req: Request, res: Response) => {
  try {
    const dossier = orchestratorService.generateYcDossier();
    res.json(dossier);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Webhook Fast ACK Queue
app.post('/api/v1/webhooks/ingest', (req: Request, res: Response) => {
  try {
    const { source, payload } = req.body;
    const signature = req.headers['x-hub-signature-256'] as string | undefined;
    const { webhookQueueService } = require('./services/webhook-queue.js');
    const result = webhookQueueService.enqueue(source || 'MERCURY', payload || {}, signature);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/webhooks/events', (_req: Request, res: Response) => {
  try {
    const { webhookQueueService } = require('./services/webhook-queue.js');
    res.json({ events: webhookQueueService.getRecentEvents() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// BYOK (Bring Your Own Key) & Token Spend Observability
app.get('/api/v1/orchestrator/byok', (_req: Request, res: Response) => {
  try {
    res.json({ status: aiProviderService.getByokStatus() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/orchestrator/byok', (req: Request, res: Response) => {
  try {
    const { provider, apiKey } = req.body;
    if (!provider || !apiKey) {
      return res.status(400).json({ error: 'Missing provider or apiKey' });
    }
    aiProviderService.setRuntimeKey(provider, apiKey);
    res.json({ success: true, provider, status: aiProviderService.getByokStatus()[provider] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/orchestrator/byok/:provider', (req: Request, res: Response) => {
  try {
    const removed = aiProviderService.removeRuntimeKey(req.params.provider);
    return res.json({ success: removed, provider: req.params.provider });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/orchestrator/telemetry/tokens', (_req: Request, res: Response) => {
  try {
    res.json(aiProviderService.getTokenTelemetry());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Vertical Archetype Configs
app.get('/api/v1/orchestrator/verticals', (_req: Request, res: Response) => {
  res.json({ verticals: orchestratorService.getVerticalConfigs() });
});

// Resource queries
app.get('/api/v1/orchestrator/applications', (_req: Request, res: Response) => {
  res.json({ applications: orchestratorService.getApplications() });
});

app.get('/api/v1/orchestrator/mentors', (_req: Request, res: Response) => {
  res.json({ mentors: orchestratorService.getMentors() });
});

app.get('/api/v1/orchestrator/investors', (_req: Request, res: Response) => {
  res.json({ investors: orchestratorService.getInvestors() });
});

// End-to-End 5-Agent Pipeline Execution
app.post('/api/v1/orchestrator/demo-pipeline', async (req: Request, res: Response) => {
  try {
    const provider = (req.body.provider || process.env.AI_PROVIDER || 'simulation') as AIProviderType;
    const model = req.body.model;

    // 1. Inbound Application
    const sampleApplication = {
      id: `app_${Date.now()}`,
      startupName: 'TalentGrid East Africa',
      founders: [
        { name: 'Kato Mukasa', role: 'CEO', background: 'Ex-Andela Operations, 5 years building talent marketplaces' },
        { name: 'Grace Njeri', role: 'CTO', background: 'Senior ML Engineer, M.S. Computer Science' },
      ],
      problemStatement: 'Youth unemployment in East Africa exceeds 35%, yet regional tech firms spend months sourcing vetted junior software engineers.',
      targetAudience: 'Accelerators, tech scale-ups, and 50,000+ STEM graduates across Kenya, Uganda, and Rwanda.',
      solutionDescription: 'Automated skill verification and apprenticeship marketplace with micro-stipends, directly aligned with SDG 8.',
      sdgGoal: 'SDG 8: Decent Work & Economic Growth',
      tractionMetrics: {
        mrr: 4800,
        usersCount: 1200,
        pilotPartners: ['Nairobi Tech Hub', 'Kampala Innovation Village'],
      },
      marketSizeSummary: '$1.2B African digital talent and staffing market',
      techStackSummary: 'Next.js, Python FastAPI, PostgreSQL on Cloud SQL, GCP Cloud Run',
    };

    // Agent 1: Score Application
    const scoreResult = await orchestratorService.scoreApplication(sampleApplication, provider, model);

    // Agent 2: Match Mentors
    const matchResult = await orchestratorService.matchMentorsForStartup(
      {
        id: sampleApplication.id,
        name: sampleApplication.startupName,
        industry: 'HR Tech / EdTech / Future of Work',
        techStack: sampleApplication.techStackSummary,
        keyChallenges: ['B2B Enterprise sales cycle', 'Cross-border payment rails for student stipends'],
        growthStage: 'Seed / Early Revenue',
      },
      provider,
      model
    );

    // Agent 3: Portfolio Cohort Analytics
    const portfolioResult = await orchestratorService.analyzeCohort(
      'batch_2026_demo',
      'East Africa Frontier Cohort 1',
      undefined,
      provider,
      model
    );

    // Agent 4: Investor Matcher & Deal Capsule
    const investorResult = await orchestratorService.matchInvestorsForStartup(
      {
        id: sampleApplication.id,
        name: sampleApplication.startupName,
        tagline: 'Automated skill verification and apprenticeship marketplace for decent work',
        sector: 'HR Tech & Future of Work',
        geography: 'East Africa',
        mrrUSD: 4800,
        momGrowthPct: 22.5,
        sdg8JobsCreated: 42,
        cashRunwayMonths: 8.5,
        targetRaiseUSD: 250000,
      },
      provider,
      model
    );

    // Agent 5: Grant/Milestone Escrow & Mobile Money Disbursal
    const escrowResult = await orchestratorService.verifyAndDisburseMilestone(
      {
        milestoneId: 'ms_pilot_12_engineers',
        startupId: sampleApplication.id,
        startupName: sampleApplication.startupName,
        milestoneTitle: 'Placed 12 Junior Software Engineers in Fair-Wage Apprenticeships',
        milestoneTargetDescription: 'Documented formal placement of 10+ engineers with verified minimum wages exceeding regional benchmarks (SDG 8).',
        submittedProofDetails: 'Signed tripartite apprenticeship contracts with 4 Nairobi fintech firms, initial pay slips provided.',
        submittedEvidenceUrls: ['https://storage.cloud.google.com/founderos-proofs/contracts-batch1.pdf'],
        sdg8JobsCreatedReported: 12,
        requestedDisbursementUSD: 1500,
        recipientMobileMoney: {
          phoneNumber: '+254712345678',
          carrierOrNetwork: 'MPESA',
          currency: 'USD',
        },
      },
      provider,
      model
    );

    return res.status(200).json({
      success: true,
      providerUsed: provider,
      executionTimestamp: new Date().toISOString(),
      steps: {
        applicationIngestion: sampleApplication,
        applicationScoring: scoreResult,
        mentorMatching: matchResult,
        cohortPortfolioHealth: portfolioResult,
        investorMatching: investorResult,
        milestoneGrantEscrow: escrowResult,
      },
    });
  } catch (err: any) {
    console.error('[API] Error in demo pipeline:', err);
    return res.status(500).json({ error: err.message || 'Pipeline simulation error' });
  }
});

// Interactive HTML UI for live demo and testing all 5 agents
app.get('/', (_req: Request, res: Response) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FounderOS — Startup Accelerator Operating System</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen">
  <div class="max-w-7xl mx-auto px-6 py-8">
    <header class="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-800 gap-4">
      <div>
        <div class="flex items-center gap-3">
          <span class="text-3xl">🚀</span>
          <h1 class="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">FounderOS</h1>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-blue-900/60 text-blue-300 border border-blue-700/50">GCP Cloud Run</span>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-700/50">SDG 8: Decent Work</span>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-amber-900/60 text-amber-300 border border-amber-700/50">5-Agent Mesh</span>
        </div>
        <p class="text-slate-400 mt-2 text-sm">Operating System for Startup Accelerators: Autonomous Admissions, Mentors, Portfolio, Investors & Milestone Grants.</p>
      </div>
      <div class="flex items-center gap-3">
        <select id="providerSelect" class="bg-slate-900 border border-slate-700 text-xs rounded-lg px-3 py-2 text-slate-200">
          <option value="simulation">Mode: Simulation (Local Engine)</option>
          <option value="nvidia">NVIDIA NIM (Llama-3.1-70B)</option>
          <option value="gemini">Google Gemini (Gemini 1.5 Flash)</option>
          <option value="claude">Anthropic Claude (3.5 Sonnet)</option>
        </select>
        <button onclick="runPipeline()" id="runBtn" class="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <i class="fa-solid fa-play"></i> Run All 5 Agents
        </button>
      </div>
    </header>

    <!-- 5 Agent Cards Grid -->
    <main class="grid grid-cols-1 md:grid-cols-5 gap-4 mt-6">
      <!-- Agent 1 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold tracking-wider text-blue-400">Agent 1</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">Scorer</span>
          </div>
          <h3 class="text-sm font-bold text-slate-100 mb-1">Application Scorer</h3>
          <p class="text-[11px] text-slate-400 mb-2">100-pt rubric + SDG 8 verification.</p>
          <div id="scorerResult" class="p-2.5 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to score.
          </div>
        </div>
      </div>

      <!-- Agent 2 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold tracking-wider text-indigo-400">Agent 2</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">Matcher</span>
          </div>
          <h3 class="text-sm font-bold text-slate-100 mb-1">Mentor Matcher</h3>
          <p class="text-[11px] text-slate-400 mb-2">Domain + operational bottlenecks.</p>
          <div id="matcherResult" class="p-2.5 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to match.
          </div>
        </div>
      </div>

      <!-- Agent 3 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold tracking-wider text-purple-400">Agent 3</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">Analyst</span>
          </div>
          <h3 class="text-sm font-bold text-slate-100 mb-1">Portfolio Analyst</h3>
          <p class="text-[11px] text-slate-400 mb-2">Cohort runway, burn & alerts.</p>
          <div id="analystResult" class="p-2.5 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to analyze.
          </div>
        </div>
      </div>

      <!-- Agent 4 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold tracking-wider text-pink-400">Agent 4</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-pink-950 text-pink-300 border border-pink-800">Investor</span>
          </div>
          <h3 class="text-sm font-bold text-slate-100 mb-1">Investor Matcher</h3>
          <p class="text-[11px] text-slate-400 mb-2">Deal capsules & seed syndication.</p>
          <div id="investorResult" class="p-2.5 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to syndicate.
          </div>
        </div>
      </div>

      <!-- Agent 5 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Agent 5</span>
            <span class="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">Escrow</span>
          </div>
          <h3 class="text-sm font-bold text-slate-100 mb-1">Grant Escrow</h3>
          <p class="text-[11px] text-slate-400 mb-2">Mobile Money milestone payouts.</p>
          <div id="escrowResult" class="p-2.5 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to disburse.
          </div>
        </div>
      </div>
    </main>

    <!-- Raw Output Details -->
    <section class="mt-6 bg-slate-900/50 border border-slate-800 rounded-xl p-5">
      <div class="flex items-center justify-between mb-2">
        <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Full Execution Payload (JSON)</h4>
        <span id="execMeta" class="text-xs text-slate-500 font-mono">Status: Idle</span>
      </div>
      <pre id="jsonDump" class="bg-slate-950 p-4 rounded-lg text-xs font-mono text-emerald-400/90 overflow-x-auto max-h-72 border border-slate-800">Waiting for trigger...</pre>
    </section>
  </div>

  <script>
    async function runPipeline() {
      const btn = document.getElementById('runBtn');
      const provider = document.getElementById('providerSelect').value;
      const execMeta = document.getElementById('execMeta');
      
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Running 5 Agents...';
      execMeta.innerText = 'Status: Executing 5-agent pipeline with: ' + provider;

      try {
        const res = await fetch('/api/v1/orchestrator/demo-pipeline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider })
        });
        const data = await res.json();

        // 1. Scorer
        const score = data.steps.applicationScoring;
        document.getElementById('scorerResult').innerHTML = \`
          <div class="font-bold text-blue-300 text-xs mb-1">\${score.startupName}</div>
          <div class="flex items-center gap-1.5 mb-1.5">
            <span class="px-1.5 py-0.5 rounded bg-blue-900/80 font-bold">\${score.overallScore}/100</span>
            <span class="text-emerald-400 font-semibold text-[11px]">\${score.recommendation}</span>
          </div>
          <div class="text-slate-300 text-[11px] mb-1.5">\${score.executiveSummary}</div>
        \`;

        // 2. Matcher
        const match = data.steps.mentorMatching;
        document.getElementById('matcherResult').innerHTML = match.topMatches.map(m => \`
          <div class="mb-1.5 pb-1.5 border-b border-slate-800/80 last:border-0">
            <div class="font-bold text-indigo-300 text-[11px]">\${m.mentorName} <span class="text-emerald-400 text-[10px]">(\${m.matchScore}%)</span></div>
            <div class="text-slate-400 text-[10px]">\${m.matchingRationale.slice(0, 80)}...</div>
          </div>
        \`).join('');

        // 3. Analyst
        const analyst = data.steps.cohortPortfolioHealth;
        document.getElementById('analystResult').innerHTML = \`
          <div class="font-bold text-purple-300 text-xs mb-1">Health: \${analyst.cohortHealthScore}/100</div>
          <div class="text-slate-400 text-[10px] mb-1">Jobs: <span class="text-emerald-400 font-bold">\${analyst.aggregateMetrics.totalJobsCreated}</span></div>
          <div class="text-slate-400 text-[10px]">Runway: <span class="text-amber-300 font-bold">\${analyst.aggregateMetrics.avgRunwayMonths} mo</span></div>
        \`;

        // 4. Investor
        const investor = data.steps.investorMatching;
        document.getElementById('investorResult').innerHTML = \`
          <div class="font-bold text-pink-300 text-xs mb-1">Ask: $\${investor.dealCapsule.askUSD.toLocaleString()}</div>
          <div class="text-slate-300 text-[10px] mb-1.5">\${investor.topInvestorMatches[0]?.firmName || 'Top Fund'} (\${investor.topInvestorMatches[0]?.matchScore}%)</div>
          <div class="text-slate-400 text-[10px] italic">"\${investor.topInvestorMatches[0]?.recommendedIntroBlurb || ''}"</div>
        \`;

        // 5. Escrow
        const escrow = data.steps.milestoneGrantEscrow;
        document.getElementById('escrowResult').innerHTML = \`
          <div class="font-bold text-emerald-300 text-xs mb-1">\${escrow.status}</div>
          <div class="text-slate-300 text-[10px] mb-1">Disbursed: <span class="text-emerald-400 font-bold">$\${escrow.disbursement?.disbursedAmount || 1500}</span></div>
          <div class="text-slate-400 text-[10px] font-mono">\${escrow.disbursement?.transactionId || 'MPESA-TXN'}</div>
          <div class="text-emerald-400 text-[10px] mt-1">Jobs: +\${escrow.sdg8DecentWorkAudit.verifiedJobsCount} verified</div>
        \`;

        // Full JSON dump
        document.getElementById('jsonDump').innerText = JSON.stringify(data, null, 2);
        execMeta.innerText = 'Completed successfully at ' + new Date().toLocaleTimeString();
      } catch (err) {
        document.getElementById('jsonDump').innerText = 'Error: ' + err.message;
        execMeta.innerText = 'Failed: ' + err.message;
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-play"></i> Run All 5 Agents';
      }
    }
  </script>
</body>
</html>`);
});

registerDefaultExecutors(localBackend);
const resumedRunCount = localBackend.resumeOrphans();
if (resumedRunCount > 0) {
  console.log(`[Runtime] Resumed ${resumedRunCount} run(s) left non-terminal by a previous process.`);
}

app.listen(port, () => {
  console.log(`[FounderOS] Orchestrator API running on http://localhost:${port}`);
  console.log(`[FounderOS] Health check available at http://localhost:${port}/health`);
  console.log(`[FounderOS] WhatsApp Webhook available at http://localhost:${port}/api/v1/webhooks/whatsapp`);
  console.log(`[FounderOS] AI Provider mode: ${process.env.AI_PROVIDER || 'simulation'}`);
});
