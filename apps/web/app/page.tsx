import React from 'react';
import Link from 'next/link';
import ConsulIcon, { type ConsulIconName } from './components/cds/Icon';
import Button from './components/cds/Button';
import Countersign from './components/brand/Countersign';

const REPO = 'https://github.com/creova-gif/consul';

const DOING = [
  {
    icon: 'documents',
    title: 'A workforce made of Markdown',
    body: 'Roles, skills, and playbooks are versioned .md files in git — inspectable, editable, auditable. No black-box agents.',
  },
  {
    icon: 'vault',
    title: 'An approval vault',
    body: 'Consequential actions wait for N-of-M signatures, with WebAuthn hardware-key support. Drafts and reads run free; releases ask first.',
  },
  {
    icon: 'decisions',
    title: 'A decision ledger',
    body: 'Every action cites its evidence. What ran, what it cost, and who signed — chained in an audit ledger you can verify.',
  },
  {
    icon: 'orgs',
    title: 'Cohort operations',
    body: 'Accelerator mode: rubric application scoring, milestone covenants, cap-table modeling, and dual-signature disbursement.',
  },
  {
    icon: 'key-round',
    title: 'Bring your own models',
    body: 'Anthropic, OpenAI, Gemini, NVIDIA, or Ollama — five providers, keys encrypted at rest, or a fully local model at $0.',
  },
  {
    icon: 'server',
    title: 'Runs on your machine',
    body: 'SQLite out of the box, your Postgres if you want it. Dockerfiles included. Your data never touches our servers — there are none.',
  },
];

const FAQ = [
  {
    q: 'What does it cost?',
    a: 'Nothing. Consul is MIT-licensed open source. You pay only your own model provider — or nothing at all with a local Ollama model.',
  },
  {
    q: 'Where does my data live?',
    a: 'On your machine. Consul is self-hosted software: a local SQLite file or your own Postgres. There is no Consul cloud holding your data.',
  },
  {
    q: 'Do agents act on their own?',
    a: 'They read, draft, and monitor freely. Sends, payments, and releases wait for your signature — that gate is the product.',
  },
  {
    q: 'Can I run it for a paid cohort?',
    a: 'Yes. The built-in Stripe billing lets you charge your own members. Consul itself stays free — you are the operator.',
  },
];

