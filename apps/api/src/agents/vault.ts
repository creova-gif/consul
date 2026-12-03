import crypto from 'node:crypto';
import { consulDb } from '../db/sqlite.js';
import { createStripeAdapter, manualSettlementAdapter, sandboxSettlementAdapter } from './settlement-adapters.js';
import { createScopedFetch } from '../runtime/egress.js';
import { VaultWebAuthnService, vaultWebAuthn } from './webauthn.js';
import type { Principal } from '../auth/auth.js';

export type ActionSecurityTier = 'LOW_AUTONOMOUS' | 'MEDIUM_SINGLE_SIG' | 'CRITICAL_DUAL_SIG';
export type ApprovalStatus = 'PENDING_APPROVAL' | 'PARTIALLY_SIGNED' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
export type ExecutionState = 'AWAITING_EXECUTION' | 'EXECUTING' | 'CONFIRMED';
export type SignatureScheme = 'HMAC' | 'ED25519' | 'WEBAUTHN';

/** An external rail that can settle an APPROVED action and return proof. */
export interface SettlementAdapter {
  name: string;
  /**
   * Outbound hosts this rail may call — enforced by the vault injecting
   * a scoped fetch into settle(). Empty/omitted = the rail may not call
   * out at all (operator-attested or offline rails).
   */
  allowedHosts?: string[];
  /**
   * Attempt real external settlement. Returns the external reference +
   * proof on success; throws on failure. Adapters without settle() are
   * operator-attested — the operator calls /confirm themselves ('manual').
   * ctx.fetch is egress-scoped to allowedHosts — use it, not global fetch.
   *
   * confirm === false: the rail issued something (e.g. a payment link)
   * but settlement is NOT final — the action stays EXECUTING with
   * settlementRef recorded, awaiting a signed external event (webhook)
   * or operator attestation. Issuance is never receipt.
   */
  settle?(request: ConsequentialActionRequest, ctx?: { fetch?: typeof fetch }): Promise<{ externalRef: string; proof: string; confirm?: boolean }>;
}

export { manualSettlementAdapter, sandboxSettlementAdapter } from './settlement-adapters.js';

export interface ConsequentialActionRequest {
  actionId: string;
  actionType: 'GRANT_DISBURSEMENT' | 'RBF_ADVANCE_APPROVAL' | 'CAP_TABLE_REALLOCATION' | 'REGULATORY_SUBMISSION' | 'GENERAL_ACTION';
  startupId: string;
  startupName: string;
  beneficiaryDetails: string;
  amountUSD?: number;
  securityTier: ActionSecurityTier;
  generatedByAgent: string;
  agentEvaluationSummary: string;
  verifiableEvidenceProof: string;
  createdAt: string;
  expiresAt: string;
  requiredSignaturesCount: number;
  signatures: {
    signerRole: 'MANAGING_DIRECTOR' | 'INVESTMENT_DIRECTOR' | 'LEGAL_COMPLIANCE_HEAD';
    signerName: string;
    signatureHash: string;
    /** Which signature scheme produced signatureHash — honest provenance. */
    signatureScheme?: SignatureScheme;
    /** Ed25519 public key (spki hex) that produced signatureHash, when applicable. */
    signerPublicKey?: string;
    signedAt: string;
  }[];
  status: ApprovalStatus;
  authorizedAt?: string;
  /** Lifecycle after APPROVED; external adapters advance this. Never auto-set. */
  executionState?: ExecutionState;
  /** Set only by a settlement adapter/operator attesting external settlement. */
  executionTransactionHash?: string;
  settlementAdapter?: string;
  /** Last adapter settle() failure — recorded, never hidden. */
  settlementError?: string;
  /** Rail-issued reference awaiting receipt (e.g. plink_…) — set when the
   * adapter reports confirm:false; matched by the settlement webhook. */
  settlementRef?: string;
  /** Issuance statement recorded while awaiting receipt. */
  settlementIssuedProof?: string;
  settlementAttestation?: {
    proof: string;
    attestedBy: string;
    confirmedAt: string;
  };
}

export class CryptographicApprovalVault {
  private secretKey: string;
  private pendingQueue: Map<string, ConsequentialActionRequest> = new Map();
  private auditLog: ConsequentialActionRequest[] = [];
  private adapters = new Map<string, SettlementAdapter>();

