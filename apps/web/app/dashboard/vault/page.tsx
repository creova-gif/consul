'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface PendingAction {
  actionId: string;
  actionType: string;
  startupName: string;
  beneficiaryDetails: string;
  amountUSD?: number;
  securityTier: string;
  agentEvaluationSummary: string;
  verifiableEvidenceProof: string;
  signatures: {
    signerRole: string;
    signerName: string;
    signatureHash: string;
    signatureScheme?: string;
    signedAt: string;
  }[];
  requiredSignaturesCount: number;
  status: 'PENDING_APPROVAL' | 'PARTIALLY_SIGNED' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  createdAt?: string;
  authorizedAt?: string;
  executionState?: 'AWAITING_EXECUTION' | 'EXECUTING' | 'CONFIRMED';
  executionTransactionHash?: string;
  settlementAdapter?: string;
  settlementError?: string;
  settlementRef?: string;
  settlementIssuedProof?: string;
  settlementAttestation?: {
    proof: string;
    attestedBy: string;
    confirmedAt: string;
  };
}

// Kit board 08: states are bracketed mono tags; red only means REJECTED.
const vaultStatusTag = (status: PendingAction['status']) => {
  switch (status) {
    case 'REJECTED':
      return { cls: 'cds-tag--rejected', label: status };
    case 'EXPIRED':
      return { cls: 'cds-tag--neutral', label: status };
    case 'APPROVED':
      return { cls: 'cds-tag--attested', label: 'APPROVED' };
    case 'PARTIALLY_SIGNED':
      return { cls: 'cds-tag--pending', label: 'PARTIAL' };
    default:
      return { cls: 'cds-tag--pending', label: 'PENDING' };
  }
};

