import Link from 'next/link';

import Button from '../components/cds/Button';
import ConsulIcon from '../components/cds/Icon';

const INCLUDED = [
  'All 9 agents — scorer, matcher, analyst, escrow, regulatory, validator, dataroom, covenants, co-founder',
  'Agentic workforce defined in version-controlled markdown skills',
  'Cryptographic approval vault with WebAuthn dual-signature releases',
  'Venture domains: goals, risks, decisions, finance, grants, covenants, cap table',
  'Multiplayer sessions, orgs, and invite-based collaboration',
  'SQLite storage — your data stays on your machine',
];

const PROVIDERS = [
  { name: 'Ollama (local)', cost: '$0', note: 'Runs on your hardware — no key, no egress' },
  { name: 'Claude subscription', cost: 'Your plan', note: 'Pro/Max OAuth token — flat rate, no per-token billing' },
  { name: 'ChatGPT subscription', cost: 'Your plan', note: 'Codex OAuth token + account id — flat rate' },
  { name: 'Anthropic', cost: 'Your API key', note: 'Claude models via BYOK' },
  { name: 'OpenAI', cost: 'Your API key', note: 'GPT models via BYOK' },
  { name: 'Google Gemini', cost: 'Your API key', note: 'Gemini models via BYOK' },
  { name: 'NVIDIA NIM', cost: 'Your API key', note: 'Hosted open models via BYOK' },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-consul-ground text-consul-ink">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <span className="cds-tag cds-tag--attested font-mono text-[12px] px-2 py-1">OPEN SOURCE · MIT LICENSE</span>
          <h1 className="mt-4 text-4xl font-display font-bold">Free forever.<br />Yours to run.</h1>
          <p className="mt-4 text-consul-secondary max-w-xl mx-auto">
            Consul is MIT-licensed and free — every feature, every agent. The only cost is model
            inference: bring your own keys or existing subscription ($0 possible with a local model),
            or add Pro on a hosted instance for managed credits.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          <div className="bg-consul-panel/60 border border-consul-attested/50 rounded-2xl p-6 flex flex-col">
            <div className="font-mono text-[12px] text-consul-secondary uppercase tracking-wider">Community</div>
            <div className="mt-2 font-mono text-3xl">$0<span className="text-sm text-consul-secondary">/forever</span></div>
            <div className="text-[12px] font-mono text-consul-muted mt-1">every feature, every agent, every domain</div>
            <ul className="mt-5 space-y-2 flex-1">
              {INCLUDED.map(f => (
                <li key={f} className="flex items-start gap-2 text-xs text-consul-secondary">
                  <ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <Button variant="primary" size="md" href="https://github.com/creova-gif/consul" target="_blank" rel="noopener noreferrer" className="w-full mt-6">
              <ConsulIcon name="github" className="w-4 h-4" /> Get the source
            </Button>
          </div>

          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-6 flex flex-col">
            <div className="font-mono text-[12px] text-consul-secondary uppercase tracking-wider">Pro</div>
            <div className="mt-2 font-mono text-3xl">$20<span className="text-sm text-consul-secondary">/mo</span></div>
            <div className="text-[12px] font-mono text-consul-muted mt-1">includes $20 managed inference credits</div>
            <ul className="mt-5 space-y-2 flex-1 text-xs text-consul-secondary">
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Everything in Community — no feature gates</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Managed inference on operator-hosted models — no key needed</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Credits reset monthly; spend is metered per org</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />BYOK always wins — your keys take precedence over credits</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Priority support</li>
            </ul>
            <div className="text-[11px] font-mono text-consul-muted mt-4">Hosted Consul instances only — self-hosters enable billing with their own Stripe.</div>
            <Button variant="secondary" size="md" href="/dashboard/billing" className="w-full mt-3">
              View billing <ConsulIcon name="arrow-right" className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-6 flex flex-col">
            <div className="font-mono text-[12px] text-consul-secondary uppercase tracking-wider flex items-center gap-1.5">
              <ConsulIcon name="server" className="w-3.5 h-3.5" /> Self-hosted
            </div>
            <div className="mt-2 font-mono text-3xl">$0<span className="text-sm text-consul-secondary"> software</span></div>
            <div className="text-[12px] font-mono text-consul-muted mt-1">pay only for your own infra</div>
            <ul className="mt-5 space-y-2 flex-1 text-xs text-consul-secondary">
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Runs on a laptop, a VPS, or your own cloud</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />SQLite or your own Postgres — data never leaves</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />BYOK — pay Anthropic/OpenAI/Gemini/NVIDIA directly, or $0 with Ollama</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Built-in Stripe billing — charge your own cohort if you run one</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Dockerfiles included for real deployments</li>
            </ul>
            <Button variant="secondary" size="md" href="/login" className="w-full mt-6">
              Open Consul <ConsulIcon name="arrow-right" className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-6 flex flex-col">
            <div className="font-mono text-[12px] text-consul-secondary uppercase tracking-wider">Contribute</div>
            <div className="mt-2 font-mono text-3xl">MIT<span className="text-sm text-consul-secondary"> licensed</span></div>
            <div className="text-[12px] font-mono text-consul-muted mt-1">fork it, ship it, sell it</div>
            <ul className="mt-5 space-y-2 flex-1 text-xs text-consul-secondary">
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Fork and rebrand — the license allows it</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Add integrations — connectors are TypeScript modules</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Improve the design system — it&apos;s all in the repo</li>
              <li className="flex items-start gap-2"><ConsulIcon name="check" className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />Read CONTRIBUTING.md before your first PR</li>
            </ul>
            <Button variant="secondary" size="md" href="https://github.com/creova-gif/consul/blob/master/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer" className="w-full mt-6">
              How to contribute
            </Button>
          </div>
        </div>

        {/* BYOK — where the money actually goes */}
        <div className="mt-14">
          <div className="flex items-center gap-2 mb-4">
            <ConsulIcon name="key-round" className="w-5 h-5 text-consul-secondary" />
            <h2 className="text-xl font-display font-bold">Bring your own keys</h2>
          </div>
          <p className="text-sm text-consul-secondary max-w-2xl mb-5">
            Consul never marks up or proxies model calls. You configure provider keys per-org in
            Settings → Agents — or run a fully local model and pay nothing at all. Running Consul
            for a paid accelerator cohort? The built-in Stripe billing lets you charge your own
            members — Consul itself stays free.
          </p>
          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-consul-void text-consul-secondary font-mono uppercase tracking-wider font-semibold border-b border-consul-hairline">
                <tr>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">What you pay</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-consul-hairline text-consul-ink">
                {PROVIDERS.map(p => (
                  <tr key={p.name}>
                    <td className="py-3 px-4 font-semibold">{p.name}</td>
                    <td className="py-3 px-4 font-mono">{p.cost}</td>
                    <td className="py-3 px-4 text-consul-secondary">{p.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quickstart */}
        <div className="mt-14">
          <div className="flex items-center gap-2 mb-4">
            <ConsulIcon name="terminal" className="w-5 h-5 text-consul-secondary" />
            <h2 className="text-xl font-display font-bold">Running it takes five minutes</h2>
          </div>
          <div className="bg-consul-void border border-consul-hairline rounded-2xl p-5 font-mono text-xs sm:text-sm overflow-x-auto">
            <div className="text-consul-muted"># clone &amp; install</div>
            <div>git clone https://github.com/creova-gif/consul.git</div>
            <div>cd consul && npm install</div>
            <div className="mt-3 text-consul-muted"># scaffold sovereign skills into any repo</div>
            <div>npx consul init</div>
            <div className="mt-3 text-consul-muted"># run the stack — web :3000, api :8080</div>
            <div>npm run dev</div>
            <div className="mt-3 text-consul-muted"># zero keys? the deterministic sim keeps everything honest</div>
            <div>npm run demo</div>
          </div>
        </div>

        <div className="mt-14 text-center space-y-4">
          <p className="text-xs font-mono text-consul-muted">
            MIT License · No telemetry · No accounts required to self-host · Your keys never leave your machine
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link href="/apply" className="text-xs font-mono text-consul-attested-text hover:underline">
              Apply for an accelerator cohort →
            </Link>
            <Link href="/" className="text-xs font-mono text-consul-attested-text hover:underline">
              ← Back to Consul
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
