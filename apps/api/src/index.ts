import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import dotenv from 'dotenv';
import { orchestratorService } from './orchestrator/orchestrator.js';
import { whatsAppWebhookController } from './webhooks/whatsapp.js';
import { webhookQueueService } from './services/webhook-queue.js';
import { stripeWebhookController } from './webhooks/stripe.js';
import { stripeBillingConfigured, createCheckoutSession, createPortalSession } from './billing/stripe.js';
import { sendInviteEmail } from './notify/invite-email.js';
import { aiProviderService } from './ai/provider.js';
import { requireApiKey, attachPrincipal, consulGuard, requireRole } from './middleware/auth.js';
import { bootstrap, register, login, logout } from './auth/auth.js';
import type { Principal } from './auth/auth.js';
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
import { deleteEntity, getEntity, listDomain, listDomains, putEntity, seedVentureDomains, VENTURE_DOMAINS, VentureDomain } from './venture/service.js';
import { decisionService } from './decisions/service.js';
import { vaultWebAuthn } from './agents/webauthn.js';
import { cryptographicApprovalVault } from './agents/vault.js';
import { syncStripeToGraph, stripeConnectorConfigured } from './integrations/stripe-sync.js';

dotenv.config();

const app = express();
// Behind a reverse proxy/CDN the socket address is the proxy's — trust one
// hop so rate limits and logs see the real client IP.
app.set('trust proxy', 1);
const port = process.env.PORT || 8080;
// Local-first posture: bind loopback by default; CONSUL_BIND_ADDR overrides
// (e.g. '0.0.0.0' for a container/deploy target that terminates TLS upstream).
const bindAddr = process.env.CONSUL_BIND_ADDR || '127.0.0.1';

const corsOrigins = (process.env.CONSUL_CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000').split(',');
// User-facing links (invite accept, Stripe checkout return) must point at the
// web app, not this API — override with CONSUL_WEB_URL in deployments.
const webBaseUrl = (process.env.CONSUL_WEB_URL || corsOrigins[0]).replace(/\/$/, '');
app.use(cors({ origin: corsOrigins }));
// Stripe webhook needs the raw body for signature verification — mount the
// raw parser on that path alone, before the JSON parser consumes it.
app.use('/api/v1/webhooks/stripe', express.raw({ type: '*/*' }));
app.use(express.json({ verify: (req: any, _res: any, buf: Buffer) => { req.rawBody = buf; } }));

if (!process.env.CONSUL_API_KEY) {
  if (process.env.NODE_ENV === 'production') {
    // Fail fast: an unauthenticated orchestrator must never reach production.
    throw new Error('[Auth] CONSUL_API_KEY is required when NODE_ENV=production — refusing to boot unauthenticated.');
  }
  console.warn(
    '[Auth] CONSUL_API_KEY is not set — orchestrator endpoints are unauthenticated ' +
    '(local dev mode). Set CONSUL_API_KEY to require Bearer auth.'
  );
}

// GCP Cloud Run Health Check
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'consul-orchestrator',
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

// --- Observability: request metrics (B41) ---
const httpMetrics = { requests: 0, errors: 0, byRoute: new Map<string, number>(), startedAt: Date.now() };
app.use((req: Request, res: Response, next: NextFunction) => {
  httpMetrics.requests++;
  const route = `${req.method} ${req.baseUrl}${req.route?.path || req.path}`;
  httpMetrics.byRoute.set(route, (httpMetrics.byRoute.get(route) || 0) + 1);
  res.on('finish', () => { if (res.statusCode >= 500) httpMetrics.errors++; });
  next();
});

app.get('/metrics', (_req: Request, res: Response) => {
  const uptimeSec = Math.floor((Date.now() - httpMetrics.startedAt) / 1000);
  const routes = Array.from(httpMetrics.byRoute.entries())
    .sort((a, b) => b[1] - a[1]).slice(0, 50)
    .map(([r, c]) => `consul_http_requests_total{route="${r.replace(/"/g, '\"')}"} ${c}`);
  res.type('text/plain').send([
    '# HELP consul_uptime_seconds Process uptime',
    `consul_uptime_seconds ${uptimeSec}`,
    '# HELP consul_http_requests_total HTTP requests by route',
    ...routes,
    '# HELP consul_http_errors_total HTTP 5xx responses',
    `consul_http_errors_total ${httpMetrics.errors}`,
    `consul_db_users ${consulDb.userCount()}`,
    '',
  ].join('\n'));
});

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
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;

    const { output, runId } = await runAgentSync(
      localBackend, 'matchMentorsForStartup', 'Match mentors',
      [startup, provider, model, orgId]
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
      [cohortId || 'custom-cohort', cohortName || 'Custom cohort', metrics, provider, model]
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
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;

    const { output, runId } = await runAgentSync(
      localBackend, 'matchInvestorsForStartup', 'Match investors',
      [startup, provider, model, orgId]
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
    if (!actionId || !signer) {
      return res.status(400).json({ error: 'Missing actionId or signer block' });
    }
    // The signature binds to the authenticated principal — the client can
    // request a signerRole office but never a signer identity.
    const principal = res.locals.principal as Principal;
    if (!principal || principal.kind === 'anonymous') {
      return res.status(401).json({ error: 'Sign-in required — vault signatures bind to the authenticated principal.' });
    }
    const result = await orchestratorService.signVaultAction(
      actionId,
      { signerRole: signer.signerRole, signature: signer.signature, webauthn: signer.webauthn },
      principal
    );
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error signing action request:', err);
    return res.status(err.statusCode || 500).json({ error: err.message || 'Vault signing failure' });
  }
});

