'use client';

import { useEffect, useState } from 'react';
import { DollarSign, CheckCircle2, AlertCircle, FileCheck, Smartphone, ShieldCheck, Loader2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';

interface MilestoneClaim {
  id: string;
  startupName: string;
  milestoneTitle: string;
  targetDescription: string;
  proofDetails: string;
  reportedJobs: number;
  grantAmountUSD: number;
  recipientPhone: string;
  carrier: string;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'DISBURSED';
  transactionId?: string;
  auditNotes?: string;
  /** Vault action gating the payout — set once a verification is APPROVED. */
  vaultActionId?: string;
  /** True when the row hydrated from repo seed data (source: 'seed'). */
  simulated?: boolean;
}

export default function GrantsPage() {
  const [claims, setClaims] = useState<MilestoneClaim[]>([]);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [disburseError, setDisburseError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/venture/milestone-claim')
      .then(async res => {
        if (!res.ok) throw new Error(`Venture API ${res.status}`);
        const data = await res.json();
        if (alive) setClaims(data.entities.map((e: any) => ({ ...e.payload, simulated: e.source === 'seed' })));
      })
      .catch(err => alive && setLoadError(err.message || 'Failed to load milestone claims'));
    return () => { alive = false; };
  }, []);

  const handleVerifyAndDisburse = async (claim: MilestoneClaim) => {
    setEvaluatingId(claim.id);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

    try {
      const res = await apiFetch('/api/v1/orchestrator/verify-milestone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submission: {
            milestoneId: claim.id,
            startupId: claim.id,
            startupName: claim.startupName,
            milestoneTitle: claim.milestoneTitle,
            milestoneTargetDescription: claim.targetDescription,
            submittedProofDetails: claim.proofDetails,
            sdg8JobsCreatedReported: claim.reportedJobs,
            requestedDisbursementUSD: claim.grantAmountUSD,
            recipientMobileMoney: {
              phoneNumber: claim.recipientPhone,
              carrierOrNetwork: claim.carrier,
              currency: 'USD',
            },
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setDisburseError(`Milestone verification failed for "${claim.milestoneTitle}": ${data.error || res.status}`);
        return;
      }

      // An APPROVED verification files a vault action request; the payout is
      // held PENDING until the vault collects its signatures — the claim only
      // reaches DISBURSED with a real settled transaction id.
      const settled = data.disbursement?.status === 'SUCCESS';
      const updated: MilestoneClaim = {
        ...claim,
        status: settled ? 'DISBURSED' : data.status === 'APPROVED' ? 'APPROVED' : claim.status,
        transactionId: settled ? data.disbursement.transactionId : undefined,
        vaultActionId: data.vaultActionId,
        auditNotes: data.evaluationRationale || 'Audited and verified compliant with SDG 8 decent work criteria.',
      };
      setClaims(prev => prev.map(c => (c.id === claim.id ? updated : c)));
      // Persist the disbursement state so the claim survives reloads.
      apiFetch(`/api/v1/venture/milestone-claim/${claim.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: updated }),
      }).catch(() => setDisburseError('Disbursement applied but could not be persisted to the venture store.'));
    } catch {
      setDisburseError(`Milestone verification unavailable — Consul API at ${apiUrl} did not respond. No disbursement was made.`);
    } finally {
      setEvaluatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-consul-secondary" /> Milestone Verification & Mobile Money Grants
            <span className="ml-1 px-2 py-0.5 rounded bg-consul-raised border border-consul-hairline text-[12px] font-mono text-consul-muted font-normal">[DEMO DATA]</span>
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Automated milestone verification via Agent 5 with instant Mobile Money stipends (M-Pesa / MTN MoMo).
          </p>
        </div>
      </div>

      {disburseError && (
 <div className="cds-tag cds-tag--rejected text-[12px] border rounded-xl px-4 py-3">
          {disburseError}
        </div>
      )}
      {loadError && (
 <div className="cds-tag cds-tag--rejected text-[12px] border rounded-xl px-4 py-3">
          Venture store unreachable: {loadError}
        </div>
      )}
      {!loadError && claims.length === 0 && (
        <div className="text-xs text-consul-muted font-mono">Loading milestone claims…</div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {claims.map(claim => (
          <div key={claim.id} className="p-6 rounded-2xl bg-consul-panel border border-consul-hairline space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-consul-hairline">
              <div>
                <span className="text-[12px] font-bold text-consul-muted font-mono uppercase tracking-wider">{claim.startupName}</span>
                {claim.simulated && (
                  <span className="ml-2 px-2 py-0.5 rounded bg-consul-raised border border-consul-hairline text-[12px] font-mono text-consul-muted font-normal align-middle">[DEMO DATA]</span>
                )}
                <h3 className="text-base font-bold text-consul-ink">{claim.milestoneTitle}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-consul-ink">${claim.grantAmountUSD.toLocaleString()}</span>
                <span
                  className={`${
                    claim.status === 'DISBURSED'
 ? 'cds-tag cds-tag--settled'
 : 'cds-tag cds-tag--pending'
                  }`}
                >
                  {claim.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-semibold text-consul-secondary font-mono uppercase tracking-wider text-[12px]">Requirement</span>
                <p className="text-consul-secondary bg-consul-void p-3 rounded-lg border border-consul-hairline">
                  {claim.targetDescription}
                </p>
              </div>
              <div className="space-y-1">
                <span className="font-semibold text-consul-secondary font-mono uppercase tracking-wider text-[12px]">Submitted Evidence & Proof</span>
                <p className="text-consul-secondary bg-consul-void p-3 rounded-lg border border-consul-hairline">
                  {claim.proofDetails}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs">
              <div className="flex items-center gap-4 text-consul-secondary">
                <span className="flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 text-consul-muted" /> {claim.carrier}: {claim.recipientPhone}
                </span>
                <span className="text-consul-agent font-semibold">
                  +{claim.reportedJobs} SDG 8 Jobs Reported
                </span>
              </div>

              {claim.status === 'DISBURSED' ? (
 <div className="cds-tag cds-tag--settled flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg border ">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Txn: {claim.transactionId ?? '—'}</span>
                </div>
              ) : claim.status === 'APPROVED' ? (
                <div className="cds-tag cds-tag--pending flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg border">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Verified — payout held pending vault attestation{claim.vaultActionId ? ` (${claim.vaultActionId})` : ''}</span>
                </div>
              ) : (
                <Button variant="primary" size="md"
                  disabled={evaluatingId === claim.id}
                  onClick={() => handleVerifyAndDisburse(claim)}
                  
                >
                  {evaluatingId === claim.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying Proof & Executing Payout...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" /> Verify Proof & Disburse Payout (${claim.grantAmountUSD})
                    </>
                  )}
                </Button>
              )}
            </div>

            {claim.auditNotes && (
              <div className="text-[12px] text-consul-secondary bg-consul-void p-2.5 rounded-lg border border-consul-hairline flex items-start gap-2">
                <FileCheck className="w-3.5 h-3.5 text-consul-secondary shrink-0 mt-0.5" />
                <span><strong>AI Audit Trail:</strong> {claim.auditNotes}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
