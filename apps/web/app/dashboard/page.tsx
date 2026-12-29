'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../utils/api';
import { Target, ShieldAlert, CalendarDays, Vault, Bot, TrendingUp, ArrowRight, Loader2 } from 'lucide-react';

interface Briefing {
  generatedAt: string;
  goals: { active: number; total: number; progress: { id: string; title: string; horizon: string | null; progress: number; milestones: number }[] };
  risks: { open: number; top: { id: string; title: string; likelihood: string; impact: string; score: number; status: string }[] };
  meetings: { id: string; title: string; scheduledAt: string; attendees: string | null }[];
  pendingApprovals: number;
  recentRuns: { runId: string; kind: string; status: string; createdAt: string }[];
  deals: { total: number; open: number; closed: number };
  usage: Record<string, number>;
}

const RUN_TAG: Record<string, string> = {
  COMPLETED: 'cds-tag--settled', FAILED: 'cds-tag--rejected', RUNNING: 'cds-tag--agent',
  QUEUED: 'cds-tag--pending', WAITING_APPROVAL: 'cds-tag--attested',
};

function Section({ icon: Icon, title, href, children }: { icon: any; title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-consul-hairline bg-consul-panel">
      <header className="flex items-center justify-between px-4 py-3 border-b border-consul-hairline">
        <h2 className="text-xs font-bold uppercase tracking-wider text-consul-secondary flex items-center gap-2">
          <Icon className="w-3.5 h-3.5" /> {title}
        </h2>
        {href && <Link href={href} className="text-[12px] font-mono text-consul-agent hover:underline">OPEN →</Link>}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export default function FounderHome() {
  const [b, setB] = useState<Briefing | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = () => {
    setErr(null);
    apiFetch('/api/v1/briefing?orgId=local')
      .then(r => r.ok ? r.json() : Promise.reject(new Error(`briefing ${r.status}`)))
      .then(setB)
      .catch(e => setErr(e.message));
  };

  useEffect(load, []);

  if (err) return (
    <div className="p-8 text-sm text-consul-secondary font-mono flex items-center gap-3">
      <span>[ERR] {err}</span>
      <button onClick={load} className="cds-tag cds-tag--neutral hover:border-consul-muted transition">RETRY</button>
    </div>
  );
  if (!b) return <div className="p-8 text-consul-secondary flex items-center gap-2 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading briefing…</div>;

  const dateStr = new Date(b.generatedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-consul-hairline">
        <h1 className="text-2xl font-black text-consul-ink">Daily Briefing</h1>
        <p className="text-consul-secondary text-xs mt-1 font-mono">{dateStr} · org:local · generated {new Date(b.generatedAt).toLocaleTimeString()}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'ACTIVE GOALS', value: b.goals.active, href: '/dashboard/goals' },
          { label: 'OPEN RISKS', value: b.risks.open, href: '/dashboard/risks', warn: b.risks.open > 0 },
          { label: 'PENDING APPROVALS', value: b.pendingApprovals, href: '/dashboard/vault', warn: b.pendingApprovals > 0 },
          { label: 'PIPELINE DEALS', value: b.deals.open, href: '/dashboard/pipeline' },
        ].map(s => (
          <Link key={s.label} href={s.href}
            className="rounded-lg border border-consul-hairline bg-consul-panel p-4 hover:border-consul-agent/50 transition-colors">
            <div className="font-mono text-[12px] text-consul-secondary">{s.label}</div>
            <div className={`text-2xl font-black mt-1 ${s.warn ? 'text-consul-pending-text' : 'text-consul-ink'}`}>{s.value}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section icon={Target} title="Goals & Milestones" href="/dashboard/goals">
          {b.goals.progress.length === 0 && <p className="text-xs text-consul-secondary">No active goals. <Link href="/dashboard/goals" className="text-consul-agent">Create one →</Link></p>}
          <div className="space-y-3">
            {b.goals.progress.slice(0, 4).map(g => (
              <div key={g.id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-consul-ink font-medium truncate">{g.title}</span>
                  <span className="font-mono text-consul-secondary">{g.progress}%</span>
                </div>
                <div className="h-1.5 rounded bg-consul-ink/10 overflow-hidden">
                  <div className="h-full bg-consul-agent" style={{ width: `${g.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section icon={ShieldAlert} title="Top Risks" href="/dashboard/risks">
          {b.risks.top.length === 0 && <p className="text-xs text-consul-secondary">No open risks.</p>}
          <div className="space-y-2">
            {b.risks.top.map(r => (
              <div key={r.id} className="flex items-center justify-between text-xs">
                <span className="text-consul-ink truncate">{r.title}</span>
                <span className="font-mono text-consul-secondary shrink-0 ml-2">L{r.likelihood[0]}·I{r.impact[0]} = {r.score}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section icon={CalendarDays} title="Upcoming Meetings" href="/dashboard/meetings">
          {b.meetings.length === 0 && <p className="text-xs text-consul-secondary">Nothing scheduled.</p>}
          <div className="space-y-2">
            {b.meetings.map(m => (
              <div key={m.id} className="flex items-center justify-between text-xs">
                <span className="text-consul-ink truncate">{m.title}</span>
                <span className="font-mono text-consul-secondary shrink-0 ml-2">{new Date(m.scheduledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section icon={TrendingUp} title="Fundraising Pipeline" href="/dashboard/pipeline">
          <div className="flex items-center gap-6 text-xs">
            <span className="text-consul-secondary">Total <span className="font-mono text-consul-ink font-bold">{b.deals.total}</span></span>
            <span className="text-consul-secondary">Open <span className="font-mono text-consul-agent font-bold">{b.deals.open}</span></span>
            <span className="text-consul-secondary">Closed <span className="font-mono text-consul-settled-text font-bold">{b.deals.closed}</span></span>
          </div>
          {b.deals.total === 0 && <p className="text-[12px] text-consul-secondary mt-2">No deals tracked yet.</p>}
        </Section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section icon={Bot} title="Recent Agent Runs">
          {b.recentRuns.length === 0 && <p className="text-xs text-consul-secondary">No runs yet. <Link href="/dashboard/workforce" className="text-consul-agent">Deploy agents →</Link></p>}
          <div className="space-y-1.5">
            {b.recentRuns.map(r => (
              <div key={r.runId} className="flex items-center justify-between text-xs gap-2">
                <span className="font-mono text-consul-ink truncate" title={r.runId}>
                  {r.kind} · <span className="text-consul-muted">{r.runId.slice(0, 10)}</span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[12px] text-consul-muted">
                    {new Date(r.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={`cds-tag ${RUN_TAG[r.status] || 'cds-tag--neutral'}`}>{r.status}</span>
                </span>
              </div>
            ))}
          </div>
        </Section>

        <Section icon={Vault} title="Usage This Period">
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { k: 'tokens', label: 'TOKENS' },
              { k: 'ai_calls', label: 'AI CALLS' },
              { k: 'ai_cost_usd', label: 'COST USD' },
            ].map(u => (
              <div key={u.k}>
                <div className="font-mono text-lg font-bold text-consul-ink">{(b.usage[u.k] ?? 0).toLocaleString(undefined, { maximumFractionDigits: u.k === 'ai_cost_usd' ? 4 : 0 })}</div>
                <div className="font-mono text-[12px] text-consul-secondary">{u.label}</div>
              </div>
            ))}
          </div>
          <Link href="/dashboard/billing" className="inline-flex items-center gap-1 text-[12px] font-mono text-consul-agent hover:underline mt-3">
            Billing & metering <ArrowRight className="w-3 h-3" />
          </Link>
        </Section>
      </div>
    </div>
  );
}