app.post('/api/v1/orchestrator/vault/:actionId/reject', (req: Request, res: Response) => {
  try {
    const reason = typeof req.body?.reason === 'string' && req.body.reason.trim()
      ? req.body.reason.trim()
      : 'Rejected by reviewer';
    const request = orchestratorService.rejectVaultAction(req.params.actionId, reason);
    return res.json({ request });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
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

app.get('/api/v1/venture/domains', (req: Request, res: Response) => {
  const orgId = orgIdFrom(req);
  if (!orgMemberOrService(req, res, orgId)) return;
  res.json({ domains: listDomains(orgId) });
});

app.get('/api/v1/venture/:domain', (req: Request, res: Response) => {
  const { domain } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  const orgId = orgIdFrom(req);
  if (!orgMemberOrService(req, res, orgId)) return;
  res.json({ domain, entities: listDomain(orgId, domain) });
});

app.get('/api/v1/venture/:domain/:entityId', (req: Request, res: Response) => {
  const { domain, entityId } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  const orgId = orgIdFrom(req);
  if (!orgMemberOrService(req, res, orgId)) return;
  const entity = getEntity(orgId, domain, entityId);
  if (!entity) return res.status(404).json({ error: `Entity ${entityId} not found in ${domain}` });
  res.json(entity);
});

app.put('/api/v1/venture/:domain/:entityId', (req: Request, res: Response) => {
  const { domain, entityId } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  const orgId = orgIdFrom(req, req.body);
  if (!orgMemberOrService(req, res, orgId)) return;
  const { payload } = req.body || {};
  if (payload === undefined) {
    return res.status(400).json({ error: 'Missing payload' });
  }
  const entity = putEntity(orgId, domain, entityId, payload, 'user');
  res.json(entity);
});

app.delete('/api/v1/venture/:domain/:entityId', (req: Request, res: Response) => {
  const { domain, entityId } = req.params;
  if (!isVentureDomain(domain)) {
    return res.status(400).json({ error: `Unknown venture domain: ${domain}`, valid: VENTURE_DOMAINS });
  }
  const orgId = orgIdFrom(req);
  if (!orgMemberOrService(req, res, orgId)) return;
  if (!deleteEntity(orgId, domain, entityId)) {
    return res.status(404).json({ error: `Entity ${entityId} not found in ${domain}` });
  }
  res.status(204).end();
});

// --- Compounding Venture Intelligence: knowledge graph + hypothesis engine ---
import * as ventureIntel from './venture-intel/service.js';

const KG_KINDS = new Set<string>(ventureIntel.KG_KINDS);
const KG_EDGE_KINDS = new Set<string>(ventureIntel.KG_EDGE_KINDS);
const HYP_KINDS = new Set<string>(ventureIntel.HYPOTHESIS_KINDS);
const HYP_STATUSES = new Set<string>(ventureIntel.HYPOTHESIS_STATUSES);
const EXP_STATUSES = new Set<string>(ventureIntel.EXPERIMENT_STATUSES);
const EXEC_KINDS = new Set<string>(ventureIntel.EXECUTION_KINDS);

function orgIdFrom(req: Request, body?: any): string {
  return String(body?.orgId || req.query.orgId || 'local');
}

app.get('/api/v1/kg', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json(ventureIntel.getGraph(orgId));
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/kg/entities', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const row = ventureIntel.createEntity(orgId, {
      kind: String(req.body?.kind || ''), name: String(req.body?.name || ''),
      payload: req.body?.payload, source: p.kind === 'service' ? 'agent' : 'user',
      confidence: req.body?.confidence, refType: req.body?.refType, refId: req.body?.refId,
    });
    res.status(201).json({ entity: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.patch('/api/v1/kg/entities/:id', (req: Request, res: Response) => {
  try {
    const entity = consulDb.getKgEntity(req.params.id);
    if (!entity) return res.status(404).json({ error: 'Entity not found' });
    if (!orgMemberOrService(req, res, entity.org_id)) return;
    const row = ventureIntel.updateEntity(entity.id, {
      name: req.body?.name, payload: req.body?.payload,
      confidence: req.body?.confidence, source: req.body?.source,
    });
    res.json({ entity: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.delete('/api/v1/kg/entities/:id', (req: Request, res: Response) => {
  try {
    const entity = consulDb.getKgEntity(req.params.id);
    if (!entity) return res.status(404).json({ error: 'Entity not found' });
    if (!orgMemberOrService(req, res, entity.org_id)) return;
    consulDb.deleteKgEntity(entity.id);
    res.status(204).end();
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/kg/edges', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const row = ventureIntel.createEdge(orgId, {
      fromId: String(req.body?.fromId || ''), toId: String(req.body?.toId || ''),
      kind: String(req.body?.kind || ''), payload: req.body?.payload,
      source: p.kind === 'service' ? 'agent' : 'user',
    });
    res.status(201).json({ edge: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.delete('/api/v1/kg/edges/:id', (req: Request, res: Response) => {
  try {
    const edges = consulDb.listKgEdges(orgIdFrom(req));
    const edge = edges.find(e => e.id === req.params.id);
    if (!edge) return res.status(404).json({ error: 'Edge not found' });
    if (!orgMemberOrService(req, res, edge.org_id)) return;
    consulDb.deleteKgEdge(edge.id);
    res.status(204).end();
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Hypotheses ---

app.post('/api/v1/hypotheses', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const kind = req.body?.kind ? String(req.body.kind).toLowerCase() : 'market';
    if (!HYP_KINDS.has(kind)) return res.status(400).json({ error: `kind must be one of ${[...HYP_KINDS].join(', ')}` });
    const row = ventureIntel.createHypothesis(orgId, {
      statement: String(req.body?.statement || ''), kind,
      priority: req.body?.priority ? String(req.body.priority).toUpperCase() : undefined,
      ownerId: p.kind === 'user' ? p.userId : undefined,
      kgEntityId: req.body?.kgEntityId, payload: req.body?.payload,
    });
    res.status(201).json({ hypothesis: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.get('/api/v1/hypotheses', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    const status = req.query.status ? String(req.query.status).toUpperCase() : undefined;
    if (status && !HYP_STATUSES.has(status)) return res.status(400).json({ error: `status must be one of ${[...HYP_STATUSES].join(', ')}` });
    res.json({ hypotheses: consulDb.listHypotheses(orgId, status) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/hypotheses/board', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ board: ventureIntel.hypothesisBoard(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/hypotheses/:id', (req: Request, res: Response) => {
  try {
    const hyp = consulDb.getHypothesis(req.params.id);
    if (!hyp) return res.status(404).json({ error: 'Hypothesis not found' });
    if (!orgMemberOrService(req, res, hyp.org_id)) return;
    res.json({
      hypothesis: hyp,
      experiments: consulDb.listExperiments(hyp.org_id, hyp.id),
      evidence: consulDb.listEvidence(hyp.org_id, hyp.id),
      gates: consulDb.listDecisionGates(hyp.org_id, hyp.id),
      evaluation: ventureIntel.evaluateHypothesis(hyp.org_id, hyp.id),
    });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/hypotheses/:id', (req: Request, res: Response) => {
  try {
    const hyp = consulDb.getHypothesis(req.params.id);
    if (!hyp) return res.status(404).json({ error: 'Hypothesis not found' });
    if (!orgMemberOrService(req, res, hyp.org_id)) return;
    const patch: any = {};
    for (const k of ['statement', 'kind', 'priority', 'owner_id', 'kg_entity_id', 'payload_json'] as const) {
      if (req.body?.[k] !== undefined) patch[k] = req.body[k];
    }
    // camelCase aliases the UI sends
    if (req.body?.ownerId !== undefined) patch.owner_id = req.body.ownerId;
    if (req.body?.kgEntityId !== undefined) patch.kg_entity_id = req.body.kgEntityId;
    if (req.body?.payload !== undefined) patch.payload_json = JSON.stringify(req.body.payload);
    if (req.body?.status !== undefined) {
      const s = String(req.body.status).toUpperCase();
      if (!HYP_STATUSES.has(s)) return res.status(400).json({ error: `status must be one of ${[...HYP_STATUSES].join(', ')}` });
      patch.status = s;
    }
    if (req.body?.kind !== undefined) {
      const k = String(req.body.kind).toLowerCase();
      if (!HYP_KINDS.has(k)) return res.status(400).json({ error: `kind must be one of ${[...HYP_KINDS].join(', ')}` });
      patch.kind = k;
    }
    consulDb.updateHypothesis(hyp.id, patch);
    res.json({ hypothesis: consulDb.getHypothesis(hyp.id) });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.post('/api/v1/hypotheses/:id/experiments', (req: Request, res: Response) => {
  try {
    const hyp = consulDb.getHypothesis(req.params.id);
    if (!hyp) return res.status(404).json({ error: 'Hypothesis not found' });
    const p = orgMemberOrService(req, res, hyp.org_id);
    if (!p) return;
    const row = ventureIntel.createExperiment(hyp.org_id, {
      hypothesisId: hyp.id, title: String(req.body?.title || ''),
      method: req.body?.method, successCriteria: req.body?.successCriteria,
      costEstimateUsd: req.body?.costEstimateUsd != null ? Number(req.body.costEstimateUsd) : undefined,
      createdBy: p.kind === 'user' ? p.userId : undefined,
    });
    if (hyp.status === 'OPEN') consulDb.updateHypothesis(hyp.id, { status: 'TESTING' });
    res.status(201).json({ experiment: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.post('/api/v1/hypotheses/:id/evidence', (req: Request, res: Response) => {
  try {
    const hyp = consulDb.getHypothesis(req.params.id);
    if (!hyp) return res.status(404).json({ error: 'Hypothesis not found' });
    const p = orgMemberOrService(req, res, hyp.org_id);
    if (!p) return;
    const row = ventureIntel.createEvidence(hyp.org_id, {
      hypothesisId: hyp.id, experimentId: req.body?.experimentId,
      observation: String(req.body?.observation || ''), sourceUrl: req.body?.sourceUrl,
      stance: req.body?.stance, confidence: req.body?.confidence,
      payload: req.body?.payload, createdBy: p.kind === 'user' ? p.userId : undefined,
    });
    if (hyp.status === 'OPEN') consulDb.updateHypothesis(hyp.id, { status: 'TESTING' });
    res.status(201).json({ evidence: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.post('/api/v1/hypotheses/:id/evaluate', (req: Request, res: Response) => {
  try {
    const hyp = consulDb.getHypothesis(req.params.id);
    if (!hyp) return res.status(404).json({ error: 'Hypothesis not found' });
    if (!orgMemberOrService(req, res, hyp.org_id)) return;
    const result = ventureIntel.proposeGate(hyp.org_id, hyp.id);
    res.json(result);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.post('/api/v1/gates/:id/decide', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;
    const decision = String(req.body?.decision || '').toUpperCase();
    if (decision !== 'APPROVED' && decision !== 'REJECTED') return res.status(400).json({ error: 'decision must be APPROVED or REJECTED' });
    const p = orgMemberOrService(req, res, orgId);
    const gate = ventureIntel.decideGateForOrg(orgId, req.params.id, decision, p?.kind === 'user' ? p.userId : undefined);
    res.json({ gate });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

// --- Experiments ---

app.patch('/api/v1/experiments/:id', (req: Request, res: Response) => {
  try {
    const exp = consulDb.getExperiment(req.params.id);
    if (!exp) return res.status(404).json({ error: 'Experiment not found' });
    if (!orgMemberOrService(req, res, exp.org_id)) return;
    const patch: any = {};
    for (const k of ['title', 'method', 'success_criteria', 'cost_estimate_usd', 'result_json'] as const) {
      if (req.body?.[k] !== undefined) patch[k] = req.body[k];
    }
    if (req.body?.successCriteria !== undefined) patch.success_criteria = req.body.successCriteria;
    if (req.body?.costEstimateUsd !== undefined) patch.cost_estimate_usd = req.body.costEstimateUsd;
    if (req.body?.result !== undefined) patch.result_json = JSON.stringify(req.body.result);
    if (req.body?.status !== undefined) {
      const s = String(req.body.status).toUpperCase();
      if (!EXP_STATUSES.has(s)) return res.status(400).json({ error: `status must be one of ${[...EXP_STATUSES].join(', ')}` });
      patch.status = s;
    }
    consulDb.updateExperiment(exp.id, patch);
    res.json({ experiment: consulDb.getExperiment(exp.id) });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

// --- Executions (verified action ledger) ---

app.post('/api/v1/executions', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const row = ventureIntel.proposeExecution(orgId, {
      kind: String(req.body?.kind || ''), recommendation: String(req.body?.recommendation || ''),
      actionPayload: req.body?.actionPayload, hypothesisId: req.body?.hypothesisId,
      createdBy: p.kind === 'user' ? p.userId : undefined,
    });
    // Externally consequential actions are gated by the HITL vault — the
    // execution stays PENDING_APPROVAL until the vault action collects
    // signatures. 'charge' additionally carries a USD amount for dual-sig.
    if (['charge', 'email', 'publish', 'post', 'api_call'].includes(row.kind)) {
      const payload = row.action_payload_json ? JSON.parse(row.action_payload_json) : {};
      const amount = row.kind === 'charge' ? (Number(payload.amountUsd) || undefined) : undefined;
      const action = cryptographicApprovalVault.createActionRequest({
        actionType: 'GENERAL_ACTION',
        startupId: orgId,
        startupName: `Org ${orgId}`,
        beneficiaryDetails: row.recommendation,
        amountUSD: amount,
        generatedByAgent: 'VentureIntel',
        agentEvaluationSummary: `Recommended execution ${row.id} (${row.kind}) — requires explicit founder approval before it touches the outside world.`,
        verifiableEvidenceProof: row.action_payload_json,
      });
      consulDb.updateExecution(row.id, { approval_id: action.actionId });
      row.approval_id = action.actionId;
    }
    res.status(201).json({ execution: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.get('/api/v1/executions', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    const status = req.query.status ? String(req.query.status).toUpperCase() : undefined;
    res.json({ executions: consulDb.listExecutions(orgId, status) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/executions/:id/result', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;
    const status = String(req.body?.status || '').toUpperCase();
    if (!['EXECUTED', 'FAILED', 'REJECTED'].includes(status)) return res.status(400).json({ error: 'status must be EXECUTED, FAILED or REJECTED' });
    const existing = consulDb.getExecution(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Execution not found' });
    // Vault-linked executions cannot claim EXECUTED until the vault action
    // has collected its required signatures — the ledger stays honest.
    if (status === 'EXECUTED' && existing.approval_id) {
      const vaultAction = cryptographicApprovalVault.getAction(existing.approval_id);
      if (!vaultAction || vaultAction.status !== 'APPROVED') {
        return res.status(409).json({
          error: `Vault approval required — action ${existing.approval_id} is ${vaultAction?.status || 'missing'}, not APPROVED`,
          approvalId: existing.approval_id,
        });
      }
    }
    const row = ventureIntel.recordExecutionResult(req.params.id, orgId, {
      status: status as 'EXECUTED' | 'FAILED' | 'REJECTED',
      resultPayload: req.body?.result, approvalId: req.body?.approvalId,
    });
    res.json({ execution: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

// --- Playbooks ---

app.get('/api/v1/playbooks', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ playbooks: ventureIntel.ensureDefaultPlaybooks(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/playbooks', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const ts = new Date().toISOString();
    const row = {
      id: `pb_${crypto.randomBytes(8).toString('hex')}`, org_id: orgId,
      name: String(req.body?.name || ''), industry: req.body?.industry ? String(req.body.industry) : null,
      description: req.body?.description ? String(req.body.description) : null,
      skill_id: req.body?.skillId ? String(req.body.skillId) : null,
      status: 'AVAILABLE', created_at: ts, updated_at: ts,
    };
    if (!row.name) return res.status(400).json({ error: 'name is required' });
    consulDb.createVenturePlaybook(row);
    res.status(201).json({ playbook: row });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

app.patch('/api/v1/playbooks/:id', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;
    const patch: any = {};
    for (const k of ['name', 'industry', 'description', 'status'] as const) {
      if (req.body?.[k] !== undefined) patch[k] = req.body[k];
    }
    if (req.body?.skillId !== undefined) patch.skill_id = req.body.skillId;
    consulDb.updateVenturePlaybook(req.params.id, patch);
    res.json({ playbooks: consulDb.listVenturePlaybooks(orgId) });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

// Execute a playbook as a durable resolver run; results compound into the
// knowledge graph and (when linked) hypothesis evidence.
app.post('/api/v1/playbooks/:id/run', async (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const pb = consulDb.listVenturePlaybooks(orgId).find(x => x.id === req.params.id);
    if (!pb) return res.status(404).json({ error: 'Playbook not found' });
    if (pb.status !== 'AVAILABLE') return res.status(400).json({ error: `Playbook is ${pb.status}` });

    const hypothesisId = req.body?.hypothesisId ? String(req.body.hypothesisId) : undefined;
    const focus = req.body?.focus ? String(req.body.focus).trim() : '';
    const goal = [
      `Execute the "${pb.name}" playbook.`,
      pb.description ? `Playbook scope: ${pb.description}` : '',
      pb.skill_id ? `Primary skill: ${pb.skill_id}` : '',
      focus ? `Founder focus for this run: ${focus}` : '',
      ventureIntel.ventureDigest(orgId),
    ].filter(Boolean).join('\n');

    const spec = resolverRunSpec({ founderGoal: goal, startupContext: req.body?.startupContext },
      (req.body?.provider || process.env.AI_PROVIDER || 'simulation') as AIProviderType, 'research');
    const submitted = await localBackend.submit(spec);
    const run = await waitForRun(submitted.runId, 120_000);

    if (run.status !== 'DONE') {
      return res.status(run.status === 'FAILED' || run.status === 'CANCELLED' ? 500 : 202)
        .json({ runId: run.runId, status: run.status, error: run.error });
    }

    const output = run.output as any;
    const briefing = String(output?.executiveBriefing || output?.primaryStrategicObjective || `Playbook ${pb.name} completed`).slice(0, 500);
    const entity = ventureIntel.createEntity(orgId, {
      kind: 'document', name: `${pb.name} — run ${run.runId.slice(0, 12)}`,
      payload: { playbookId: pb.id, runId: run.runId, briefing, simulated: run.simulated },
      source: 'agent', refType: 'run', refId: run.runId,
    });

    let evidence = null;
    if (hypothesisId) {
      const hyp = consulDb.getHypothesis(hypothesisId);
      if (hyp && hyp.org_id === orgId) {
        evidence = ventureIntel.createEvidence(orgId, {
          hypothesisId, observation: briefing, stance: 'neutral',
          payload: { playbookId: pb.id, runId: run.runId, simulated: run.simulated },
          createdBy: p.kind === 'user' ? p.userId : undefined,
        });
      }
    }

    res.json({ runId: run.runId, output, entity: entity.id, evidence: evidence?.id ?? null, simulated: run.simulated });
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});

// --- Venture intelligence digest (agent prompts + briefing) ---

app.get('/api/v1/intel/digest', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ digest: ventureIntel.ventureDigest(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/intel/sync', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ sync: ventureIntel.syncInternalModules(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/intel/metrics', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    const metrics = ventureIntel.ventureMetrics(orgId);
    // Daily snapshot — metrics compound into a trend over time.
    const today = new Date().toISOString().slice(0, 10);
    consulDb.upsertIntelSnapshot(orgId, today, JSON.stringify(metrics));
    // Opted-in orgs also contribute anonymized aggregates to cohort benchmarks.
    if (consulDb.getBenchmarkOptIn(orgId)) {
      consulDb.upsertBenchmarkContribution(orgId, ventureIntel.currentPeriod(),
        JSON.stringify(ventureIntel.benchmarkContribution(orgId)));
    }
    const trend = consulDb.listIntelSnapshots(orgId, 30)
      .map(r => ({ date: r.date, ...JSON.parse(r.metrics_json) }));
    res.json({ metrics, trend });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Benchmark opt-in — org contributes anonymized aggregate metrics to the
// cohort. Only numeric rates/counts leave the org; suppressed below k=5.
// External connectors — Stripe revenue/subscription state → KG metrics.
app.get('/api/v1/intel/connectors', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ connectors: [
      { id: 'stripe', configured: stripeConnectorConfigured(), description: 'Revenue, subscriptions, customers → finance/metric KG nodes' },
    ] });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/intel/connectors/stripe/sync', async (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const result = await syncStripeToGraph(orgId);
    res.json({ result });
  } catch (err: any) { res.status(502).json({ error: err.message }); }
});

app.post('/api/v1/intel/benchmarks/opt-in', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    if (p.kind === 'anonymous' || p.kind === 'service') {
      return res.status(403).json({ error: 'Benchmark opt-in requires a signed-in user' });
    }
    const optIn = req.body?.optIn !== false;
    consulDb.setBenchmarkOptIn(orgId, optIn);
    res.json({ orgId, benchmarkOptIn: optIn });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/intel/benchmarks', (req: Request, res: Response) => {
  try {
    res.json({ benchmarks: ventureIntel.cohortBenchmarks(req.query.period ? String(req.query.period) : undefined) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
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
    const prevContent = orchestratorService.getSovereignSkillContent(req.params.id);
    const editedBy = (res.locals.principal as any)?.kind === 'user' ? (res.locals.principal as any).userId : null;
    if (prevContent) consulDb.recordSkillVersion(req.params.id, prevContent, editedBy);
    orchestratorService.updateSovereignSkillContent(req.params.id, content);
    const newVersion = consulDb.recordSkillVersion(req.params.id, content, editedBy);
    res.json({ success: true, skillId: req.params.id, version: newVersion });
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
    const signatureHeader = req.headers['x-hub-signature-256'] as string | undefined;
    const signature = signatureHeader?.replace(/^sha256=/, '');
    const result = webhookQueueService.enqueue(source || 'MERCURY', payload || {}, signature);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/webhooks/events', (_req: Request, res: Response) => {
  try {
    res.json({ events: webhookQueueService.getRecentEvents() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// BYOK (Bring Your Own Key) & Token Spend Observability
// Keys are org-scoped: a user manages keys for their own org; service principals may target any org.
function byokOrgScope(req: Request, res: Response, body?: any): string | null {
  const p = res.locals.principal as Principal | undefined;
  if (!p || p.kind === 'anonymous') {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  const requested = body?.orgId ?? req.query.orgId;
  if (p.kind === 'service') return String(requested || 'local');
  const own = p.orgId || 'local';
  const orgId = String(requested || own);
  if (orgId !== own && !orgRoleOf(p, orgId)) {
    res.status(403).json({ error: 'Not a member of this org' });
    return null;
  }
  return orgId;
}

app.get('/api/v1/orchestrator/byok', (req: Request, res: Response) => {
  try {
    const orgId = byokOrgScope(req, res);
    if (!orgId) return;
    res.json({
      status: aiProviderService.getByokStatus(orgId),
      activeProvider: aiProviderService.activeProviderFor(orgId),
      orgId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/orchestrator/byok', (req: Request, res: Response) => {
  try {
    const orgId = byokOrgScope(req, res, req.body);
    if (!orgId) return;
    const { provider, apiKey } = req.body;
    if (!provider || !apiKey) {
      return res.status(400).json({ error: 'Missing provider or apiKey' });
    }
    aiProviderService.setRuntimeKey(provider, apiKey, orgId);
    res.json({ success: true, provider, orgId, status: aiProviderService.getByokStatus(orgId)[provider] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// LLM subscription sign-in — users connect their own Claude Pro/Max or
// ChatGPT plan instead of paying per-token API prices. Tokens are OAuth
// credentials stored encrypted in the BYOK keystore; inference routes through
// the provider's subscription endpoint and meters at $0.
app.post('/api/v1/orchestrator/subscription', (req: Request, res: Response) => {
  try {
    const orgId = byokOrgScope(req, res, req.body);
    if (!orgId) return;
    const { provider, token, accountId } = req.body || {};
    if (provider !== 'claude' && provider !== 'chatgpt') {
      return res.status(400).json({ error: "provider must be 'claude' or 'chatgpt'" });
    }
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Missing subscription token' });
    }
    if (provider === 'chatgpt' && !accountId) {
      return res.status(400).json({ error: 'ChatGPT subscription requires accountId (chatgpt-account-id header value)' });
    }
    const secret = JSON.stringify({ token, accountId: accountId || undefined });
    aiProviderService.setRuntimeKey(`${provider}_subscription`, secret, orgId);
    res.json({ success: true, provider, orgId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/orchestrator/subscription/:provider', (req: Request, res: Response) => {
  try {
    const orgId = byokOrgScope(req, res);
    if (!orgId) return;
    const provider = req.params.provider;
    if (provider !== 'claude' && provider !== 'chatgpt') {
      return res.status(400).json({ error: "provider must be 'claude' or 'chatgpt'" });
    }
    const removed = aiProviderService.removeRuntimeKey(`${provider}_subscription`, orgId);
    return res.json({ success: removed, provider, orgId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/orchestrator/byok/:provider', (req: Request, res: Response) => {
  try {
    const orgId = byokOrgScope(req, res);
    if (!orgId) return;
    const removed = aiProviderService.removeRuntimeKey(req.params.provider, orgId);
    return res.json({ success: removed, provider: req.params.provider, orgId });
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

app.get('/api/v1/orchestrator/mentors', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ mentors: orchestratorService.listMentors(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/orchestrator/mentors', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;
    const profile = req.body?.mentor;
    if (!profile?.name) return res.status(400).json({ error: 'Mentor name is required' });
    res.status(201).json({ mentor: orchestratorService.addMentor(orgId, profile) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/orchestrator/mentors/:id', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    const removed = orchestratorService.removeMentor(orgId, req.params.id);
    if (!removed) return res.status(404).json({ error: 'Mentor not found' });
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/orchestrator/investors', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ investors: orchestratorService.listInvestors(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/orchestrator/investors', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req, req.body);
    if (!orgMemberOrService(req, res, orgId)) return;
    const profile = req.body?.investor;
    if (!profile?.name || !profile?.firmName) {
      return res.status(400).json({ error: 'Investor name and firmName are required' });
    }
    res.status(201).json({ investor: orchestratorService.addInvestor(orgId, profile) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/orchestrator/investors/:id', (req: Request, res: Response) => {
  try {
    const orgId = orgIdFrom(req);
    if (!orgMemberOrService(req, res, orgId)) return;
    const removed = orchestratorService.removeInvestor(orgId, req.params.id);
    if (!removed) return res.status(404).json({ error: 'Investor not found' });
    res.json({ ok: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// The former hardcoded demo-pipeline route and its GET / HTML demo page were
// removed: the page injected agent output via innerHTML (XSS sink), used
// emoji/gradient chrome against the design contract, and the pipeline only
// existed to feed it. GET / now falls through to 404.



// --- Orgs, memberships & invites (multi-tenancy foundation) ---
const ORG_ROLES = ['OWNER', 'ADMIN', 'APPROVER', 'CONTRIBUTOR', 'OBSERVER'] as const;
type OrgRole = (typeof ORG_ROLES)[number];
const ORG_ROLE_RANK: Record<OrgRole, number> = { OBSERVER: 0, CONTRIBUTOR: 1, APPROVER: 2, ADMIN: 3, OWNER: 4 };
const LOCAL_ORG_ID = 'local';

function orgPrincipal(req: Request, res: Response): Principal | null {
  const p = (res.locals.principal ?? { kind: 'anonymous' }) as Principal;
  return p.kind === 'anonymous' ? null : p;
}

function orgRoleOf(p: Principal, orgId: string): OrgRole | null {
  if (p.kind === 'service') return 'OWNER';
  if (p.kind !== 'user') return null;
  const m = consulDb.getMembership(orgId, p.userId);
  return (m?.role as OrgRole) ?? null;
}

function requireOrgRole(req: Request, res: Response, orgId: string, min: OrgRole): Principal | null {
  const p = orgPrincipal(req, res);
  if (!p) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  const role = orgRoleOf(p, orgId);
  if (!role || ORG_ROLE_RANK[role] < ORG_ROLE_RANK[min]) {
    res.status(403).json({ error: `Requires ${min} role in this org` });
    return null;
  }
  return p;
}

function ensureLocalOrg() {
  if (!consulDb.getOrg(LOCAL_ORG_ID)) {
    consulDb.createOrg(LOCAL_ORG_ID, 'Local Workspace', null, 'local');
  }
}

app.post('/api/v1/orgs', (req: Request, res: Response) => {
  try {
    const p = orgPrincipal(req, res);
    if (!p || p.kind !== 'user') return res.status(401).json({ error: 'Sign in to create an organization' });
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Organization name is required' });
    const id = `org_${crypto.randomBytes(8).toString('hex')}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || null;
    consulDb.createOrg(id, name, p.userId, slug);
    consulDb.upsertMembership(id, p.userId, 'OWNER');
    res.status(201).json({ org: consulDb.getOrg(id) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/orgs', (req: Request, res: Response) => {
  try {
    ensureLocalOrg();
    const p = orgPrincipal(req, res);
    if (!p) return res.status(401).json({ error: 'Authentication required' });
    if (p.kind === 'service') return res.json({ orgs: consulDb.listOrgs() });
    if (p.kind !== 'user') return res.status(401).json({ error: 'Authentication required' });
    const orgs = consulDb.listOrgsForUser(p.userId).map(m => ({
      ...consulDb.getOrg(m.orgId),
      role: m.role,
    })).filter(o => o && o.id);
    res.json({ orgs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/orgs/:orgId', (req: Request, res: Response) => {
  try {
    ensureLocalOrg();
    if (!requireOrgRole(req, res, req.params.orgId, 'OBSERVER')) return;
    const org = consulDb.getOrg(req.params.orgId);
    if (!org) return res.status(404).json({ error: 'Organization not found' });
    const members = consulDb.listMemberships(req.params.orgId);
    res.json({ org, members });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/orgs/:orgId/invites', async (req: Request, res: Response) => {
  try {
    ensureLocalOrg();
    const p = requireOrgRole(req, res, req.params.orgId, 'ADMIN');
    if (!p) return;
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = String(req.body?.role || 'CONTRIBUTOR').toUpperCase();
    if (!email || !email.includes('@')) return res.status(400).json({ error: 'A valid email is required' });
    if (!ORG_ROLES.includes(role as OrgRole)) return res.status(400).json({ error: `role must be one of ${ORG_ROLES.join(', ')}` });
    const token = `inv_${crypto.randomBytes(24).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    consulDb.createInvite(token, req.params.orgId, email, role, p.kind === 'user' ? p.userId : null, expiresAt);
    const org = consulDb.getOrg(req.params.orgId);
    const acceptUrl = `${webBaseUrl}/invite/${token}`;
    // Fire-and-forget email when RESEND_API_KEY is configured; the token
    // and link are always returned so paste-based acceptance always works.
    const mail = sendInviteEmail(email, org?.name || req.params.orgId, role, acceptUrl)
      .catch(() => ({ sent: false }));
    res.status(201).json({ invite: { token, email, role, expiresAt }, acceptPath: `/invite/${token}`, emailed: (await mail).sent });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/orgs/:orgId/invites', (req: Request, res: Response) => {
  try {
    ensureLocalOrg();
    if (!requireOrgRole(req, res, req.params.orgId, 'ADMIN')) return;
    res.json({ invites: consulDb.listInvites(req.params.orgId) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/invites/:token/accept', (req: Request, res: Response) => {
  try {
    const p = orgPrincipal(req, res);
    if (!p || p.kind !== 'user') return res.status(401).json({ error: 'Sign in to accept an invite' });
    const invite = consulDb.getInvite(req.params.token);
    if (!invite) return res.status(404).json({ error: 'Invite not found' });
    if (invite.acceptedAt) return res.status(409).json({ error: 'Invite already accepted' });
    if (new Date(invite.expiresAt).getTime() < Date.now()) return res.status(410).json({ error: 'Invite expired' });
    if (invite.email !== p.email.toLowerCase()) {
      return res.status(403).json({ error: `This invite was issued to ${invite.email}` });
    }
    consulDb.upsertMembership(invite.orgId, p.userId, invite.role);
    consulDb.markInviteAccepted(invite.token);
    res.json({ org: consulDb.getOrg(invite.orgId), role: invite.role });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/v1/orgs/:orgId/members/:userId', (req: Request, res: Response) => {
  try {
    ensureLocalOrg();
    if (!requireOrgRole(req, res, req.params.orgId, 'ADMIN')) return;
    const role = String(req.body?.role || '').toUpperCase();
    if (!ORG_ROLES.includes(role as OrgRole)) return res.status(400).json({ error: `role must be one of ${ORG_ROLES.join(', ')}` });
    const target = consulDb.getMembership(req.params.orgId, req.params.userId);
    if (!target) return res.status(404).json({ error: 'Member not found' });
    if (target.role === 'OWNER' && role !== 'OWNER') {
      const owners = consulDb.listMemberships(req.params.orgId).filter(m => m.role === 'OWNER');
      if (owners.length <= 1) return res.status(409).json({ error: 'Cannot demote the last OWNER' });
    }
    consulDb.upsertMembership(req.params.orgId, req.params.userId, role);
    res.json({ member: consulDb.getMembership(req.params.orgId, req.params.userId) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/orgs/:orgId/members/:userId', (req: Request, res: Response) => {
  try {
    ensureLocalOrg();
    if (!requireOrgRole(req, res, req.params.orgId, 'ADMIN')) return;
    const target = consulDb.getMembership(req.params.orgId, req.params.userId);
    if (!target) return res.status(404).json({ error: 'Member not found' });
    if (target.role === 'OWNER') {
      const owners = consulDb.listMemberships(req.params.orgId).filter(m => m.role === 'OWNER');
      if (owners.length <= 1) return res.status(409).json({ error: 'Cannot remove the last OWNER' });
    }
    consulDb.removeMembership(req.params.orgId, req.params.userId);
    res.json({ removed: req.params.userId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// --- Collaborative sessions (multiplayer AI) ---
function sessionAccess(req: Request, res: Response, sessionId: string): { p: Principal; session: any; role: OrgRole } | null {
  const p = orgPrincipal(req, res);
  if (!p) { res.status(401).json({ error: 'Authentication required' }); return null; }
  const session = consulDb.getCollabSession(sessionId);
  if (!session) { res.status(404).json({ error: 'Session not found' }); return null; }
  let role: OrgRole | null = null;
  if (p.kind === 'user') {
    const m = consulDb.getSessionMember(sessionId, p.userId);
    role = (m?.role as OrgRole) ?? null;
    if (p.userId === session.ownerId) role = 'OWNER';
  } else {
    role = 'OWNER'; // service principal
  }
  if (!role) { res.status(403).json({ error: 'Not a member of this session' }); return null; }
  return { p, session, role };
}

function requireSessionRole(req: Request, res: Response, sessionId: string, min: OrgRole) {
  const access = sessionAccess(req, res, sessionId);
  if (!access) return null;
  if (ORG_ROLE_RANK[access.role] < ORG_ROLE_RANK[min]) {
    res.status(403).json({ error: `Requires ${min} role in this session` });
    return null;
  }
  return access;
}

app.post('/api/v1/sessions', (req: Request, res: Response) => {
  try {
    const p = orgPrincipal(req, res);
    if (!p || p.kind !== 'user') return res.status(401).json({ error: 'Sign in to create a session' });
    const orgId = String(req.body?.orgId || 'local');
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Session title is required' });
    const orgRole = orgRoleOf(p, orgId);
    if (!orgRole) return res.status(403).json({ error: 'Not a member of this org' });
    const id = `ses_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createCollabSession(id, orgId, title, p.userId, req.body?.runId ?? null);
    consulDb.addSessionMember(id, p.userId, 'OWNER');
    consulDb.appendSessionEvent(id, 'system', p.userId, { text: `Session created by ${p.name || p.email}` });
    res.status(201).json({ session: consulDb.getCollabSession(id) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/sessions', (req: Request, res: Response) => {
  try {
    const p = orgPrincipal(req, res);
    if (!p) return res.status(401).json({ error: 'Authentication required' });
    const orgId = String(req.query.orgId || 'local');
    if (p.kind !== 'service' && !orgRoleOf(p, orgId)) {
      return res.status(403).json({ error: 'Not a member of this org' });
    }
    res.json({ sessions: consulDb.listCollabSessions(orgId) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/sessions/:id', (req: Request, res: Response) => {
  try {
    const access = sessionAccess(req, res, req.params.id);
    if (!access) return;
    const members = consulDb.listSessionMembers(req.params.id).map(m => ({
      ...m,
      online: m.lastSeen ? Date.now() - new Date(m.lastSeen).getTime() < 30_000 : false,
    }));
    res.json({ session: access.session, members });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/sessions/:id/members', (req: Request, res: Response) => {
  try {
    const access = sessionAccess(req, res, req.params.id);
    if (!access) return;
    const isSessionOwner = access.role === 'OWNER';
    const orgAdmin = access.p.kind === 'service' || (access.p.kind === 'user' && ['ADMIN', 'OWNER'].includes(orgRoleOf(access.p, access.session.orgId) || ''));
    if (!isSessionOwner && !orgAdmin) return res.status(403).json({ error: 'Requires session OWNER or org ADMIN' });
    const userId = String(req.body?.userId || '');
    const role = String(req.body?.role || 'CONTRIBUTOR').toUpperCase();
    if (!ORG_ROLES.includes(role as OrgRole)) return res.status(400).json({ error: `role must be one of ${ORG_ROLES.join(', ')}` });
    if (access.p.kind === 'user' && userId !== access.p.userId) {
      const orgRole = orgRoleOf(access.p, access.session.orgId);
      const targetOrgRole = orgRoleOf({ kind: 'user', userId, email: '', name: '', role: 'MEMBER', orgId: '' } as Principal, access.session.orgId);
      if (orgRole !== 'OWNER' && targetOrgRole !== null && ORG_ROLE_RANK[orgRole as OrgRole] < ORG_ROLE_RANK[targetOrgRole as OrgRole]) {
        return res.status(403).json({ error: 'Cannot grant a role above your own org role' });
      }
    }
    consulDb.addSessionMember(req.params.id, userId, role);
    consulDb.appendSessionEvent(req.params.id, 'system', access.p.kind === 'user' ? access.p.userId : null, { text: `Member added with role ${role}` });
    res.status(201).json({ member: consulDb.getSessionMember(req.params.id, userId) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/sessions/:id/members/:userId', (req: Request, res: Response) => {
  try {
    const access = sessionAccess(req, res, req.params.id);
    if (!access) return;
    const isSessionOwner = access.role === 'OWNER';
    const orgAdmin = access.p.kind === 'service' || (access.p.kind === 'user' && ['ADMIN', 'OWNER'].includes(orgRoleOf(access.p, access.session.orgId) || ''));
    if (!isSessionOwner && !orgAdmin) return res.status(403).json({ error: 'Requires session OWNER or org ADMIN' });
    if (req.params.userId === access.session.ownerId) return res.status(409).json({ error: 'Cannot remove the session owner — hand off first' });
    consulDb.removeSessionMember(req.params.id, req.params.userId);
    consulDb.appendSessionEvent(req.params.id, 'system', access.p.kind === 'user' ? access.p.userId : null, { text: 'Member removed' });
    res.json({ removed: req.params.userId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/sessions/:id/presence', (req: Request, res: Response) => {
  try {
    const access = sessionAccess(req, res, req.params.id);
    if (!access || access.p.kind !== 'user') return;
    consulDb.heartbeatSessionMember(req.params.id, access.p.userId);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/sessions/:id/events', (req: Request, res: Response) => {
  try {
    const access = requireSessionRole(req, res, req.params.id, 'CONTRIBUTOR');
    if (!access) return;
    const kind = String(req.body?.kind || 'comment');
    if (!['comment', 'status', 'note'].includes(kind)) return res.status(400).json({ error: 'kind must be comment|status|note' });
    const id = consulDb.appendSessionEvent(req.params.id, kind, access.p.kind === 'user' ? access.p.userId : null, req.body?.body ?? {});
    res.status(201).json({ id });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/sessions/:id/events', (req: Request, res: Response) => {
  try {
    const access = sessionAccess(req, res, req.params.id);
    if (!access) return;
    const after = Number(req.query.after || 0);
    res.json({ events: consulDb.listSessionEvents(req.params.id, after) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/sessions/:id/handoff', (req: Request, res: Response) => {
  try {
    const access = sessionAccess(req, res, req.params.id);
    if (!access) return;
    if (access.role !== 'OWNER' && !(access.p.kind === 'user' && orgRoleOf(access.p, access.session.orgId) === 'OWNER')) {
      return res.status(403).json({ error: 'Requires session OWNER or org OWNER' });
    }
    const userId = String(req.body?.userId || '');
    const target = consulDb.getSessionMember(req.params.id, userId);
    if (!target) return res.status(404).json({ error: 'Target is not a session member' });
    consulDb.updateCollabSession(req.params.id, { ownerId: userId });
    consulDb.addSessionMember(req.params.id, userId, 'OWNER');
    consulDb.appendSessionEvent(req.params.id, 'handoff', access.p.kind === 'user' ? access.p.userId : null, { to: userId });
    res.json({ session: consulDb.getCollabSession(req.params.id) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/sessions/:id/status', (req: Request, res: Response) => {
  try {
    const access = requireSessionRole(req, res, req.params.id, 'CONTRIBUTOR');
    if (!access) return;
    const status = String(req.body?.status || '').toUpperCase();
    if (!['ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED'].includes(status)) {
      return res.status(400).json({ error: 'status must be ACTIVE|PAUSED|COMPLETED|ARCHIVED' });
    }
    consulDb.updateCollabSession(req.params.id, { status });
    consulDb.appendSessionEvent(req.params.id, 'status', access.p.kind === 'user' ? access.p.userId : null, { status });
    res.json({ session: consulDb.getCollabSession(req.params.id) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// SSE stream — replays durable session_events then polls sqlite (same
// pattern as the run-events stream; fetch-reader carries the auth header).
app.get('/api/v1/sessions/:id/stream', (req: Request, res: Response) => {
  const access = sessionAccess(req, res, req.params.id);
  if (!access) return;
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const send = (event: string, data: unknown) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  let cursor = Number(req.query.after || 0);
  let closed = false;
  const startedAt = Date.now();
  const heartbeat = setInterval(() => { if (!closed) res.write(': heartbeat\n\n'); }, 15_000);
  const poll = setInterval(() => {
    if (closed || Date.now() - startedAt > 5 * 60_000) {
      clearInterval(poll); clearInterval(heartbeat);
      if (!closed) { closed = true; send('stream.timeout', { resumeAfter: cursor }); res.end(); }
      return;
    }
    const events = consulDb.listSessionEvents(req.params.id, cursor);
    for (const e of events) { cursor = e.id; send('session.event', e); }
    if (access.p.kind === 'user') consulDb.heartbeatSessionMember(req.params.id, access.p.userId);
  }, 400);
  req.on('close', () => { closed = true; clearInterval(poll); clearInterval(heartbeat); });
});



// --- Risk register ---
const RISK_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const RISK_STATUSES = ['OPEN', 'MITIGATING', 'ACCEPTED', 'CLOSED'];

app.post('/api/v1/risks', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Risk title is required' });
    const lvl = (v: any, d: string) => { const x = String(v || d).toUpperCase(); return RISK_LEVELS.includes(x) ? x : null; };
    const likelihood = lvl(req.body?.likelihood, 'MEDIUM');
    const impact = lvl(req.body?.impact, 'MEDIUM');
    if (!likelihood || !impact) return res.status(400).json({ error: `likelihood/impact must be one of ${RISK_LEVELS.join(', ')}` });
    const id = `risk_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createRisk(id, orgId, title, {
      description: req.body?.description ? String(req.body.description) : null,
      category: req.body?.category ? String(req.body.category) : null,
      likelihood, impact,
      mitigation: req.body?.mitigation ? String(req.body.mitigation) : null,
      ownerId: p.kind === 'user' ? p.userId : null,
    });
    res.status(201).json({ risk: consulDb.getRisk(id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/risks', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const W: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
    const score = (r: any) => (W[r.likelihood] || 0) * (W[r.impact] || 0);
    const risks = consulDb.listRisks(orgId)
      .map(r => ({ ...r, score: score(r) }))
      .sort((a, b) => b.score - a.score || b.updatedAt.localeCompare(a.updatedAt));
    res.json({ risks });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/risks/:id', (req: Request, res: Response) => {
  try {
    const risk = consulDb.getRisk(req.params.id);
    if (!risk) return res.status(404).json({ error: 'Risk not found' });
    if (!orgMemberOrService(req, res, risk.orgId)) return;
    const patch: any = {};
    for (const k of ['title', 'description', 'category', 'likelihood', 'impact', 'status', 'mitigation'] as const) {
      if (req.body?.[k] !== undefined) patch[k] = req.body[k] === null ? null : String(req.body[k]).toUpperCase();
    }
    if (patch.likelihood && !RISK_LEVELS.includes(patch.likelihood)) return res.status(400).json({ error: 'Invalid likelihood' });
    if (patch.impact && !RISK_LEVELS.includes(patch.impact)) return res.status(400).json({ error: 'Invalid impact' });
    if (patch.status && !RISK_STATUSES.includes(patch.status)) return res.status(400).json({ error: `status must be one of ${RISK_STATUSES.join(', ')}` });
    consulDb.updateRisk(risk.id, patch);
    res.json({ risk: consulDb.getRisk(risk.id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});










// --- Onboarding: sample company seed + checklist (B35) ---
app.post('/api/v1/onboarding/sample', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const uid = p.kind === 'user' ? p.userId : null;
    const seeded: string[] = [];

    // Sample company: "Northwind Analytics" — B2B SaaS analytics
    const g1 = `goal_${crypto.randomBytes(6).toString('hex')}`;
    consulDb.createGoal(g1, orgId, '[SAMPLE] Reach $25k MRR', 'Sample goal — replace with your own target.', 'Q4 2027', uid);
    consulDb.createMilestone(`ms_${crypto.randomBytes(6).toString('hex')}`, g1, 'Close first 10 design partners');
    consulDb.createMilestone(`ms_${crypto.randomBytes(6).toString('hex')}`, g1, 'Ship self-serve onboarding');
    seeded.push('goals');

    const r1 = `risk_${crypto.randomBytes(6).toString('hex')}`;
    consulDb.createRisk(r1, orgId, '[SAMPLE] Incumbent bundles analytics free', { likelihood: 'MEDIUM', impact: 'HIGH', category: 'competition', mitigation: 'Focus on agent-native workflows they cannot copy' });
    seeded.push('risks');

    const d1 = `doc_${crypto.randomBytes(6).toString('hex')}`;
    consulDb.createDocument(d1, orgId, '[SAMPLE] Company one-pager', 'doc',
      '# Northwind Analytics\n\nAgent-native product analytics for B2B SaaS.\n\n## Problem\nFounders cannot see which agent actions drive retention.\n\n## Solution\nAttribute every agent run to revenue outcomes.', uid);
    seeded.push('documents');

    const res1 = `res_${crypto.randomBytes(6).toString('hex')}`;
    consulDb.createResearchItem(res1, orgId, '[SAMPLE] Agent analytics market size', { kind: 'market', confidence: 'MEDIUM', findings: 'Sample finding — replace with real research.', sourceUrl: null });
    seeded.push('research');

    const a = { startingRevenue: 0, monthlyGrowthPct: 20, grossMarginPct: 75, monthlyOpex: 12000, startingCash: 250000, months: 18 };
    const pid = `plan_${crypto.randomBytes(6).toString('hex')}`;
    consulDb.createFinancialPlan(pid, orgId, '[SAMPLE] Seed runway plan', JSON.stringify(a), JSON.stringify((() => {
      const rows: any[] = []; let rev = 0, cash = a.startingCash;
      for (let m = 1; m <= a.months; m++) { rev = m === 1 ? 0 : rev * (1 + a.monthlyGrowthPct / 100); const gp = rev * a.grossMarginPct / 100; const net = gp - a.monthlyOpex; cash += net; rows.push({ month: m, revenue: Math.round(rev), grossProfit: Math.round(gp), net: Math.round(net), cash: Math.round(cash) }); }
      return rows;
    })()), uid);
    seeded.push('finance');

    // Venture sample workspace (covenants, dataroom, milestone claims, …) —
    // explicit opt-in only; normal reads never auto-seed demo rows.
    seedVentureDomains(orgId);
    seeded.push('venture-domains');

    res.status(201).json({ seeded, orgId });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/onboarding/status', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const checklist = [
      { key: 'org', label: 'Organization created', done: !!consulDb.getOrg(orgId) || orgId === 'local' },
      { key: 'members', label: 'Team invited', done: consulDb.listMemberships(orgId).length > 1 || orgId === 'local' },
      { key: 'goal', label: 'First goal defined', done: consulDb.listGoals(orgId).length > 0 },
      { key: 'risk', label: 'Risk register started', done: consulDb.listRisks(orgId).length > 0 },
      { key: 'doc', label: 'Company doc written', done: consulDb.listDocuments(orgId).length > 0 },
      { key: 'research', label: 'Market research logged', done: consulDb.listResearchItems(orgId).length > 0 },
      { key: 'plan', label: 'Financial plan modeled', done: consulDb.listFinancialPlans(orgId).length > 0 },
      { key: 'session', label: 'Agent session run', done: consulDb.listCollabSessions(orgId).length > 0 },
    ];
    res.json({ orgId, checklist, complete: checklist.every(c => c.done), progress: Math.round(checklist.filter(c => c.done).length / checklist.length * 100) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Account: data export & deletion ---
app.get('/api/v1/account/export', (req: Request, res: Response) => {
  try {
    const p = res.locals.principal as Principal;
    if (!p || p.kind !== 'user') return res.status(401).json({ error: 'Sign in required' });
    const data = consulDb.exportUserData(p.userId);
    if (!data) return res.status(404).json({ error: 'User not found' });
    res.setHeader('Content-Disposition', `attachment; filename="consul-export-${p.userId}.json"`);
    res.json(data);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/account', (req: Request, res: Response) => {
  try {
    const p = res.locals.principal as Principal;
    if (!p || p.kind !== 'user') return res.status(401).json({ error: 'Sign in required' });
    const blocked = consulDb.orgsWhereUserIsLastOwner(p.userId);
    if (blocked.length > 0) {
      return res.status(409).json({ error: `Cannot delete account — you are the last OWNER of org(s): ${blocked.join(', ')}. Transfer ownership first.` });
    }
    consulDb.deleteUserAccount(p.userId);
    res.json({ deleted: p.userId, note: 'Profile, sessions and memberships removed. Org content you authored is retained per ledger immutability.' });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Artifacts (versioned run deliverables) + workspace handoffs ---
app.post('/api/v1/runs/:runId/artifacts', (req: Request, res: Response) => {
  try {
    const run = consulDb.getRun?.(req.params.runId) || (consulDb as any).getRunById?.(req.params.runId);
    if (!run) return res.status(404).json({ error: 'Run not found' });
    const orgId = String(run.org_id ?? run.orgId);
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const kind = String(req.body?.kind || 'deliverable');
    const contentJson = JSON.stringify(req.body?.content ?? req.body ?? {});
    const id = `art_${crypto.randomBytes(8).toString('hex')}`;
    const version = consulDb.createArtifact(id, req.params.runId, kind, req.body?.title ? String(req.body.title) : null, contentJson);
    res.status(201).json({ artifact: consulDb.getArtifact(id), version });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/runs/:runId/artifacts', (req: Request, res: Response) => {
  try {
    const run = consulDb.getRun?.(req.params.runId) || (consulDb as any).getRunById?.(req.params.runId);
    if (!run) return res.status(404).json({ error: 'Run not found' });
    const orgId = String(run.org_id ?? run.orgId);
    if (!orgMemberOrService(req, res, orgId)) return;
    const kind = req.query.kind ? String(req.query.kind) : undefined;
    res.json({ artifacts: consulDb.listArtifacts(req.params.runId, kind) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/artifacts/:id', (req: Request, res: Response) => {
  try {
    const art = consulDb.getArtifact(req.params.id);
    if (!art) return res.status(404).json({ error: 'Artifact not found' });
    const run = consulDb.getRun?.(art.runId) || (consulDb as any).getRunById?.(art.runId);
    const orgId = run ? String((run as any).org_id ?? (run as any).orgId) : 'local';
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ artifact: art });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/handoffs', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const fromAgent = String(req.body?.fromAgent || '').trim();
    const toAgent = String(req.body?.toAgent || '').trim();
    if (!fromAgent || !toAgent) return res.status(400).json({ error: 'fromAgent and toAgent are required' });
    const id = `ho_${crypto.randomBytes(8).toString('hex')}`;
    const h = consulDb.createHandoff(id, orgId, fromAgent, toAgent, req.body?.runId ? String(req.body.runId) : null, JSON.stringify(req.body?.context ?? {}));
    res.status(201).json({ handoff: h });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/handoffs', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ handoffs: consulDb.listHandoffs(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/handoffs/:id', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const status = String(req.body?.status || '').toUpperCase();
    if (!['PENDING', 'ACCEPTED', 'COMPLETED', 'REJECTED'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    consulDb.updateHandoffStatus(req.params.id, status as any);
    res.json({ handoff: consulDb.listHandoffs(orgId).find(h => h.id === req.params.id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Agent configs: model routing, budgets, permissions ---
app.get('/api/v1/agents/configs', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ configs: consulDb.listAgentConfigs(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.put('/api/v1/agents/configs/:agentKey', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const cfg = consulDb.upsertAgentConfig(req.params.agentKey, orgId, {
      provider: req.body?.provider,
      model: req.body?.model,
      maxCallsPerRun: req.body?.maxCallsPerRun,
      maxTokensPerRun: req.body?.maxTokensPerRun,
      monthlyTokenBudget: req.body?.monthlyTokenBudget,
      permissions: req.body?.permissions,
    });
    res.json({ config: cfg });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/agents/configs/:agentKey', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    consulDb.deleteAgentConfig(req.params.agentKey, orgId);
    res.json({ deleted: req.params.agentKey });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Billing: plans, subscriptions, usage metering ---
app.get('/api/v1/billing/plans', (_req: Request, res: Response) => {
  try { res.json({ plans: consulDb.listPlans() }); }
  catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/billing/subscription', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const sub = consulDb.getSubscription(orgId);
    const plan = sub ? consulDb.getPlan(sub.planCode) : null;
    res.json({ subscription: sub || null, plan: plan || null, usage: consulDb.getUsage(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/billing/subscription', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    // Plan changes require OWNER/ADMIN
    if (p.kind === 'user') {
      const role = orgRoleOf(p, orgId);
      if (role !== 'OWNER' && role !== 'ADMIN') {
        return res.status(403).json({ error: 'Only org OWNER or ADMIN can change the subscription' });
      }
    }
    const plan = consulDb.getPlan(String(req.body?.planCode || ''));
    if (!plan) return res.status(400).json({ error: 'Unknown plan code' });
    // Paid plans activate only via Stripe checkout (webhook confirms payment)
    // or explicit operator opt-in on self-hosted instances. Never let an API
    // call mint paid entitlements for free.
    if (plan.priceCents > 0 && process.env.CONSUL_MANUAL_BILLING !== 'true') {
      if (stripeBillingConfigured()) {
        return res.status(402).json({ error: 'Paid plans activate via Stripe checkout — use /billing/checkout.', checkoutRequired: true });
      }
      return res.status(402).json({ error: 'Paid plans need a billing provider. Self-hosted operators can set CONSUL_MANUAL_BILLING=true to manage plans manually.' });
    }
    const seats = Math.max(1, Math.min(plan.seatLimit, Number(req.body?.seats) || 1));
    consulDb.upsertSubscription(orgId, plan.code, seats);
    res.json({ subscription: consulDb.getSubscription(orgId), plan });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/billing/usage', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const period = req.query.period ? String(req.query.period) : undefined;
    res.json({ period: period || consulDb.currentPeriod(), usage: consulDb.getUsage(orgId, period) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/billing/credits', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const period = req.query.period ? String(req.query.period) : undefined;
    res.json({ period: period || consulDb.currentPeriod(), credits: consulDb.managedCredits(orgId, period) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/billing/checkout', async (req: Request, res: Response) => {
  try {
    if (!stripeBillingConfigured()) {
      return res.status(503).json({ error: 'Stripe billing not configured (STRIPE_SECRET_KEY + STRIPE_PRICE_* unset). Subscription management is in manual/invoice mode.' });
    }
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    if (p.kind === 'user') {
      const role = orgRoleOf(p, orgId);
      if (role !== 'OWNER' && role !== 'ADMIN') return res.status(403).json({ error: 'Only org OWNER or ADMIN can start checkout' });
    }
    const plan = consulDb.getPlan(String(req.body?.planCode || ''));
    if (!plan) return res.status(400).json({ error: 'Unknown plan code' });
    const seats = Math.max(1, Math.min(plan.seatLimit, Number(req.body?.seats) || 1));
    const session = await createCheckoutSession(orgId, plan.code, seats, webBaseUrl);
    res.json({ checkoutUrl: session.url, sessionId: session.id });
  } catch (err: any) { res.status(502).json({ error: err.message }); }
});

app.post('/api/v1/billing/portal', async (req: Request, res: Response) => {
  try {
    if (!stripeBillingConfigured()) {
      return res.status(503).json({ error: 'Stripe billing not configured (STRIPE_SECRET_KEY unset).' });
    }
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const session = await createPortalSession(orgId, webBaseUrl);
    res.json({ portalUrl: session.url });
  } catch (err: any) { res.status(502).json({ error: err.message }); }
});

// --- Financial plans (explicit assumptions → computed projection) ---
interface PlanAssumptions {
  startingRevenue: number; monthlyGrowthPct: number; grossMarginPct: number;
  monthlyOpex: number; startingCash: number; months: number;
}

function projectPlan(a: PlanAssumptions) {
  const rows: any[] = [];
  let revenue = a.startingRevenue;
  let cash = a.startingCash;
  for (let m = 1; m <= a.months; m++) {
    revenue = m === 1 ? a.startingRevenue : revenue * (1 + a.monthlyGrowthPct / 100);
    const grossProfit = revenue * (a.grossMarginPct / 100);
    const net = grossProfit - a.monthlyOpex;
    cash += net;
    rows.push({ month: m, revenue: Math.round(revenue * 100) / 100, grossProfit: Math.round(grossProfit * 100) / 100, net: Math.round(net * 100) / 100, cash: Math.round(cash * 100) / 100 });
  }
  return rows;
}

function validAssumptions(body: any): PlanAssumptions | null {
  const n = (v: any) => typeof v === 'number' && isFinite(v);
  const a: PlanAssumptions = {
    startingRevenue: Number(body?.startingRevenue), monthlyGrowthPct: Number(body?.monthlyGrowthPct ?? 0),
    grossMarginPct: Number(body?.grossMarginPct ?? 0), monthlyOpex: Number(body?.monthlyOpex ?? 0),
    startingCash: Number(body?.startingCash ?? 0), months: Number(body?.months ?? 12),
  };
  if (![a.startingRevenue, a.monthlyGrowthPct, a.grossMarginPct, a.monthlyOpex, a.startingCash, a.months].every(n)) return null;
  if (a.months < 1 || a.months > 60 || a.grossMarginPct < 0 || a.grossMarginPct > 100 || a.monthlyGrowthPct < -100) return null;
  return a;
}

app.post('/api/v1/finance/plans', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Plan name is required' });
    const a = validAssumptions(req.body);
    if (!a) return res.status(400).json({ error: 'Invalid assumptions — need numeric startingRevenue, monthlyGrowthPct, grossMarginPct (0-100), monthlyOpex, startingCash, months (1-60)' });
    const id = `plan_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createFinancialPlan(id, orgId, name, JSON.stringify(a), JSON.stringify(projectPlan(a)), p.kind === 'user' ? p.userId : null);
    res.status(201).json({ plan: consulDb.getFinancialPlan(id), projection: projectPlan(a) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/finance/plans', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const plans = consulDb.listFinancialPlans(orgId).map(p => ({
      ...p,
      assumptions: JSON.parse(p.assumptionsJson),
      projection: JSON.parse(p.projectionJson),
      assumptionsJson: undefined, projectionJson: undefined,
    }));
    res.json({ plans });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/finance/plans/:id', (req: Request, res: Response) => {
  try {
    const plan = consulDb.getFinancialPlan(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    if (!orgMemberOrService(req, res, plan.orgId)) return;
    consulDb.deleteFinancialPlan(plan.id);
    res.json({ deleted: plan.id });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Fundraising pipeline ---
const DEAL_STAGES = ['TARGET', 'OUTREACH', 'PARTNER_MEETING', 'DD', 'TERM_SHEET', 'CLOSED', 'PASSED'];

app.post('/api/v1/deals', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const investorName = String(req.body?.investorName || '').trim();
    if (!investorName) return res.status(400).json({ error: 'investorName is required' });
    const stage = String(req.body?.stage || 'TARGET');
    if (!DEAL_STAGES.includes(stage)) return res.status(400).json({ error: `stage must be one of: ${DEAL_STAGES.join(', ')}` });
    const checkSizeUsd = req.body?.checkSizeUsd != null ? Math.max(0, Math.floor(Number(req.body.checkSizeUsd))) : null;
    if (checkSizeUsd != null && !isFinite(checkSizeUsd)) return res.status(400).json({ error: 'checkSizeUsd must be a number' });
    const deal = consulDb.createDeal(crypto.randomUUID(), orgId, investorName, {
      stage,
      round: req.body?.round ? String(req.body.round) : null,
      checkSizeUsd,
      notes: req.body?.notes ? String(req.body.notes) : null,
    });
    res.status(201).json(deal);
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/deals', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ deals: consulDb.listDeals(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/deals/:id', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const existing = consulDb.listDeals(orgId).find((d: any) => d.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Deal not found' });
    const stage = req.body?.stage !== undefined ? String(req.body.stage) : undefined;
    if (stage !== undefined && !DEAL_STAGES.includes(stage)) return res.status(400).json({ error: `stage must be one of: ${DEAL_STAGES.join(', ')}` });
    const checkSizeUsd = req.body?.checkSizeUsd !== undefined
      ? (req.body.checkSizeUsd == null ? null : Math.max(0, Math.floor(Number(req.body.checkSizeUsd))))
      : undefined;
    consulDb.updateDeal(req.params.id, orgId, {
      investorName: req.body?.investorName !== undefined ? String(req.body.investorName).trim() : undefined,
      stage,
      round: req.body?.round !== undefined ? (req.body.round ? String(req.body.round) : null) : undefined,
      checkSizeUsd,
      notes: req.body?.notes !== undefined ? (req.body.notes ? String(req.body.notes) : null) : undefined,
    });
    res.json({ updated: req.params.id });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/deals/:id', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const existing = consulDb.listDeals(orgId).find((d: any) => d.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Deal not found' });
    consulDb.deleteDeal(req.params.id, orgId);
    res.json({ deleted: req.params.id });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Founder home / daily briefing ---
app.get('/api/v1/briefing', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;

    const goals = consulDb.listGoals(orgId);
    const activeGoals = goals.filter((g: any) => g.status === 'ACTIVE');
    const goalProgress = activeGoals.map((g: any) => {
      const ms = consulDb.listMilestones(g.id);
      const done = ms.filter((m: any) => m.status === 'DONE').length;
      return { id: g.id, title: g.title, horizon: g.horizon, progress: ms.length ? Math.round((done / ms.length) * 100) : 0, milestones: ms.length };
    });

    const RISK_W: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
    const topRisks = consulDb.listRisks(orgId)
      .filter((r: any) => r.status === 'OPEN' || r.status === 'MITIGATING')
      .map((r: any) => ({ id: r.id, title: r.title, likelihood: r.likelihood, impact: r.impact, score: (RISK_W[r.likelihood] || 1) * (RISK_W[r.impact] || 1), status: r.status }))
      .sort((a: any, b: any) => b.score - a.score).slice(0, 5);

    const now = Date.now();
    const upcomingMeetings = consulDb.listMeetings(orgId)
      .filter((m: any) => m.status === 'SCHEDULED' && new Date(m.scheduledAt).getTime() >= now - 86400000)
      .sort((a: any, b: any) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
      .slice(0, 5)
      .map((m: any) => ({ id: m.id, title: m.title, scheduledAt: m.scheduledAt, attendees: m.attendees }));

    const pendingApprovals = consulDb.getVaultActions().filter((a: any) => a.status === 'PENDING' || a.status === 'pending').length;
    const recentRuns = consulDb.listRuns(5).map((r: any) => ({ runId: r.run_id, kind: r.kind, status: r.status, createdAt: r.created_at }));
    const deals = consulDb.listDeals(orgId);
    const dealSummary = { total: deals.length, open: deals.filter((d: any) => !['CLOSED', 'PASSED'].includes(d.stage)).length, closed: deals.filter((d: any) => d.stage === 'CLOSED').length };
    const usage: Record<string, number> = {};
    for (const u of consulDb.getUsage(orgId)) usage[u.metric] = u.value;

    res.json({
      orgId,
      generatedAt: new Date().toISOString(),
      goals: { active: activeGoals.length, total: goals.length, progress: goalProgress },
      risks: { open: consulDb.listRisks(orgId).filter((r: any) => r.status === 'OPEN' || r.status === 'MITIGATING').length, top: topRisks },
      meetings: upcomingMeetings,
      pendingApprovals,
      recentRuns,
      deals: dealSummary,
      usage,
    });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Research workspace ---
const RESEARCH_KINDS = ['market', 'competitor', 'customer', 'technology', 'regulatory', 'other'];
const RESEARCH_CONFIDENCE = ['LOW', 'MEDIUM', 'HIGH'];
const RESEARCH_STATUSES = ['OPEN', 'VALIDATED', 'INVALIDATED'];

app.post('/api/v1/research', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const topic = String(req.body?.topic || '').trim();
    if (!topic) return res.status(400).json({ error: 'Research topic is required' });
    const kind = String(req.body?.kind || 'market').toLowerCase();
    if (!RESEARCH_KINDS.includes(kind)) return res.status(400).json({ error: `kind must be one of ${RESEARCH_KINDS.join(', ')}` });
    const confidence = String(req.body?.confidence || 'MEDIUM').toUpperCase();
    if (!RESEARCH_CONFIDENCE.includes(confidence)) return res.status(400).json({ error: 'Invalid confidence' });
    const id = `res_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createResearchItem(id, orgId, topic, {
      kind, query: req.body?.query ? String(req.body.query) : null,
      findings: req.body?.findings ? String(req.body.findings) : null,
      sourceUrl: req.body?.sourceUrl ? String(req.body.sourceUrl) : null,
      confidence, createdBy: p.kind === 'user' ? p.userId : null,
    });
    res.status(201).json({ item: consulDb.getResearchItem(id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/research', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const kind = req.query.kind ? String(req.query.kind) : null;
    const status = req.query.status ? String(req.query.status) : null;
    let items = consulDb.listResearchItems(orgId);
    if (kind) items = items.filter(i => i.kind === kind);
    if (status) items = items.filter(i => i.status === status);
    res.json({ items });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/research/:id', (req: Request, res: Response) => {
  try {
    const item = consulDb.getResearchItem(req.params.id);
    if (!item) return res.status(404).json({ error: 'Research item not found' });
    if (!orgMemberOrService(req, res, item.orgId)) return;
    const patch: any = {};
    for (const k of ['topic', 'kind', 'query', 'findings', 'sourceUrl', 'confidence', 'status'] as const) {
      if (req.body?.[k] !== undefined) patch[k] = req.body[k] === null ? null : String(req.body[k]);
    }
    if (patch.kind && !RESEARCH_KINDS.includes(patch.kind.toLowerCase())) return res.status(400).json({ error: 'Invalid kind' });
    if (patch.confidence && !RESEARCH_CONFIDENCE.includes(patch.confidence.toUpperCase())) return res.status(400).json({ error: 'Invalid confidence' });
    if (patch.status && !RESEARCH_STATUSES.includes(patch.status.toUpperCase())) return res.status(400).json({ error: `status must be one of ${RESEARCH_STATUSES.join(', ')}` });
    consulDb.updateResearchItem(item.id, patch);
    res.json({ item: consulDb.getResearchItem(item.id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Documents (company knowledge, versioned) ---
const DOC_KINDS = ['doc', 'note', 'spec', 'plan', 'policy'];

app.post('/api/v1/documents', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Document title is required' });
    const kind = String(req.body?.kind || 'doc').toLowerCase();
    if (!DOC_KINDS.includes(kind)) return res.status(400).json({ error: `kind must be one of ${DOC_KINDS.join(', ')}` });
    const id = `doc_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createDocument(id, orgId, title, kind, String(req.body?.body || ''), p.kind === 'user' ? p.userId : null);
    res.status(201).json({ document: consulDb.getDocument(id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/documents', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const docs = consulDb.listDocuments(orgId).map(d => ({ ...d, body: d.body.slice(0, 500) }));
    res.json({ documents: docs });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/documents/:id', (req: Request, res: Response) => {
  try {
    const doc = consulDb.getDocument(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (!orgMemberOrService(req, res, doc.orgId)) return;
    res.json({ document: doc, versions: consulDb.listDocumentVersions(doc.id).map(v => ({ version: v.version, editedBy: v.editedBy, createdAt: v.createdAt })) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/documents/:id/versions/:version', (req: Request, res: Response) => {
  try {
    const doc = consulDb.getDocument(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (!orgMemberOrService(req, res, doc.orgId)) return;
    const body = consulDb.getDocumentVersion(doc.id, Number(req.params.version));
    if (body === null) return res.status(404).json({ error: 'Version not found' });
    res.json({ documentId: doc.id, version: Number(req.params.version), body });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/documents/:id', (req: Request, res: Response) => {
  try {
    const doc = consulDb.getDocument(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    const p = orgMemberOrService(req, res, doc.orgId);
    if (!p) return;
    const kind = req.body?.kind !== undefined ? String(req.body.kind).toLowerCase() : undefined;
    if (kind && !DOC_KINDS.includes(kind)) return res.status(400).json({ error: `kind must be one of ${DOC_KINDS.join(', ')}` });
    consulDb.updateDocument(doc.id, {
      title: req.body?.title !== undefined ? String(req.body.title) : undefined,
      kind,
      body: req.body?.body !== undefined ? String(req.body.body) : undefined,
    }, p.kind === 'user' ? p.userId : null);
    res.json({ document: consulDb.getDocument(doc.id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/documents/:id', (req: Request, res: Response) => {
  try {
    const doc = consulDb.getDocument(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (!orgMemberOrService(req, res, doc.orgId)) return;
    consulDb.deleteDocument(doc.id);
    res.json({ deleted: doc.id });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Meetings ---
const MEETING_STATUSES = ['SCHEDULED', 'HELD', 'CANCELLED'];

app.post('/api/v1/meetings', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Meeting title is required' });
    const id = `mtg_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createMeeting(id, orgId, title, {
      scheduledAt: req.body?.scheduledAt ? String(req.body.scheduledAt) : null,
      attendees: req.body?.attendees ? String(req.body.attendees) : null,
      agenda: req.body?.agenda ? String(req.body.agenda) : null,
      createdBy: p.kind === 'user' ? p.userId : null,
    });
    res.status(201).json({ meeting: consulDb.getMeeting(id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/meetings', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    res.json({ meetings: consulDb.listMeetings(orgId) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/meetings/:id', (req: Request, res: Response) => {
  try {
    const mtg = consulDb.getMeeting(req.params.id);
    if (!mtg) return res.status(404).json({ error: 'Meeting not found' });
    if (!orgMemberOrService(req, res, mtg.orgId)) return;
    const patch: any = {};
    for (const k of ['title', 'scheduledAt', 'attendees', 'agenda', 'notes', 'status'] as const) {
      if (req.body?.[k] !== undefined) patch[k] = req.body[k] === null ? null : String(req.body[k]);
    }
    if (patch.status && !MEETING_STATUSES.includes(patch.status)) return res.status(400).json({ error: `status must be one of ${MEETING_STATUSES.join(', ')}` });
    consulDb.updateMeeting(mtg.id, patch);
    res.json({ meeting: consulDb.getMeeting(mtg.id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// --- Goals & milestones ---
const GOAL_STATUSES = ['ACTIVE', 'ACHIEVED', 'ABANDONED'];
const MILESTONE_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE', 'BLOCKED'];

function orgMemberOrService(req: Request, res: Response, orgId: string): Principal | null {
  const p = orgPrincipal(req, res);
  if (!p) { res.status(401).json({ error: 'Authentication required' }); return null; }
  if (p.kind !== 'service' && !orgRoleOf(p, orgId)) {
    res.status(403).json({ error: 'Not a member of this org' });
    return null;
  }
  return p;
}

app.post('/api/v1/goals', (req: Request, res: Response) => {
  try {
    const orgId = String(req.body?.orgId || 'local');
    const p = orgMemberOrService(req, res, orgId);
    if (!p) return;
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Goal title is required' });
    const id = `goal_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createGoal(id, orgId, title,
      req.body?.description ? String(req.body.description) : null,
      req.body?.horizon ? String(req.body.horizon) : null,
      p.kind === 'user' ? p.userId : null);
    res.status(201).json({ goal: consulDb.getGoal(id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/goals', (req: Request, res: Response) => {
  try {
    const orgId = String(req.query.orgId || 'local');
    if (!orgMemberOrService(req, res, orgId)) return;
    const goals = consulDb.listGoals(orgId).map(g => ({
      ...g,
      milestones: consulDb.listMilestones(g.id),
      progress: (() => {
        const ms = consulDb.listMilestones(g.id);
        return ms.length ? Math.round(ms.filter(m => m.status === 'DONE').length / ms.length * 100) : 0;
      })(),
    }));
    res.json({ goals });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.get('/api/v1/goals/:id', (req: Request, res: Response) => {
  try {
    const goal = consulDb.getGoal(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    if (!orgMemberOrService(req, res, goal.orgId)) return;
    const milestones = consulDb.listMilestones(goal.id);
    res.json({ goal, milestones });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/goals/:id', (req: Request, res: Response) => {
  try {
    const goal = consulDb.getGoal(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    if (!orgMemberOrService(req, res, goal.orgId)) return;
    const status = req.body?.status ? String(req.body.status).toUpperCase() : undefined;
    if (status && !GOAL_STATUSES.includes(status)) return res.status(400).json({ error: `status must be one of ${GOAL_STATUSES.join(', ')}` });
    consulDb.updateGoal(goal.id, {
      title: req.body?.title !== undefined ? String(req.body.title) : undefined,
      description: req.body?.description !== undefined ? (req.body.description === null ? null : String(req.body.description)) : undefined,
      horizon: req.body?.horizon !== undefined ? (req.body.horizon === null ? null : String(req.body.horizon)) : undefined,
      status,
    });
    res.json({ goal: consulDb.getGoal(goal.id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/goals/:id/milestones', (req: Request, res: Response) => {
  try {
    const goal = consulDb.getGoal(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    if (!orgMemberOrService(req, res, goal.orgId)) return;
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Milestone title is required' });
    const id = `ms_${crypto.randomBytes(8).toString('hex')}`;
    consulDb.createMilestone(id, goal.id, title, req.body?.dueDate ? String(req.body.dueDate) : null);
    res.status(201).json({ milestone: consulDb.getMilestone(id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/v1/milestones/:id', (req: Request, res: Response) => {
  try {
    const ms = consulDb.getMilestone(req.params.id);
    if (!ms) return res.status(404).json({ error: 'Milestone not found' });
    const goal = consulDb.getGoal(ms.goalId);
    if (!goal || !orgMemberOrService(req, res, goal.orgId)) return;
    const status = req.body?.status ? String(req.body.status).toUpperCase() : undefined;
    if (status && !MILESTONE_STATUSES.includes(status)) return res.status(400).json({ error: `status must be one of ${MILESTONE_STATUSES.join(', ')}` });
    consulDb.updateMilestone(ms.id, {
      title: req.body?.title !== undefined ? String(req.body.title) : undefined,
      status,
      dueDate: req.body?.dueDate !== undefined ? (req.body.dueDate === null ? null : String(req.body.dueDate)) : undefined,
    });
    res.json({ milestone: consulDb.getMilestone(ms.id) });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/v1/milestones/:id', (req: Request, res: Response) => {
  try {
    const ms = consulDb.getMilestone(req.params.id);
    if (!ms) return res.status(404).json({ error: 'Milestone not found' });
    const goal = consulDb.getGoal(ms.goalId);
    if (!goal || !orgMemberOrService(req, res, goal.orgId)) return;
    consulDb.deleteMilestone(ms.id);
    res.json({ deleted: ms.id });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

registerDefaultExecutors(localBackend);
const resumedRunCount = localBackend.resumeOrphans();
if (resumedRunCount > 0) {
  console.log(`[Runtime] Resumed ${resumedRunCount} run(s) left non-terminal by a previous process.`);
}

app.listen(Number(port), bindAddr, () => {
  console.log(`[FounderOS] Orchestrator API running on http://${bindAddr}:${port}`);
  console.log(`[FounderOS] Health check available at http://${bindAddr}:${port}/health`);
  console.log(`[FounderOS] WhatsApp Webhook available at http://${bindAddr}:${port}/api/v1/webhooks/whatsapp`);
  console.log(`[FounderOS] AI Provider mode: ${process.env.AI_PROVIDER || 'simulation'}`);
});
