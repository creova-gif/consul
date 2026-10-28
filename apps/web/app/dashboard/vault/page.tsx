'use client';

import { useState } from 'react';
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

interface PendingAction {
  actionId: string;
  actionType: 'GRANT_DISBURSEMENT' | 'RBF_ADVANCE_APPROVAL' | 'CAP_TABLE_REALLOCATION';
  startupName: string;
  beneficiary: string;
  amountUSD: number;
  securityTier: 'CRITICAL_DUAL_SIG' | 'MEDIUM_SINGLE_SIG';
  agentSummary: string;
  evidence: string;
  signatures: {
    role: string;
    name: string;
    hash: string;
    signedAt: string;
  }[];
  requiredSignatures: number;
  status: 'PENDING_APPROVAL' | 'PARTIALLY_SIGNED' | 'APPROVED';
  executionTx?: string;
}

export default function VaultPage() {
  const [actions, setActions] = useState<PendingAction[]>([
    {
      actionId: 'act_1793218840_01',
      actionType: 'GRANT_DISBURSEMENT',
      startupName: 'TalentGrid East Africa',
      beneficiary: 'Safaricom M-Pesa Corporate Rail (+254712345678)',
      amountUSD: 1500,
      securityTier: 'CRITICAL_DUAL_SIG',
      agentSummary: 'Milestone Escrow Agent verified 12 newly employed software engineers earning 35% above statutory minimum living wages.',
      evidence: 'Signed employment contracts with matching monthly payroll bank remittance receipts.',
      signatures: [
        {
          role: 'MANAGING_DIRECTOR',
          name: 'Kweku Mensah',
          hash: '0x8f3c7e91a2b4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0',
          signedAt: 'Today at 10:14 AM',
        },
      ],
      requiredSignatures: 2,
      status: 'PARTIALLY_SIGNED',
    },
    {
      actionId: 'act_1793218840_02',
      actionType: 'RBF_ADVANCE_APPROVAL',
      startupName: 'SolarCold Logistics',
      beneficiary: 'Delaware C-Corp Operating Escrow Account (JPMorgan Chase)',
      amountUSD: 25000,
      securityTier: 'CRITICAL_DUAL_SIG',
      agentSummary: 'Investor Matcher Agent underwrote Growth Tier B non-dilutive advance based on $12,500 MRR and 22% MoM expansion.',
      evidence: 'Stripe telemetry connected via OAuth2; audited 6-month bank reconciliation.',
      signatures: [],
      requiredSignatures: 2,
      status: 'PENDING_APPROVAL',
    },
  ]);

  const [selectedRole, setSelectedRole] = useState<'INVESTMENT_DIRECTOR' | 'MANAGING_DIRECTOR' | 'LEGAL_COMPLIANCE_HEAD'>(
    'INVESTMENT_DIRECTOR'
  );
  const [signerName, setSignerName] = useState('Dr. Sarah Kiprotich');

  const handleSign = (actionId: string) => {
    setActions(prev =>
      prev.map(action => {
        if (action.actionId !== actionId) return action;

        const newSignature = {
          role: selectedRole,
          name: signerName,
          hash: `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
          signedAt: 'Just now',
        };

        const updatedSignatures = [...action.signatures, newSignature];
        const isApproved = updatedSignatures.length >= action.requiredSignatures;

        return {
          ...action,
          signatures: updatedSignatures,
          status: isApproved ? 'APPROVED' : 'PARTIALLY_SIGNED',
          executionTx: isApproved
            ? `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`
            : undefined,
        };
      })
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <KeyRound className="w-6 h-6 text-amber-400" /> Cryptographic Approval Vault
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Human-in-the-Loop (HITL) multi-signature consensus for high-consequence payouts, grants, and cap table changes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-950 text-amber-400 border border-amber-800 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Dual-Signature Policy Active
          </span>
        </div>
      </div>

      {/* Role Signing Identity Switcher */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-amber-400" />
          <span className="text-slate-300 font-semibold">Active Signer Identity:</span>
          <span className="font-mono text-white bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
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
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value="INVESTMENT_DIRECTOR">Investment Director (Sarah K.)</option>
            <option value="MANAGING_DIRECTOR">Managing Director (Kweku M.)</option>
            <option value="LEGAL_COMPLIANCE_HEAD">Legal & Compliance Head (Amara D.)</option>
          </select>
        </div>
      </div>

      {/* Pending Actions Queue */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" /> Pending Consequential Action Requests
        </h2>

        <div className="space-y-4">
          {actions.map(action => (
            <div
              key={action.actionId}
              className={`p-6 rounded-2xl border transition shadow-xl ${
                action.status === 'APPROVED'
                  ? 'border-emerald-500/40 bg-emerald-950/10'
                  : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-800/80">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                      {action.actionId}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-950 text-amber-400 border border-amber-800">
                      {action.securityTier}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-white">{action.startupName}</h3>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Beneficiary: <span className="font-mono text-slate-300">{action.beneficiary}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-400">Authorized Capital</div>
                  <div className="text-xl font-black text-emerald-400">${action.amountUSD.toLocaleString()}</div>
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      action.status === 'APPROVED'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}
                  >
                    {action.signatures.length} OF {action.requiredSignatures} SIGNED
                  </span>
                </div>
              </div>

              {/* Evaluation & Evidence Proof */}
              <div className="py-4 space-y-2 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold">Agent Evaluation: </span>
                  <span className="text-slate-300">{action.agentSummary}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Audited Evidence: </span>
                  <span className="text-emerald-300 font-mono">{action.evidence}</span>
                </div>
              </div>

              {/* Signatures List */}
              <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 space-y-2 mb-4">
                <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                  Cryptographic Signature Ledger
                </div>

                {action.signatures.length === 0 && (
                  <div className="text-xs text-slate-500 italic">No signatures recorded yet. Awaiting review.</div>
                )}

                {action.signatures.map((sig, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-slate-300 font-bold">{sig.name} ({sig.role})</span>
                    </div>
                    <span className="text-[10px] text-slate-500">{sig.hash.slice(0, 16)}...</span>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                {action.executionTx ? (
                  <div className="text-xs text-emerald-400 font-mono flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5" /> Executed Tx: {action.executionTx.slice(0, 24)}...
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">
                    Dual signature required before telecom disbursement is initiated.
                  </div>
                )}

                {action.status !== 'APPROVED' && (
                  <button
                    onClick={() => handleSign(action.actionId)}
                    disabled={action.signatures.some(s => s.role === selectedRole)}
                    className="px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold text-xs rounded-xl shadow-lg transition flex items-center gap-2 disabled:opacity-40"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Sign with {selectedRole} Key
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