export default function ConsulHomePage() {
  return (
    <div className="space-y-20 py-4">
      {/* Hero — one promise, one audience, honest proof */}
      <section className="space-y-6 max-w-4xl mx-auto text-center">
        <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-consul-attested">
          Open source · MIT · Self-hosted
        </div>

        <h1 className="text-5xl sm:text-[56px] font-display font-bold text-consul-ink leading-[1.02] tracking-[-0.02em]">
          Agents do the work.
          <br className="hidden sm:inline" />
          <span className="text-consul-secondary"> You sign what matters.</span>
        </h1>

        <p className="text-consul-secondary text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          A markdown workforce, an approval vault, and a decision ledger that cites its own
          evidence — running on your machine, with your keys, on your models.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button variant="primary" size="lg" href="/dashboard">
            Open the console <ConsulIcon name="arrow-right" />
          </Button>
          <Button variant="secondary" size="lg" href={REPO} target="_blank" rel="noreferrer">
            Read the source
          </Button>
        </div>

        {/* Trust row — only claims that are verifiably true */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4 text-[12px] font-mono text-consul-muted">
          <span className="flex items-center gap-1.5"><ConsulIcon name="check" className="text-consul-attested-text" /> MIT license</span>
          <span className="flex items-center gap-1.5"><ConsulIcon name="check" className="text-consul-attested-text" /> AES-256-GCM key storage</span>
          <span className="flex items-center gap-1.5"><ConsulIcon name="check" className="text-consul-attested-text" /> No telemetry</span>
          <span className="flex items-center gap-1.5"><ConsulIcon name="check" className="text-consul-attested-text" /> Dockerfiles included</span>
        </div>
      </section>

      {/* "Only decisions come to you" — faithful specimen of the real vault card */}
      <section className="max-w-3xl mx-auto">
        <div className="text-center mb-6">
          <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-consul-attested mb-2">
            The approval queue
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-consul-ink">
            Everything runs on its own. This is what waits for you.
          </h2>
        </div>

        <div className="bg-consul-panel border border-consul-hairline rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-consul-hairline">
            <span className="font-mono text-[12px] text-consul-secondary">VAULT · PENDING ACTIONS</span>
            <span className="cds-tag cds-tag--simulated">SPECIMEN</span>
          </div>
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-mono text-[12px] text-consul-secondary uppercase tracking-wider">Milestone disbursement</div>
                <div className="text-lg font-bold text-consul-ink mt-0.5">TalentGrid — Q4 tranche release</div>
              </div>
              <span className="cds-tag cds-tag--pending">PENDING</span>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <dt className="font-mono text-[12px] text-consul-secondary uppercase">Beneficiary</dt>
                <dd className="font-mono text-consul-ink mt-1 truncate">A. Okafor · Contractor</dd>
              </div>
              <div>
                <dt className="font-mono text-[12px] text-consul-secondary uppercase">Amount</dt>
                <dd className="font-mono text-consul-ink mt-1">$4,200</dd>
              </div>
              <div>
                <dt className="font-mono text-[12px] text-consul-secondary uppercase">Signatures</dt>
                <dd className="font-mono text-consul-ink mt-1">1 OF 2 AFTER THIS</dd>
              </div>
              <div>
                <dt className="font-mono text-[12px] text-consul-secondary uppercase">Evidence</dt>
                <dd className="font-mono text-consul-ink mt-1">deliverable hash verified</dd>
              </div>
            </dl>
            <div className="flex items-center justify-between pt-3 border-t border-consul-hairline">
              <span className="text-[12px] text-consul-muted font-mono">
                Agent evaluation: milestone criteria met — awaiting your countersignature
              </span>
              <span className="text-[12px] font-bold text-consul-ink flex items-center gap-1.5">
                <Countersign size={16} /> Review &amp; sign
              </span>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-consul-secondary mt-4">
          Drafts, research, monitoring, and scoring run unattended. Sends, payments, and releases
          wait for a signature — that gate is the product.{''}
          <Link href="/dashboard/vault" className="text-consul-agent hover:underline font-medium">
            See the live vault →
          </Link>
        </p>
      </section>

      {/* What Consul does — six honest capabilities */}
      <section className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-consul-attested mb-2">
            What it does
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-consul-ink">
            A company of one, with a staff that never sleeps.
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DOING.map(d => (
            <div key={d.title} className="bg-consul-panel border border-consul-hairline hover:border-consul-muted rounded-2xl p-5 space-y-2.5 transition">
              <ConsulIcon name={d.icon as ConsulIconName} size={20} className="text-consul-agent" />
              <h3 className="text-sm font-bold text-consul-ink">{d.title}</h3>
              <p className="text-xs text-consul-secondary leading-relaxed">{d.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ — short, honest */}
      <section className="max-w-3xl mx-auto">
        <div className="text-center mb-6">
          <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-consul-attested mb-2">
            Questions
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-consul-ink">
            The short answers.
          </h2>
        </div>
        <div className="divide-y divide-consul-hairline border-y border-consul-hairline">
          {FAQ.map(f => (
            <details key={f.q} className="group py-4">
              <summary className="flex items-center justify-between cursor-pointer text-sm font-semibold text-consul-ink list-none">
                {f.q}
                <ConsulIcon name="arrow-right" className="text-consul-muted transition-transform group-open:rotate-90" />
              </summary>
              <p className="text-sm text-consul-secondary leading-relaxed mt-2 pr-8">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA — clone it */}
      <section className="max-w-3xl mx-auto text-center space-y-5">
        <div className="flex items-center justify-center gap-2 text-consul-secondary">
          <Countersign size={20} />
        </div>
        <h2 className="text-2xl sm:text-3xl font-display font-bold text-consul-ink">
          Free forever. Yours to run.
        </h2>
        <div className="bg-consul-void border border-consul-hairline rounded-xl px-4 py-3 inline-block">
          <code className="font-mono text-sm text-consul-ink">git clone {REPO}.git</code>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button variant="primary" size="lg" href="/login">
            Open Consul <ConsulIcon name="arrow-right" />
          </Button>
          <Button variant="secondary" size="lg" href="/pricing">
            How it works
          </Button>
        </div>
      </section>
    </div>
  );
}
