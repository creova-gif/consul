import crypto from 'node:crypto';
import { consulDb } from '../db/sqlite.js';

export type ActionSecurityTier = 'LOW_AUTONOMOUS' | 'MEDIUM_SINGLE_SIG' | 'CRITICAL_DUAL_SIG';
export type ApprovalStatus = 'PENDING_APPROVAL' | 'PARTIALLY_SIGNED' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
export type ExecutionState = 'AWAITING_EXECUTION' | 'EXECUTING' | 'CONFIRMED';

export interface ConsequentialActionRequest {
  actionId: string;
  actionType: 'GRANT_DISBURSEMENT' | 'RBF_ADVANCE_APPROVAL' | 'CAP_TABLE_REALLOCATION' | 'REGULATORY_SUBMISSION';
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
    signedAt: string;
  }[];
  status: ApprovalStatus;
  authorizedAt?: string;
  /** Lifecycle after APPROVED; external adapters advance this. Never auto-set. */
  executionState?: ExecutionState;
  /** Set only by a real execution adapter confirming on-chain/rail settlement. */
  executionTransactionHash?: string;
}

export class CryptographicApprovalVault {
  private secretKey: string;
  private pendingQueue: Map<string, ConsequentialActionRequest> = new Map();
  private auditLog: ConsequentialActionRequest[] = [];

  constructor(secretKey = process.env.VAULT_HMAC_SECRET) {
    if (secretKey) {
      this.secretKey = secretKey;
    } else {
      this.secretKey = crypto.randomBytes(32).toString('hex');
      console.warn(
        '[ApprovalVault] VAULT_HMAC_SECRET not set — generated an ephemeral key. ' +
        'Signatures remain verifiable for this process lifetime only; set VAULT_HMAC_SECRET for stable signatures.'
      );
    }
    this.loadPersistedRequests();
    if (this.pendingQueue.size === 0 && this.auditLog.length === 0) {
      this.seedDefaultRequests();
    }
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

  signActionRequest(
    actionId: string,
    signer: {
      signerRole: 'MANAGING_DIRECTOR' | 'INVESTMENT_DIRECTOR' | 'LEGAL_COMPLIANCE_HEAD';
      signerName: string;
      signerSecretOrPassword?: string;
    }
  ): { success: boolean; request: ConsequentialActionRequest; message: string } {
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

    // Compute cryptographic signature
    const signaturePayload = `${actionId}:${request.amountUSD}:${signer.signerRole}:${signer.signerName}:${request.createdAt}`;
    const hmac = crypto.createHmac('sha256', this.secretKey);
    hmac.update(signaturePayload);
    const signatureHash = hmac.digest('hex');

    request.signatures.push({
      signerRole: signer.signerRole,
      signerName: signer.signerName,
      signatureHash,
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
      signerName: signer.signerName,
      resultingStatus: request.status,
      signatureCount: request.signatures.length,
    });
    return {
      success: true,
      request,
      message: request.status === 'APPROVED' ? 'Multi-sig consensus reached! Action authorized — awaiting external execution.' : 'Signature recorded. Awaiting second sign-off.',
    };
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
    // Seed initial realistic pending vault requests
    const sample1 = this.createActionRequest({
      actionType: 'GRANT_DISBURSEMENT',
      startupId: 's_seed_01',
      startupName: 'TalentGrid East Africa',
      beneficiaryDetails: 'M-Pesa Corporate B2C Rail (+254712345678)',
      amountUSD: 1500,
      generatedByAgent: 'MilestoneEscrowAgent (Agent 5)',
      agentEvaluationSummary: 'Audit verified 12 newly employed software engineers earning 35% above statutory minimum living wages.',
      verifiableEvidenceProof: 'Signed employment contracts with matching monthly payroll bank remittance receipts.',
    });

    // Director 1 signs off initially
    this.signActionRequest(sample1.actionId, {
      signerRole: 'MANAGING_DIRECTOR',
      signerName: 'Kweku Mensah',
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
