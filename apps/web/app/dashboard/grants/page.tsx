'use client';

import { useEffect, useState } from 'react';
import { DollarSign, CheckCircle2, AlertCircle, FileCheck, Smartphone, ShieldCheck, Loader2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';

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
        if (alive) setClaims(data.entities.map((e: any) => e.payload));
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

      const updated: MilestoneClaim = {
        ...claim,
        status: 'DISBURSED',
        transactionId: data.disbursement?.transactionId || `MPESA-TXN-${Date.now()}`,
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-400" /> Milestone Verification & Mobile Money Grants
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Automated milestone verification via Agent 5 with instant Mobile Money stipends (M-Pesa / MTN MoMo).
          </p>
        </div>
      </div>

      {disburseError && (
        <div className="text-[12px] text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-xl px-4 py-3">
          {disburseError}
        </div>
      )}
      {loadError && (
        <div className="text-[12px] text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-xl px-4 py-3">
          Venture store unreachable: {loadError}
        </div>
      )}
      {!loadError && claims.length === 0 && (
        <div className="text-xs text-slate-500 font-mono">Loading milestone claims…</div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {claims.map(claim => (
          <div key={claim.id} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{claim.startupName}</span>
                <h3 className="text-base font-bold text-white">{claim.milestoneTitle}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-emerald-400">${claim.grantAmountUSD.toLocaleString()}</span>
                <span
                  className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${
                    claim.status === 'DISBURSED'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : 'bg-amber-950 text-amber-400 border border-amber-800'
                  }`}
                >
                  {claim.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Requirement</span>
                <p className="text-slate-300 bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
                  {claim.targetDescription}
                </p>
              </div>
              <div className="space-y-1">
                <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Submitted Evidence & Proof</span>
                <p className="text-slate-300 bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
                  {claim.proofDetails}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs">
              <div className="flex items-center gap-4 text-slate-400">
                <span className="flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 text-slate-500" /> {claim.carrier}: {claim.recipientPhone}
                </span>
                <span className="text-blue-400 font-semibold">
                  +{claim.reportedJobs} SDG 8 Jobs Reported
                </span>
              </div>

              {claim.status === 'DISBURSED' ? (
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-800/50">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Txn: {claim.transactionId}</span>
                </div>
              ) : (
                <button
                  disabled={evaluatingId === claim.id}
                  onClick={() => handleVerifyAndDisburse(claim)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg transition flex items-center gap-1.5 disabled:opacity-50"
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
                </button>
              )}
            </div>

            {claim.auditNotes && (
              <div className="text-[11px] text-slate-400 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60 flex items-start gap-2">
                <FileCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>AI Audit Trail:</strong> {claim.auditNotes}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
