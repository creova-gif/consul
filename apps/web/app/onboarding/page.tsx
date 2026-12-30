'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { apiFetch } from '../utils/api';
import Button from '../components/cds/Button';
import ConsulIcon from '../components/cds/Icon';

interface Check { key: string; label: string; done: boolean }
interface Status { orgId: string; checklist: Check[]; complete: boolean; progress: number }

const MODULE_LINKS: Record<string, { href: string; label: string }> = {
  goal: { href: '/dashboard/goals', label: 'Goals' },
  risk: { href: '/dashboard/risks', label: 'Risks' },
  doc: { href: '/dashboard/documents', label: 'Documents' },
  research: { href: '/dashboard/research', label: 'Research' },
  plan: { href: '/dashboard/finance', label: 'Finance' },
  session: { href: '/dashboard/sessions', label: 'Sessions' },
  members: { href: '/dashboard/orgs', label: 'Organizations' },
};

export default function OnboardingPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seeded, setSeeded] = useState(false);

  const load = async () => {
    try {
      const res = await apiFetch('/api/v1/onboarding/status?orgId=local');
      const data = await res.json();
      if (res.ok) setStatus(data);
    } catch { /* silent */ }
  };

  useEffect(() => { void load(); }, []);

  const seed = async () => {
    setSeeding(true);
    setError(null);
    const res = await apiFetch('/api/v1/onboarding/sample', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'local' }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || 'Seed failed');
    else setSeeded(true);
    setSeeding(false);
    await load();
  };

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-consul-ink font-display">Getting Started</h1>
          <p className="text-xs text-consul-secondary mt-1">First-run checklist — everything Consul needs to run your company.</p>
        </div>
        {status && (
          <div className="text-right">
            <div className="font-mono text-2xl text-consul-ink">{status.progress}%</div>
            <div className="text-[12px] font-mono text-consul-secondary uppercase">complete</div>
          </div>
        )}
      </div>

      {status && (
        <div className="h-1.5 bg-consul-void rounded-full overflow-hidden">
          <div className="h-full bg-consul-attested transition-all" style={{ width: `${status.progress}%` }} />
        </div>
      )}

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}
      {seeded && <div className="cds-tag cds-tag--settled text-[12px] border rounded-lg px-3 py-2">[SAMPLE] Company seeded — all items tagged [SAMPLE] for easy cleanup.</div>}

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-consul-ink">Setup checklist</h3>
          <Button variant="agent" size="sm" onClick={() => void seed()} disabled={seeding}>
            {seeding ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="sparkles" className="w-3.5 h-3.5" />}
            Seed sample company
          </Button>
        </div>
        <div className="divide-y divide-consul-hairline">
          {(status?.checklist || []).map(c => {
            const link = MODULE_LINKS[c.key];
            return (
              <div key={c.key} className="flex items-center gap-3 py-3">
                {c.done
                  ? <ConsulIcon name="check-circle" className="w-4 h-4 text-consul-attested-text shrink-0" />
                  : <ConsulIcon name="circle" className="w-4 h-4 text-consul-muted shrink-0" />}
                <span className={`text-sm flex-1 ${c.done ? 'text-consul-secondary line-through' : 'text-consul-ink'}`}>{c.label}</span>
                {!c.done && link && (
                  <Link href={link.href} className="text-[12px] font-mono text-consul-attested-text hover:underline">{link.label} →</Link>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-[12px] font-mono text-consul-muted mt-4">
          Sample seed creates a tagged [SAMPLE] B2B SaaS company — goals, risks, docs, research, financial plan — so every module has content on first login.
        </p>
      </div>

      <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-8 text-center">
        <ConsulIcon name="rocket" className="w-7 h-7 text-consul-muted mx-auto mb-3" />
        <p className="text-sm text-consul-secondary">
          {status?.complete
            ? 'Workspace fully provisioned — deploy your agent workforce and delegate your first goal.'
            : 'Or start blank: create a goal, invite a co-founder, and run a session.'}
        </p>
        {!status?.complete && (
          <div className="flex justify-center gap-3 mt-4">
            <Link href="/dashboard/goals"><Button variant="primary" size="sm">Create a goal</Button></Link>
            <Link href="/dashboard/orgs"><Button variant="secondary" size="sm">Invite co-founder</Button></Link>
          </div>
        )}
      </div>
    </div>
  );
}