export default function VaultPage() {
  const [actions, setActions] = useState<PendingAction[]>([]);
  const [audit, setAudit] = useState<PendingAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [signError, setSignError] = useState<string | null>(null);
  const [ledgerBusy, setLedgerBusy] = useState<string | null>(null);
  const [ledgerError, setLedgerError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [signConfirmId, setSignConfirmId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [attestForm, setAttestForm] = useState({ externalRef: '', proof: '', attestedBy: '' });
  const [adapters, setAdapters] = useState<{ name: string; programmable: boolean }[]>([]);
  const [hardwareKeys, setHardwareKeys] = useState<{ credentialId: string; signerRole: string; signerName: string }[]>([]);
  const [principal, setPrincipal] = useState<{ kind: string; name?: string; role?: string } | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

  const loadPending = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/vault/pending');
      const data = await res.json();
      if (!res.ok || data.error) {
        setFetchError(data.error || `Vault pending fetch failed (${res.status})`);
        return;
      }
      setActions(data.pendingActions || []);
      const auditRes = await apiFetch('/api/v1/orchestrator/vault/audit');
      const auditData = await auditRes.json();
      if (auditRes.ok) setAudit(auditData.auditLedger || []);
      const adapterRes = await apiFetch('/api/v1/orchestrator/vault/adapters');
      const adapterData = await adapterRes.json();
      if (adapterRes.ok) setAdapters(adapterData.adapters || []);
      const credRes = await apiFetch('/api/v1/orchestrator/vault/webauthn/credentials');
      const credData = await credRes.json();
      if (credRes.ok) setHardwareKeys(credData.credentials || []);
      const meRes = await apiFetch('/api/v1/auth/me');
      const meData = await meRes.json();
      if (meRes.ok) setPrincipal(meData.principal || null);
    } catch {
      setFetchError(`Vault unavailable — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  // The signer is whoever is logged in — the API derives the signer name
  // from the session principal, so there is no client-side identity picker.
  const signerName = principal?.kind === 'user' ? principal.name ?? null : null;
  const canSign = principal?.kind === 'user' || principal?.kind === 'service';
  const derivedSignerRole: 'MANAGING_DIRECTOR' | 'INVESTMENT_DIRECTOR' =
    principal?.kind === 'service' || (principal?.kind === 'user' && principal.role === 'ADMIN')
      ? 'MANAGING_DIRECTOR'
      : 'INVESTMENT_DIRECTOR';
  const signerCred = signerName ? hardwareKeys.find(c => c.signerName === signerName) : undefined;
  const signerHasHardwareKey = !!signerCred;

  // WebAuthn ceremony: when the signer has a hardware credential, the sign
  // flow becomes challenge → browser assertion → vault verification.
  const handleSign = async (actionId: string) => {
    setSigningId(actionId);
    setSignError(null);
    try {
      let signerRole: string | undefined;
      let webauthn: { challenge: string; response: unknown } | undefined;
      if (signerCred) {
        signerRole = signerCred.signerRole;
        const optRes = await apiFetch('/api/v1/orchestrator/vault/webauthn/sign/options', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ actionId, signerRole: signerCred.signerRole, signerName }),
        });
        const optData = await optRes.json();
        if (!optRes.ok || optData.error) {
          setSignError(optData.error || `Ceremony options failed (${optRes.status})`);
          return;
        }
        const assertion = await startAuthentication({ optionsJSON: optData.options });
        webauthn = { challenge: optData.options.challenge, response: assertion };
      }
      const res = await apiFetch('/api/v1/orchestrator/vault/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId, signer: { signerRole, webauthn } }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setSignError(data.error || `Signing failed (${res.status})`);
        return;
      }
      if (!data.success) {
        setSignError(data.message || 'Signature rejected by the vault.');
        return;
      }
      await loadPending();
    } catch (err) {
      const msg = err instanceof Error && err.name === 'NotAllowedError'
        ? 'Hardware ceremony cancelled or timed out — no signature was recorded.'
        : `Signing failed — Consul API at ${apiUrl} did not respond.`;
      setSignError(msg);
    } finally {
      setSigningId(null);
    }
  };

  const handleRegisterKey = async () => {
    setSignError(null);
    if (!signerName) {
      setSignError('Sign in first — hardware keys bind to your account identity.');
      return;
    }
    try {
      const optRes = await apiFetch('/api/v1/orchestrator/vault/webauthn/register/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signerRole: derivedSignerRole, signerName }),
      });
      const optData = await optRes.json();
      if (!optRes.ok || optData.error) {
        setSignError(optData.error || `Registration options failed (${optRes.status})`);
        return;
      }
      const attestation = await startRegistration({ optionsJSON: optData.options });
      const verifyRes = await apiFetch('/api/v1/orchestrator/vault/webauthn/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenge: optData.options.challenge, response: attestation }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || verifyData.error) {
        setSignError(verifyData.error || `Key registration failed (${verifyRes.status})`);
        return;
      }
      await loadPending();
    } catch (err) {
      const msg = err instanceof Error && err.name === 'NotAllowedError'
        ? 'Key registration ceremony cancelled — nothing was registered.'
        : `Registration failed — Consul API at ${apiUrl} did not respond.`;
      setSignError(msg);
    }
  };

  const handleExecute = async (actionId: string, adapter = 'manual') => {
    setLedgerBusy(actionId);
    setLedgerError(null);
    try {
      const res = await apiFetch(`/api/v1/orchestrator/vault/${actionId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adapter }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setLedgerError(data.error || `Execute failed (${res.status})`);
        return;
      }
      await loadPending();
    } catch {
      setLedgerError(`Execute failed — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setLedgerBusy(null);
    }
  };

  const handleConfirm = async (actionId: string) => {
    setLedgerBusy(actionId);
    setLedgerError(null);
    try {
      const res = await apiFetch(`/api/v1/orchestrator/vault/${actionId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(attestForm),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setLedgerError(data.error || `Confirm failed (${res.status})`);
        return;
      }
      setConfirmingId(null);
      setAttestForm({ externalRef: '', proof: '', attestedBy: '' });
      await loadPending();
    } catch {
      setLedgerError(`Confirm failed — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setLedgerBusy(null);
    }
  };

  const handleReject = async (actionId: string) => {
    setLedgerBusy(actionId);
    setLedgerError(null);
    try {
      const res = await apiFetch(`/api/v1/orchestrator/vault/${actionId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectReason.trim() || 'Rejected by reviewer' }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setLedgerError(data.error || `Reject failed (${res.status})`);
        return;
      }
      await loadPending();
      setRejectingId(null);
      setRejectReason('');
    } catch {
      setLedgerError(`Reject failed — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setLedgerBusy(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <ConsulIcon name="key-round" className="w-6 h-6 text-consul-secondary" /> Cryptographic Approval Vault
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Human-in-the-Loop (HITL) multi-signature consensus for high-consequence payouts, grants, and cap table changes.
          </p>
        </div>

        <div className="flex items-center gap-2">
 <span className="cds-tag cds-tag--attested flex items-center gap-1.5">
            <ConsulIcon name="lock" className="w-3.5 h-3.5" /> Dual-Signature Policy Active
          </span>
        </div>
      </div>

      {/* Signing Identity — derived from the session principal, never picked */}
      <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <ConsulIcon name="user-check" className="w-4 h-4 text-consul-secondary" />
          <span className="text-consul-secondary font-semibold">Active Signer Identity:</span>
          {principal?.kind === 'user' || principal?.kind === 'service' ? (
            <span className="font-mono text-consul-ink bg-consul-void px-2.5 py-1 rounded-lg border border-consul-hairline">
              {principal.kind === 'user' ? `${principal.name} (${derivedSignerRole})` : `service credential (${derivedSignerRole})`}
            </span>
          ) : (
            <span className="font-mono text-consul-muted bg-consul-void px-2.5 py-1 rounded-lg border border-consul-hairline">
              Not signed in — signing requires an account or the service key
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {signerHasHardwareKey ? (
            <span className="flex items-center gap-1.5 text-consul-attested-text font-semibold" title="Hardware credential registered — signatures require a WebAuthn ceremony">
              <ConsulIcon name="fingerprint" className="w-3.5 h-3.5" /> Hardware Key
            </span>
          ) : (
            <button
              onClick={handleRegisterKey}
              disabled={!signerName}
              className="flex items-center gap-1.5 bg-consul-void border border-consul-hairline rounded-lg px-2.5 py-1.5 text-consul-secondary hover:text-consul-ink hover:border-consul-muted transition-colors disabled:opacity-40"
              title="Bind a passkey / hardware credential to your account identity"
            >
              <ConsulIcon name="fingerprint" className="w-3.5 h-3.5" /> Register Key
            </button>
          )}
        </div>
      </div>

      {/* Pending Actions Queue */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-consul-ink font-mono uppercase tracking-wider flex items-center gap-2">
          <ConsulIcon name="clock" className="w-4 h-4 text-consul-secondary" /> Pending Consequential Action Requests
        </h2>

        {fetchError && (
 <div className="text-[12px] border border-consul-rejected/50 text-consul-rejected-text rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <span>{fetchError}</span>
            <Button variant="ghost" size="sm" onClick={loadPending}>Retry</Button>
          </div>
        )}
        {signError && (
 <div className="text-[12px] border border-consul-rejected/50 text-consul-rejected-text rounded-xl px-4 py-3">
            {signError}
          </div>
        )}

        {loading && (
          <div className="text-xs text-consul-muted">Loading persisted vault queue…</div>
        )}

        {!loading && !fetchError && actions.length === 0 && (
          <div className="p-6 rounded-2xl bg-consul-panel/40 border border-consul-hairline text-sm text-consul-secondary">
            No pending consequential actions. The queue is durable — approved and rejected actions live in the audit ledger.
          </div>
        )}

        <div className="space-y-4">
          {actions.map(action => (
            <div
              key={action.actionId}
              className={`p-6 rounded-2xl border transition ${
                action.status === 'APPROVED'
                  ? 'border-consul-settled/40 bg-consul-settled/10'
                  : 'border-consul-hairline bg-consul-panel/70'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-consul-hairline">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[12px] font-mono px-2 py-0.5 rounded bg-consul-void text-consul-secondary border border-consul-hairline">
                      {action.actionId}
                    </span>
                    <span className={`cds-tag ${vaultStatusTag(action.status).cls}`}>
                      {vaultStatusTag(action.status).label}
                    </span>
 <span className="cds-tag cds-tag--neutral">
                      {action.securityTier}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-consul-ink">{action.startupName}</h3>
                  <div className="text-xs text-consul-secondary mt-0.5">
                    Beneficiary: <span className="font-mono text-consul-secondary">{action.beneficiaryDetails}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-consul-secondary">Authorized Capital</div>
                  <div className="text-xl font-black font-mono text-consul-ink">${(action.amountUSD ?? 0).toLocaleString()}</div>
                  <span
                    className={`inline-block mt-1 ${
                      action.status === 'APPROVED'
 ? 'cds-tag cds-tag--attested'
 : 'cds-tag cds-tag--neutral'
                    }`}
                  >
                    {action.signatures.length} OF {action.requiredSignaturesCount} SIGNED
                  </span>
                </div>
              </div>

              {/* Evaluation & Evidence Proof */}
              <div className="py-4 space-y-2 text-xs">
                <div>
                  <span className="text-consul-secondary font-semibold">Agent Evaluation: </span>
                  <span className="text-consul-secondary">{action.agentEvaluationSummary}</span>
                </div>
                <div>
                  <span className="text-consul-secondary font-semibold">Audited Evidence: </span>
                  <span className="text-consul-settled-text font-mono">{action.verifiableEvidenceProof}</span>
                </div>
              </div>

              {/* Signatures List */}
              <div className="bg-consul-void p-3.5 rounded-xl border border-consul-hairline space-y-2 mb-4">
                <div className="text-[12px] font-bold font-mono uppercase text-consul-secondary tracking-wider">
                  Cryptographic Signature Ledger
                </div>

                {action.signatures.length === 0 && (
                  <div className="text-xs text-consul-muted">No signatures recorded yet. Awaiting review.</div>
                )}

                {action.signatures.map((sig, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      {sig.signatureScheme === 'WEBAUTHN' ? (
                        <ConsulIcon name="fingerprint" className="w-3.5 h-3.5 text-consul-attested-text" />
                      ) : (
                        <ConsulIcon name="check-circle" className="w-3.5 h-3.5 text-consul-settled-text" />
                      )}
                      <span className="text-consul-secondary font-bold">{sig.signerName} ({sig.signerRole})</span>
                      {sig.signatureScheme && (
                        <span className={`text-[12px] px-1.5 py-0.5 rounded border ${
                          sig.signatureScheme === 'WEBAUTHN'
                            ? 'text-consul-attested-text border-consul-attested/40'
                            : 'text-consul-muted border-consul-hairline'
                        }`}>
                          [{sig.signatureScheme}]
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] text-consul-muted">{sig.signatureHash.slice(0, 16)}...</span>
                  </div>
                ))}
              </div>

              {/* Sign confirmation — restates what the signature releases */}
              {signConfirmId === action.actionId && !action.signatures.some(s => s.signerName === signerName) && (
                <div className="mb-4 rounded-xl border border-consul-attested/50 bg-consul-attested/5 p-4 space-y-3">
                  <div className="text-[12px] font-bold font-mono uppercase tracking-wider text-consul-attested-text">
                    Confirm Signature — This Counts Toward Capital Release
                  </div>
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <dt className="text-consul-secondary">Startup</dt>
                      <dd className="font-mono text-consul-ink">{action.startupName}</dd>
                    </div>
                    <div>
                      <dt className="text-consul-secondary">Beneficiary</dt>
                      <dd className="font-mono text-consul-ink truncate" title={action.beneficiaryDetails}>{action.beneficiaryDetails}</dd>
                    </div>
                    <div>
                      <dt className="text-consul-secondary">Amount</dt>
                      <dd className="font-mono text-consul-ink">${(action.amountUSD ?? 0).toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt className="text-consul-secondary">Signatures</dt>
                      <dd className="font-mono text-consul-ink">{action.signatures.length + 1} OF {action.requiredSignaturesCount} AFTER THIS</dd>
                    </div>
                    <div className="col-span-2 sm:col-span-4">
                      <dt className="text-consul-secondary">Signing as</dt>
                      <dd className="font-mono text-consul-ink">{signerName} · {signerCred?.signerRole || derivedSignerRole}{signerHasHardwareKey ? ' · hardware key' : ''}</dd>
                    </div>
                  </dl>
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => { setSignConfirmId(null); handleSign(action.actionId); }}
                      disabled={signingId === action.actionId}
                    >
                      {signingId === action.actionId ? 'Signing…' : 'Confirm & Sign'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setSignConfirmId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                {action.executionTransactionHash ? (
                  <div className="text-xs text-consul-settled-text font-mono flex items-center gap-1.5">
                    <ConsulIcon name="hash" className="w-3.5 h-3.5" /> Settled Tx: {action.executionTransactionHash.slice(0, 24)}...
                  </div>
                ) : action.status === 'APPROVED' ? (
                  <div className="text-xs text-consul-pending-text flex items-center gap-1.5">
                    <ConsulIcon name="clock" className="w-3.5 h-3.5" /> Authorized — awaiting external execution adapter.
                  </div>
                ) : (
                  <div className="text-xs text-consul-muted">
                    Dual signature required before capital release is authorized.
                  </div>
                )}

                {action.status !== 'APPROVED' && (
                  <div className="flex items-center gap-2">
                    {(action.status === 'PENDING_APPROVAL' || action.status === 'PARTIALLY_SIGNED') && (
                      rejectingId === action.actionId ? (
                        <span className="flex items-center gap-1.5">
                          <input
                            value={rejectReason}
                            onChange={e => setRejectReason(e.target.value)}
                            placeholder="Reason (recorded permanently)"
                            aria-label="Rejection reason"
                            className="bg-consul-void border border-consul-rejected/40 rounded-lg px-2.5 py-1.5 text-xs text-consul-ink w-56 focus:outline-none focus:border-consul-rejected"
                          />
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => handleReject(action.actionId)}
                            disabled={ledgerBusy === action.actionId}
                          >
                            {ledgerBusy === action.actionId ? 'Rejecting…' : 'Confirm Reject'}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => { setRejectingId(null); setRejectReason(''); }}>
                            Cancel
                          </Button>
                        </span>
                      ) : (
                        <Button
                          variant="danger"
                          size="md"
                          onClick={() => { setRejectingId(action.actionId); setRejectReason(''); }}
                          disabled={ledgerBusy === action.actionId || !canSign}
                          title="Reject this action request — recorded permanently in the audit ledger"
                        >
                          Reject
                        </Button>
                      )
                    )}
                    {signerName && action.signatures.some(s => s.signerName === signerName) ? (
                      <span className="cds-tag cds-tag--settled">SIGNED</span>
                    ) : (
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() => setSignConfirmId(action.actionId)}
                        disabled={signingId === action.actionId || !canSign}
                      >
                        {signerHasHardwareKey ? <ConsulIcon name="fingerprint" className="w-3.5 h-3.5" /> : <ConsulIcon name="key-round" className="w-3.5 h-3.5" />}
                        {signingId === action.actionId ? 'Signing…' : signerHasHardwareKey ? 'Sign with Hardware Key' : 'Sign'}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Settlement Ledger — authorized actions live in the audit trail */}
      {audit.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-consul-ink font-mono uppercase tracking-wider flex items-center gap-2">
            <ConsulIcon name="shield-check" className="w-4 h-4 text-consul-secondary" /> Settlement Ledger
          </h2>
          {ledgerError && (
 <div className="text-[12px] border border-consul-rejected/50 text-consul-rejected-text rounded-xl px-4 py-3">
              {ledgerError}
            </div>
          )}
          <div className="bg-consul-panel/60 rounded-xl border border-consul-hairline divide-y divide-consul-hairline">
            {audit.map((entry) => (
              <div key={entry.actionId} className="px-4 py-3 text-xs space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-consul-ink font-semibold truncate">{entry.startupName}</div>
                    <div className="text-[12px] font-mono text-consul-muted truncate">
                      {entry.actionId} · {entry.actionType.replace(/_/g, ' ')}
                      {entry.settlementAdapter ? ` · adapter: ${entry.settlementAdapter}` : ''}
                      {(entry.authorizedAt || entry.createdAt) && ` · ${new Date((entry.authorizedAt ?? entry.createdAt)!).toISOString().slice(0, 16).replace('T', ' ')}Z`}
                    </div>
                    {entry.settlementError && (
                      <div className="text-[12px] font-mono text-consul-rejected-text truncate">
                        adapter failed: {entry.settlementError}
                      </div>
                    )}
                    {entry.executionState === 'EXECUTING' && entry.settlementRef && (
                      <div className="text-[12px] font-mono text-consul-pending-text mt-1">
                        issued: {entry.settlementRef} — awaiting receipt
                        {entry.settlementIssuedProof?.match(/https:\/\/\S+/) && (
                          <a
                            href={entry.settlementIssuedProof.match(/https:\/\/\S+/)![0]}
                            target="_blank"
                            rel="noreferrer"
                            className="ml-2 text-consul-secondary hover:underline"
                          >
                            payment link ↗
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-consul-secondary">${(entry.amountUSD ?? 0).toLocaleString()}</span>
                    <span
                      className={`${
                        entry.executionState === 'CONFIRMED'
 ? 'cds-tag cds-tag--settled'
                          : entry.executionState === 'EXECUTING'
 ? 'cds-tag cds-tag--pending'
                            : entry.status === 'APPROVED'
 ? 'cds-tag cds-tag--attested'
                              : entry.status === 'REJECTED' || entry.status === 'EXPIRED'
 ? 'cds-tag cds-tag--rejected'
 : 'cds-tag cds-tag--neutral'
                      }`}
                    >
                      {entry.executionState === 'CONFIRMED'
                        ? 'SETTLED'
                        : entry.executionState === 'EXECUTING'
                          ? 'RUNNING'
                          : entry.executionState === 'AWAITING_EXECUTION'
                            ? 'QUEUED'
                            : entry.status === 'APPROVED'
                              ? 'ATTESTED'
                              : entry.status === 'REJECTED' || entry.status === 'EXPIRED'
                                ? entry.status
                                : 'PENDING'}
                    </span>
                    {entry.executionState === 'AWAITING_EXECUTION' && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleExecute(entry.actionId)}
                          disabled={ledgerBusy === entry.actionId}
                        >
                          {ledgerBusy === entry.actionId ? 'Executing…' : 'Mark Executed'}
                        </Button>
                        {adapters
                          .filter(a => a.programmable)
                          .map(a => (
                            <Button
                              key={a.name}
                              variant={a.name === 'sandbox' ? 'ghost' : 'secondary'}
                              size="sm"
                              onClick={() => handleExecute(entry.actionId, a.name)}
                              disabled={ledgerBusy === entry.actionId}
                              className={a.name === 'sandbox' ? 'border border-dashed border-consul-pending/50 text-consul-pending-text' : ''}
                            >
                              Settle via {a.name}
                            </Button>
                          ))}
                      </>
                    )}
                    {entry.executionState === 'EXECUTING' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const opening = confirmingId !== entry.actionId;
                          setConfirmingId(opening ? entry.actionId : null);
                          if (opening) setAttestForm(f => ({ ...f, attestedBy: f.attestedBy || signerName || '' }));
                        }}
                      >
                        {confirmingId === entry.actionId ? 'Cancel' : 'Attest Settlement'}
                      </Button>
                    )}
                    <Link
                      href={`/certificate/${entry.actionId}`}
                      className="text-consul-secondary hover:text-consul-ink underline underline-offset-2"
                    >
                      Certificate
                    </Link>
                  </div>
                </div>
                {entry.executionState === 'EXECUTING' && confirmingId === entry.actionId && (
                  <div className="bg-consul-void rounded-xl border border-consul-hairline p-3.5 space-y-2.5">
                    <div className="text-[12px] font-bold font-mono uppercase text-consul-secondary tracking-wider">
                      Operator Settlement Attestation
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <label className="block">
                        <span className="block text-[12px] font-mono uppercase tracking-wider text-consul-secondary mb-1">External ref / tx hash</span>
                        <input
                          value={attestForm.externalRef}
                          onChange={e => setAttestForm(f => ({ ...f, externalRef: e.target.value }))}
                          className="w-full bg-consul-panel border border-consul-hairline rounded-lg px-2.5 py-1.5 text-xs text-consul-ink font-mono focus:outline-none focus:border-consul-settled"
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[12px] font-mono uppercase tracking-wider text-consul-secondary mb-1">Settlement proof</span>
                        <input
                          value={attestForm.proof}
                          onChange={e => setAttestForm(f => ({ ...f, proof: e.target.value }))}
                          placeholder="bank ref, receipt hash…"
                          className="w-full bg-consul-panel border border-consul-hairline rounded-lg px-2.5 py-1.5 text-xs text-consul-ink font-mono focus:outline-none focus:border-consul-settled"
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[12px] font-mono uppercase tracking-wider text-consul-secondary mb-1">Attested by</span>
                        <input
                          value={attestForm.attestedBy}
                          onChange={e => setAttestForm(f => ({ ...f, attestedBy: e.target.value }))}
                          className="w-full bg-consul-panel border border-consul-hairline rounded-lg px-2.5 py-1.5 text-xs text-consul-ink focus:outline-none focus:border-consul-settled"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-consul-muted">
                        CONFIRMED is recorded only on operator attestation — never assumed by the vault.
                      </span>
                      <Button variant="primary" size="md"
                        onClick={() => handleConfirm(entry.actionId)}
                        disabled={ledgerBusy === entry.actionId || !attestForm.externalRef.trim() || !attestForm.proof.trim() || !attestForm.attestedBy.trim()}
 
                      >
                        <ConsulIcon name="check-circle" className="w-3.5 h-3.5" /> {ledgerBusy === entry.actionId ? 'Confirming…' : 'Confirm Settlement'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