  constructor(
    secretKey = process.env.VAULT_HMAC_SECRET,
    private webauthn: Pick<VaultWebAuthnService, 'hasCredentials' | 'verifySignAssertion'> = vaultWebAuthn
  ) {
    if (secretKey) {
      this.secretKey = secretKey;
    } else {
      this.secretKey = crypto.randomBytes(32).toString('hex');
      console.warn(
        '[ApprovalVault] VAULT_HMAC_SECRET not set — generated an ephemeral key. ' +
        'Signatures remain verifiable for this process lifetime only; set VAULT_HMAC_SECRET for stable signatures.'
      );
    }
    this.registerSettlementAdapter(manualSettlementAdapter);
    this.registerSettlementAdapter(sandboxSettlementAdapter);
    // Real rails register only when their credentials are configured —
    // an unconfigured rail never appears as an available settlement path.
    const stripe = createStripeAdapter();
    if (stripe) this.registerSettlementAdapter(stripe);
    this.loadPersistedRequests();
    if (this.pendingQueue.size === 0 && this.auditLog.length === 0) {
      this.seedDefaultRequests();
    }
  }

  /** Register a real settlement rail (e.g. a bank/MS-Pesa client). Later registrations override by name. */
  registerSettlementAdapter(adapter: SettlementAdapter): void {
    this.adapters.set(adapter.name, adapter);
  }

  listSettlementAdapters(): { name: string; programmable: boolean }[] {
    return [...this.adapters.values()].map(a => ({ name: a.name, programmable: !!a.settle }));
  }

