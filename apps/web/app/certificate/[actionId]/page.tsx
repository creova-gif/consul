'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '../../utils/api';
import Countersign from '../../components/brand/Countersign';

interface VaultSignature {
  signerRole: string;
  signerName: string;
  signatureHash: string;
  signatureScheme?: string;
  signerPublicKey?: string;
  signedAt: string;
}

interface VaultAction {
  actionId: string;
  actionType: string;
  startupName: string;
  beneficiaryDetails: string;
  amountUSD?: number;
  securityTier: string;
  generatedByAgent: string;
  agentEvaluationSummary: string;
  verifiableEvidenceProof: string;
  createdAt: string;
  requiredSignaturesCount: number;
  signatures: VaultSignature[];
  status: string;
  authorizedAt?: string;
  executionState?: string;
  executionTransactionHash?: string;
  settlementAdapter?: string;
  settlementAttestation?: {
    proof: string;
    attestedBy: string;
    confirmedAt: string;
  };
}

function fmtDate(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toISOString().replace('T', ' ').slice(0, 19) + 'Z';
}

function Row({ label, value, mono = true }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-6 border-b border-[#1B1A17]/10 py-2.5 last:border-0">
      <span className="text-[12px] font-mono uppercase tracking-[0.18em] text-[#1B1A17]/50 shrink-0 pt-0.5">{label}</span>
      <span className={`text-[12px] text-[#1B1A17] text-right ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

export default function SettlementCertificatePage() {
  const { actionId } = useParams<{ actionId: string }>();
  const [action, setAction] = useState<VaultAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/api/v1/orchestrator/vault/action/${encodeURIComponent(actionId)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || `Fetch failed (${res.status})`);
        setAction(data.request);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [actionId]);

  if (loading) {
    return <div className="text-xs font-mono text-consul-muted py-16 text-center">LOADING ATTESTED RECORD…</div>;
  }

  if (error || !action) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-consul-rejected-text">CERTIFICATE UNAVAILABLE</p>
        <p className="mt-3 text-sm text-consul-secondary">{error || 'Action not found in the vault ledger.'}</p>
      </div>
    );
  }

  const settled = action.executionState === 'CONFIRMED';
  const statusLabel = settled ? 'SETTLED' : action.status;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Day register — the paper document framed inside the instrument system */}
      <div className="bg-[#F7F5F0] text-[#1B1A17] shadow-2xl print:shadow-none">
        {/* Document header */}
        <div className="flex items-center justify-between border-b-2 border-[#1B1A17] px-10 pt-8 pb-5">
          <div className="flex items-center gap-3">
            <Countersign size={34} tone="day" />
            <div>
              <div className="text-lg font-semibold leading-none">Consul</div>
              <div className="text-[12px] font-mono uppercase tracking-[0.22em] text-[#1B1A17]/50 mt-1">
                Sovereign Founder OS
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[12px] font-mono uppercase tracking-[0.22em] text-[#1B1A17]/50">Document</div>
            <div className="text-xs font-mono mt-1">SETTLEMENT CERTIFICATE</div>
          </div>
        </div>

        {/* Title + status */}
        <div className="px-10 pt-8 pb-4 flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Certificate of Settlement</h1>
            <p className="mt-2 text-[12px] font-mono text-[#1B1A17]/60">{action.actionId}</p>
          </div>
          <span
            className={`border px-2.5 py-1 text-[12px] font-mono uppercase tracking-[0.2em] ${
              settled
                ? 'border-consul-day-settled text-consul-day-settled'
                : action.status === 'APPROVED'
                  ? 'border-consul-day-attested text-consul-day-attested'
                  : 'border-consul-day-pending text-consul-day-pending'
            }`}
          >
            [{statusLabel}]
          </span>
        </div>

        {/* Record */}
        <div className="px-10 pb-2">
          <Row label="Action" value={action.actionType.replace(/_/g, ' ')} />
          <Row label="Entity" value={action.startupName} />
          <Row label="Beneficiary" value={action.beneficiaryDetails} mono={false} />
          {action.amountUSD != null && (
            <Row label="Amount" value={`$${action.amountUSD.toLocaleString('en-US')} USD`} />
          )}
          <Row label="Security tier" value={action.securityTier} />
          <Row label="Generated by" value={action.generatedByAgent} />
          <Row label="Requested" value={fmtDate(action.createdAt)} />
          <Row label="Authorized" value={fmtDate(action.authorizedAt)} />
        </div>

        {/* Signatures */}
        <div className="px-10 pt-6 pb-2">
          <div className="text-[12px] font-mono uppercase tracking-[0.22em] text-[#1B1A17]/50 pb-2 border-b border-[#1B1A17]/20">
            Signatures — {action.signatures.length} of {action.requiredSignaturesCount} required
          </div>
          {action.signatures.map((sig) => (
            <div key={`${sig.signerRole}-${sig.signedAt}`} className="border-b border-[#1B1A17]/10 py-3">
              <div className="flex justify-between items-baseline">
                <span className="text-[12px] font-medium">{sig.signerName}</span>
                <span className="text-[12px] font-mono uppercase tracking-[0.15em] text-[#1B1A17]/50">
                  {sig.signerRole.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="mt-1 text-[12px] font-mono text-[#1B1A17]/55 break-all">
                {sig.signatureScheme || 'hash'}:{sig.signatureHash}
              </div>
              <div className="text-[12px] font-mono text-[#1B1A17]/40">{fmtDate(sig.signedAt)}</div>
            </div>
          ))}
        </div>

        {/* Settlement attestation */}
        {(action.executionTransactionHash || action.settlementAttestation) && (
          <div className="px-10 pt-6 pb-2">
            <div className="text-[12px] font-mono uppercase tracking-[0.22em] text-[#1B1A17]/50 pb-2 border-b border-[#1B1A17]/20">
              Settlement attestation
            </div>
            {action.executionTransactionHash && (
              <Row label="External ref" value={action.executionTransactionHash} />
            )}
            {action.settlementAdapter && <Row label="Adapter" value={action.settlementAdapter} />}
            {action.settlementAttestation && (
              <>
                <Row label="Attested by" value={action.settlementAttestation.attestedBy} />
                <Row label="Confirmed" value={fmtDate(action.settlementAttestation.confirmedAt)} />
                <div className="py-2.5">
                  <div className="text-[12px] font-mono uppercase tracking-[0.18em] text-[#1B1A17]/50 mb-1">Proof</div>
                  <div className="text-[12px] font-mono text-[#1B1A17]/60 break-all">
                    {action.settlementAttestation.proof}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Evidence + footer */}
        <div className="px-10 pt-6 pb-8">
          <div className="text-[12px] font-mono uppercase tracking-[0.22em] text-[#1B1A17]/50 pb-2 border-b border-[#1B1A17]/20">
            Evidence
          </div>
          <p className="pt-3 text-[12px] leading-relaxed text-[#1B1A17]/70">{action.agentEvaluationSummary}</p>
          <p className="pt-2 text-[12px] font-mono text-[#1B1A17]/50 break-all">{action.verifiableEvidenceProof}</p>
          <div className="mt-8 pt-4 border-t border-[#1B1A17]/20 flex justify-between text-[12px] font-mono uppercase tracking-[0.18em] text-[#1B1A17]/40">
            <span>Generated by Consul — day register</span>
            <span>Proof over persuasion</span>
          </div>
        </div>
      </div>
    </div>
  );
}
