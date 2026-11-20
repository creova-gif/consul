'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Unlock,
  AlertTriangle,
  FileCheck2,
  DollarSign,
  ArrowRight,
  Clock,
  Sparkles,
  UserCheck,
  Hash,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';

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
    signedAt: string;
  }[];
  requiredSignaturesCount: number;
  status: 'PENDING_APPROVAL' | 'PARTIALLY_SIGNED' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  authorizedAt?: string;
  executionState?: 'AWAITING_EXECUTION' | 'EXECUTING' | 'CONFIRMED';
  executionTransactionHash?: string;
}

export default function VaultPage() {
  const [actions, setActions] = useState<PendingAction[]>([]);
  const [audit, setAudit] = useState<PendingAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [signError, setSignError] = useState<string | null>(null);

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
    } catch {
      setFetchError(`Vault unavailable — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  const [selectedRole, setSelectedRole] = useState<'INVESTMENT_DIRECTOR' | 'MANAGING_DIRECTOR' | 'LEGAL_COMPLIANCE_HEAD'>(
    'INVESTMENT_DIRECTOR'
  );
  const [signerName, setSignerName] = useState('Dr. Sarah Kiprotich');

  const handleSign = async (actionId: string) => {
    setSigningId(actionId);
    setSignError(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/vault/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId, signer: { signerRole: selectedRole, signerName } }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setSignError(data.error || `Signing failed (${res.status})`);
        return;
      }
      if (!data.success) {
        setSignError(data.message || 'Signature rejected by the vault.');
      }
      setActions(prev =>
        prev.map(a => (a.actionId === actionId ? data.request : a))
      );
    } catch {
      setSignError(`Signing failed — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setSigningId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <KeyRound className="w-6 h-6 text-consul-pending" /> Cryptographic Approval Vault
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Human-in-the-Loop (HITL) multi-signature consensus for high-consequence payouts, grants, and cap table changes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-consul-pending/10 text-consul-pending border border-consul-pending/40 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Dual-Signature Policy Active
          </span>
        </div>
      </div>

      {/* Role Signing Identity Switcher */}
      <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-consul-pending" />
          <span className="text-consul-secondary font-semibold">Active Signer Identity:</span>
          <span className="font-mono text-consul-ink bg-consul-void px-2.5 py-1 rounded-lg border border-consul-hairline">
            {signerName} ({selectedRole})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedRole}
            onChange={e => {
              const role = e.target.value as any;
              setSelectedRole(role);
              if (role === 'INVESTMENT_DIRECTOR') setSignerName('Dr. Sarah Kiprotich');
              else if (role === 'MANAGING_DIRECTOR') setSignerName('Kweku Mensah');
              else setSignerName('Amara Diallo (Legal Counsel)');
            }}
            className="bg-consul-void border border-consul-hairline rounded-lg px-2.5 py-1.5 text-xs text-consul-ink focus:outline-none focus:border-consul-pending"
          >
            <option value="INVESTMENT_DIRECTOR">Investment Director (Sarah K.)</option>
            <option value="MANAGING_DIRECTOR">Managing Director (Kweku M.)</option>
            <option value="LEGAL_COMPLIANCE_HEAD">Legal & Compliance Head (Amara D.)</option>
          </select>
        </div>
      </div>

      {/* Pending Actions Queue */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-consul-ink uppercase tracking-wider flex items-center gap-2">
          <Clock className="w-4 h-4 text-consul-pending" /> Pending Consequential Action Requests
        </h2>

        {fetchError && (
          <div className="text-[12px] text-consul-rejected bg-consul-rejected/10 border border-consul-rejected/40 rounded-xl px-4 py-3">
            {fetchError}
          </div>
        )}
        {signError && (
          <div className="text-[12px] text-consul-rejected bg-consul-rejected/10 border border-consul-rejected/40 rounded-xl px-4 py-3">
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
              className={`p-6 rounded-2xl border transition shadow-xl ${
                action.status === 'APPROVED'
                  ? 'border-consul-settled/40 bg-consul-settled/10'
                  : 'border-consul-hairline bg-consul-panel/70'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-consul-hairline">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-consul-void text-consul-secondary border border-consul-hairline">
                      {action.actionId}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-consul-pending/10 text-consul-pending border border-consul-pending/40">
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
                  <div className="text-xl font-black text-consul-settled">${(action.amountUSD ?? 0).toLocaleString()}</div>
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      action.status === 'APPROVED'
                        ? 'bg-consul-settled/10 text-consul-settled border border-consul-settled/40'
                        : 'bg-consul-pending/10 text-consul-pending border border-consul-pending/40'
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
                  <span className="text-consul-settled font-mono">{action.verifiableEvidenceProof}</span>
                </div>
              </div>

              {/* Signatures List */}
              <div className="bg-consul-void p-3.5 rounded-xl border border-consul-hairline space-y-2 mb-4">
                <div className="text-[10px] font-bold uppercase text-consul-secondary tracking-wider">
                  Cryptographic Signature Ledger
                </div>

                {action.signatures.length === 0 && (
                  <div className="text-xs text-consul-muted italic">No signatures recorded yet. Awaiting review.</div>
                )}

                {action.signatures.map((sig, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-consul-settled" />
                      <span className="text-consul-secondary font-bold">{sig.signerName} ({sig.signerRole})</span>
                    </div>
                    <span className="text-[10px] text-consul-muted">{sig.signatureHash.slice(0, 16)}...</span>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                {action.executionTransactionHash ? (
                  <div className="text-xs text-consul-settled font-mono flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5" /> Settled Tx: {action.executionTransactionHash.slice(0, 24)}...
                  </div>
                ) : action.status === 'APPROVED' ? (
                  <div className="text-xs text-consul-pending flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Authorized — awaiting external execution adapter.
                  </div>
                ) : (
                  <div className="text-xs text-consul-muted">
                    Dual signature required before capital release is authorized.
                  </div>
                )}

                {action.status !== 'APPROVED' && (
                  <button
                    onClick={() => handleSign(action.actionId)}
                    disabled={signingId === action.actionId || action.signatures.some(s => s.signerRole === selectedRole)}
                    className="px-4 py-2 bg-consul-panel hover: hover: text-consul-ink font-bold text-xs rounded-xl shadow-lg transition flex items-center gap-2 disabled:opacity-40"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> {signingId === action.actionId ? 'Signing…' : `Sign with ${selectedRole} Key`}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Settlement Ledger — authorized actions live in the audit trail */}
      {audit.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-consul-ink uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-consul-settled" /> Settlement Ledger
          </h2>
          <div className="bg-consul-panel/60 rounded-xl border border-consul-hairline divide-y divide-consul-hairline">
            {audit.map((entry) => (
              <div key={entry.actionId} className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <div className="min-w-0">
                  <div className="text-consul-ink font-semibold truncate">{entry.startupName}</div>
                  <div className="text-[10px] font-mono text-consul-muted truncate">
                    {entry.actionId} · {entry.actionType.replace(/_/g, ' ')}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-consul-secondary">${(entry.amountUSD ?? 0).toLocaleString()}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                      entry.executionState === 'CONFIRMED'
                        ? 'bg-consul-settled/10 text-consul-settled border border-consul-settled/40'
                        : entry.status === 'APPROVED'
                          ? 'bg-consul-attested/10 text-consul-attested border border-consul-attested/40'
                          : 'bg-consul-rejected/10 text-consul-rejected border border-consul-rejected/40'
                    }`}
                  >
                    {entry.executionState === 'CONFIRMED' ? 'SETTLED' : entry.status}
                  </span>
                  <Link
                    href={`/certificate/${entry.actionId}`}
                    className="text-consul-attested hover:text-consul-attested underline underline-offset-2"
                  >
                    Certificate
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