  createActionRequest(params: {
    actionType: ConsequentialActionRequest['actionType'];
    startupId: string;
    startupName: string;
    beneficiaryDetails: string;
    amountUSD?: number;
    generatedByAgent: string;
    agentEvaluationSummary: string;
    verifiableEvidenceProof: string;
  }): ConsequentialActionRequest {
    const isCritical = (params.amountUSD ?? 0) >= 500 || params.actionType === 'CAP_TABLE_REALLOCATION';
    const securityTier: ActionSecurityTier = isCritical ? 'CRITICAL_DUAL_SIG' : 'MEDIUM_SINGLE_SIG';
    const requiredSignatures = isCritical ? 2 : 1;

    const actionId = `act_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000); // 72 hours expiry

    const request: ConsequentialActionRequest = {
      actionId,
      actionType: params.actionType,
      startupId: params.startupId,
      startupName: params.startupName,
      beneficiaryDetails: params.beneficiaryDetails,
      amountUSD: params.amountUSD,
      securityTier,
      generatedByAgent: params.generatedByAgent,
      agentEvaluationSummary: params.agentEvaluationSummary,
      verifiableEvidenceProof: params.verifiableEvidenceProof,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      requiredSignaturesCount: requiredSignatures,
      signatures: [],
      status: 'PENDING_APPROVAL',
    };

    this.pendingQueue.set(actionId, request);
    this.persist(request);
    return request;
  }

  /** Canonical payload every signature scheme covers — exported for signer tooling. */
  signaturePayloadFor(request: ConsequentialActionRequest, signerRole: string, signerName: string): string {
    return `${request.actionId}:${request.amountUSD}:${signerRole}:${signerName}:${request.createdAt}`;
  }

  /**
   * Record a signature. The signer identity is NEVER taken from the request:
   * it is derived from the authenticated `principal` (session user or service
   * credential). Anonymous callers are rejected (statusCode 401); VIEWERs
   * cannot sign (403) — signing is a designated-signer office requiring a
   * mutating principal per the Consul role model.
   */
  async signActionRequest(
    actionId: string,
    signer: {
      signerRole: 'MANAGING_DIRECTOR' | 'INVESTMENT_DIRECTOR' | 'LEGAL_COMPLIANCE_HEAD';
      /** Base64 Ed25519 signature over signaturePayloadFor — required when a signer key is registered. */
      signature?: string;
      /** WebAuthn ceremony proof — required when a hardware credential is registered for this signer. */
      webauthn?: { challenge: string; response: { id: string; response: { signature: string } } & Record<string, unknown> };
    },
    principal: Principal
  ): Promise<{ success: boolean; request: ConsequentialActionRequest; message: string }> {
    if (!principal || principal.kind === 'anonymous') {
      const err = new Error('Vault signing requires an authenticated principal — sign in or present the service API key.') as Error & { statusCode?: number };
      err.statusCode = 401;
      throw err;
    }
    if (principal.kind === 'user' && principal.role === 'VIEWER') {
      const err = new Error('Forbidden — role VIEWER cannot sign vault actions.') as Error & { statusCode?: number };
      err.statusCode = 403;
      throw err;
    }
    // Identity is the session principal — a client-supplied name is never trusted.
    const signerName = principal.kind === 'user' ? principal.name : 'service-operator';

    const request = this.pendingQueue.get(actionId);
    if (!request) {
      throw new Error(`Action request ${actionId} not found in pending vault.`);
    }

    if (request.status === 'APPROVED' || request.status === 'REJECTED') {
      return { success: false, request, message: `Request is already ${request.status}` };
    }

    // Check expiration
    if (new Date() > new Date(request.expiresAt)) {
      request.status = 'EXPIRED';
      this.persist(request);
      return { success: false, request, message: 'Action request has expired (72-hour window elapsed).' };
    }

    // Prevent duplicate signature by same role
    if (request.signatures.some(s => s.signerRole === signer.signerRole)) {
      return { success: false, request, message: `Role ${signer.signerRole} has already signed this request.` };
    }

    // Asymmetric-first, strongest ceremony wins: a registered WebAuthn
    // credential requires a verified hardware assertion bound to this
    // action; a registered Ed25519 key requires a signature over the
    // canonical payload; with neither we fall back to the HMAC dev
    // scheme and record that honestly on the signature.
    const signaturePayload = this.signaturePayloadFor(request, signer.signerRole, signerName);
    const hasWebAuthn = this.webauthn.hasCredentials(signer.signerRole, signerName);
    const registeredKey = consulDb.getSignerKey(signer.signerRole, signerName);

    let signatureHash: string;
    let signatureScheme: SignatureScheme;
    let signerPublicKey: string | undefined;

    if (hasWebAuthn) {
      if (!signer.webauthn) {
        return {
          success: false,
          request,
          message: `Role ${signer.signerRole} (${signerName}) has a registered hardware credential — a WebAuthn sign ceremony is required.`,
        };
      }
      const assertion = await this.webauthn.verifySignAssertion(signer.webauthn.challenge, actionId, signer.webauthn.response);
      signatureHash = assertion.signatureHash;
      signatureScheme = 'WEBAUTHN';
      signerPublicKey = assertion.signerPublicKey;
    } else if (registeredKey) {
      if (!signer.signature) {
        return {
          success: false,
          request,
          message: `Role ${signer.signerRole} (${signerName}) has a registered Ed25519 key — a signature over the canonical payload is required.`,
        };
      }
      const pubKey = crypto.createPublicKey({ key: Buffer.from(registeredKey.public_key, 'hex'), format: 'der', type: 'spki' });
      const valid = crypto.verify(null, Buffer.from(signaturePayload), pubKey, Buffer.from(signer.signature, 'base64'));
      if (!valid) {
        return { success: false, request, message: 'Ed25519 signature verification failed for this payload.' };
      }
      signatureHash = Buffer.from(signer.signature, 'base64').toString('hex');
      signatureScheme = 'ED25519';
      signerPublicKey = registeredKey.public_key;
    } else {
      const hmac = crypto.createHmac('sha256', this.secretKey);
      hmac.update(signaturePayload);
      signatureHash = hmac.digest('hex');
      signatureScheme = 'HMAC';
    }

    request.signatures.push({
      signerRole: signer.signerRole,
      signerName,
      signatureHash,
      signatureScheme,
      signerPublicKey,
      signedAt: new Date().toISOString(),
    });

    if (request.signatures.length >= request.requiredSignaturesCount) {
      request.status = 'APPROVED';
      request.authorizedAt = new Date().toISOString();
      // Authorization != execution. The action now awaits an external
      // execution adapter; no transaction hash exists until one settles.
      request.executionState = 'AWAITING_EXECUTION';
      this.auditLog.unshift({ ...request });
    } else {
      request.status = 'PARTIALLY_SIGNED';
    }

    this.persist(request);
    consulDb.appendAuditEvent('vault.signature', {
      actionId,
      signerRole: signer.signerRole,
      signerName,
      signatureScheme,
      resultingStatus: request.status,
      signatureCount: request.signatures.length,
    });
    return {
      success: true,
      request,
      message: request.status === 'APPROVED' ? 'Multi-sig consensus reached! Action authorized — awaiting external execution.' : 'Signature recorded. Awaiting second sign-off.',
    };
  }

  /** Finds an action across the pending queue and the settled/approved audit log. */
  getAction(actionId: string): ConsequentialActionRequest | undefined {
    return this.pendingQueue.get(actionId) ?? this.auditLog.find(r => r.actionId === actionId);
  }

  /**
   * APPROVED → EXECUTING → (CONFIRMED when the adapter settles).
   *
   * 'manual' (default) hands the action to an operator who attests via
   * confirmSettlement. A programmable adapter runs settle() itself: on
   * success its returned externalRef + proof auto-confirm the action —
   * the adapter IS the attestor; on failure the error is recorded in
   * settlementError and the action stays EXECUTING for operator fallback.
   * An adapter failure is never silently retried or hidden.
   */
  async executeActionRequest(actionId: string, adapterName = 'manual'): Promise<ConsequentialActionRequest> {
    const request = this.getAction(actionId);
    if (!request) throw new Error(`Action request ${actionId} not found.`);
    if (request.status !== 'APPROVED' || request.executionState !== 'AWAITING_EXECUTION') {
      throw new Error(`Action ${actionId} is not awaiting execution (status=${request.status}, executionState=${request.executionState ?? 'none'}).`);
    }
    const adapter = this.adapters.get(adapterName);
    if (!adapter) {
      throw new Error(`Unknown settlement adapter '${adapterName}' — registered: ${[...this.adapters.keys()].join(', ')}`);
    }
    request.executionState = 'EXECUTING';
    request.settlementAdapter = adapterName;
    delete request.settlementError;
    this.recordAuditSnapshot(request);
    this.persist(request);
    consulDb.appendAuditEvent('vault.execution_started', { actionId, adapter: adapterName });

    if (!adapter.settle) return request; // operator-attested path

    try {
      const railFetch = createScopedFetch(adapter.allowedHosts ?? []);
      const result = await adapter.settle(request, { fetch: railFetch });
      if (result.confirm === false) {
        // Issued but not settled — EXECUTING awaiting a signed external
        // event (webhook) or operator attestation. Never auto-confirm.
        request.settlementRef = result.externalRef;
        request.settlementIssuedProof = result.proof;
        this.recordAuditSnapshot(request);
        this.persist(request);
        consulDb.appendAuditEvent('vault.settlement_issued', {
          actionId,
          adapter: adapter.name,
          externalRef: result.externalRef,
        });
        return request;
      }
      return this.confirmSettlement(actionId, { externalRef: result.externalRef, proof: result.proof, attestedBy: `adapter:${adapter.name}` });
    } catch (err) {
      request.settlementError = err instanceof Error ? err.message : String(err);
      this.recordAuditSnapshot(request);
      this.persist(request);
      consulDb.appendAuditEvent('vault.settlement_adapter_failed', {
        actionId,
        adapter: adapterName,
        error: request.settlementError,
      });
      return request;
    }
  }

  /**
   * EXECUTING → CONFIRMED. Requires an operator-provided external
   * settlement reference and attestation — the hash is attested,
   * never manufactured. Rejects confirmations without proof.
   */
  confirmSettlement(actionId: string, input: { externalRef: string; proof: string; attestedBy: string }): ConsequentialActionRequest {
    const request = this.getAction(actionId);
    if (!request) throw new Error(`Action request ${actionId} not found.`);
    if (request.executionState !== 'EXECUTING') {
      throw new Error(`Action ${actionId} is not EXECUTING (executionState=${request.executionState ?? 'none'}).`);
    }
    if (!input.externalRef?.trim() || !input.proof?.trim() || !input.attestedBy?.trim()) {
      throw new Error('Confirmation requires externalRef, proof, and attestedBy — settlement proof is attested, not manufactured.');
    }
    request.executionState = 'CONFIRMED';
    request.executionTransactionHash = input.externalRef;
    request.settlementAttestation = {
      proof: input.proof,
      attestedBy: input.attestedBy,
      confirmedAt: new Date().toISOString(),
    };
    this.recordAuditSnapshot(request);
    this.persist(request);
    consulDb.appendAuditEvent('vault.settlement_confirmed', {
      actionId,
      externalRef: input.externalRef,
      attestedBy: input.attestedBy,
      adapter: request.settlementAdapter,
    });
    return request;
  }

  /** Finds an EXECUTING action by its rail-issued reference — used by
   * settlement webhooks to match an external receipt to its action. */
  findBySettlementRef(ref: string): ConsequentialActionRequest | undefined {
    return [...this.pendingQueue.values(), ...this.auditLog].find(r => r.settlementRef === ref);
  }

  private recordAuditSnapshot(request: ConsequentialActionRequest) {
    const idx = this.auditLog.findIndex(r => r.actionId === request.actionId);
    const snapshot = { ...request };
    if (idx >= 0) this.auditLog[idx] = snapshot;
    else this.auditLog.unshift(snapshot);
  }

  rejectActionRequest(actionId: string, reason: string): ConsequentialActionRequest {
    const request = this.pendingQueue.get(actionId);
    if (!request) {
      throw new Error(`Action request ${actionId} not found.`);
    }
    request.status = 'REJECTED';
    request.agentEvaluationSummary += ` | REJECTED: ${reason}`;
    this.auditLog.unshift({ ...request });
    this.persist(request);
    return request;
  }

  getPendingRequests(): ConsequentialActionRequest[] {
    return Array.from(this.pendingQueue.values()).filter(r => r.status === 'PENDING_APPROVAL' || r.status === 'PARTIALLY_SIGNED');
  }

  getAuditLog(): ConsequentialActionRequest[] {
    return this.auditLog;
  }

  private persist(request: ConsequentialActionRequest) {
    try {
      consulDb.upsertVaultAction(request);
    } catch (err: any) {
      console.warn(`[ApprovalVault] Failed to persist action ${request.actionId}: ${err.message}`);
    }
  }

  private loadPersistedRequests() {
    try {
      for (const row of consulDb.getVaultActions()) {
        const request = JSON.parse(row.payload) as ConsequentialActionRequest;
        if (request.status === 'PENDING_APPROVAL' || request.status === 'PARTIALLY_SIGNED') {
          this.pendingQueue.set(request.actionId, request);
        } else {
          this.auditLog.unshift(request);
        }
      }
    } catch (err: any) {
      console.warn(`[ApprovalVault] Failed to load persisted actions: ${err.message}`);
    }
  }

  private seedDefaultRequests() {
    // Seed initial realistic pending vault requests. Signatures are never
    // fabricated here — they only ever come from real assertion paths.
    this.createActionRequest({
      actionType: 'GRANT_DISBURSEMENT',
      startupId: 's_seed_01',
      startupName: 'TalentGrid East Africa',
      beneficiaryDetails: 'M-Pesa Corporate B2C Rail (+254712345678)',
      amountUSD: 1500,
      generatedByAgent: 'MilestoneEscrowAgent (Agent 5)',
      agentEvaluationSummary: 'Audit verified 12 newly employed software engineers earning 35% above statutory minimum living wages.',
      verifiableEvidenceProof: 'Signed employment contracts with matching monthly payroll bank remittance receipts.',
    });

    this.createActionRequest({
      actionType: 'RBF_ADVANCE_APPROVAL',
      startupId: 's_seed_02',
      startupName: 'SolarCold Logistics',
      beneficiaryDetails: 'Delaware C-Corp Operating Escrow Account (JPMorgan Chase)',
      amountUSD: 25000,
      generatedByAgent: 'InvestorMatcherAgent (Agent 4)',
      agentEvaluationSummary: 'Qualified for Growth Tier B non-dilutive advance based on $12,500 MRR and 22% MoM expansion.',
      verifiableEvidenceProof: 'Stripe telemetry connected via OAuth2; audited 6-month bank reconciliation.',
    });
  }
}

export const cryptographicApprovalVault = new CryptographicApprovalVault();
