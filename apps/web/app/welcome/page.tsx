import Link from 'next/link';

export const metadata = { title: 'Consul — Multiplayer AI Co-Founder' };

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-consul-void text-consul-ink">
      <div className="max-w-3xl mx-auto px-6 py-24">
        <div className="font-mono text-xs text-consul-attested uppercase tracking-widest mb-6">[CONSUL]</div>
        <h1 className="text-5xl font-bold leading-tight">
          A company of one.<br />
          <span className="text-consul-muted">Run like a team of fifteen.</span>
        </h1>
        <p className="mt-6 text-lg text-consul-secondary max-w-xl">
          Consul is the agentic operating system for founders — an executive workforce made of
          markdown skills, multiplayer agent sessions, a dual-signature vault, and every module
          a real company needs: goals, risks, meetings, documents, research, finance.
        </p>
        <div className="mt-10 flex gap-4">
          <Link href="/login" className="px-6 py-3 bg-consul-attested text-white font-semibold rounded-xl text-sm">
            Enter Consul →
          </Link>
          <Link href="/pricing" className="px-6 py-3 border border-consul-hairline rounded-xl text-sm text-consul-secondary hover:text-consul-ink transition">
            Pricing
          </Link>
        </div>
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 font-mono text-xs">
          {[
            ['AGENTS', 'Executive workforce'],
            ['SESSIONS', 'Multiplayer execution'],
            ['VAULT', 'Dual-signature approvals'],
            ['LEDGER', 'Attested audit trail'],
          ].map(([k, v]) => (
            <div key={k}>
              <div className="text-consul-attested">[{k}]</div>
              <div className="text-consul-muted mt-1">{v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
