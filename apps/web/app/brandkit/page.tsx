import Link from 'next/link';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Consul Brand Identity Kit',
  description: 'Consul brand system — paper register, lifecycle contract, components, and product surfaces.',
};

const mark = (
  <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M38 13.5A17 17 0 0 0 24 7C14.6 7 7 14.6 7 24" stroke="#1B1A17" strokeWidth="3.5" strokeLinecap="square" />
    <path d="M38 34.5A17 17 0 0 1 24 41C14.6 41 7 33.4 7 24" stroke="#1F3FA0" strokeWidth="3.5" strokeLinecap="square" />
  </svg>
);

function Tag({ state }: { state: 'attested' | 'pending' | 'settled' | 'rejected' | 'simulated' }) {
  const styles = {
    attested: 'border-consul-paper-attested text-consul-paper-attested-text',
    pending: 'border-consul-paper-pending text-consul-paper-pending-text',
    settled: 'border-consul-paper-settled text-consul-paper-settled-text',
    rejected: 'border-consul-paper-rejected text-consul-paper-rejected-text',
    simulated: 'border-dashed border-consul-paper-muted text-consul-paper-muted',
  } as const;
  return (
    <span className={`inline-flex items-center font-mono text-[11px] px-2 py-1 border ${styles[state]}`}>
      [ {state.toUpperCase()} ]
    </span>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="font-mono text-[11px] tracking-[0.12em] text-consul-paper-muted">{children}</div>;
}

export default function BrandkitPage() {
  return (
    <div className="bg-consul-paper-ground text-consul-paper-ink border border-consul-paper-hairline">
      <div className="border-b border-consul-paper-hairline">
        <div className="flex items-center justify-between px-5 py-3 font-mono text-[11px] tracking-[0.04em] text-consul-paper-muted">
          <div className="flex items-center gap-3">
            {mark}
            <span className="font-display text-[13px] font-bold tracking-[0.02em] text-consul-paper-ink">Consul</span>
          </div>
          <div>CERT CS-001 · REV B</div>
          <div>SOVEREIGN OPERATING SYSTEM</div>
          <div className="text-consul-paper-attested-text">[ CITED → SETTLED ]</div>
        </div>
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-3">
            {mark}
            <div className="font-display text-lg font-bold">Consul</div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-consul-paper-muted">
            <span>Workforce</span>
            <span>Vault</span>
            <span>Ledger</span>
          </nav>
          <Link
            href="/"
            className="font-mono text-[12px] tracking-[0.04em] px-4 py-2.5 border border-consul-paper-ink bg-consul-paper-ink text-consul-paper-ground"
          >
            [ RUN THE LEDGER ]
          </Link>
        </div>
      </div>

      <section className="px-5 py-12 md:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="space-y-6">
            <SectionLabel>BRAND IDENTITY · REV B · 2026-12</SectionLabel>
            <h1 className="font-display text-5xl md:text-6xl font-bold leading-[1.02] tracking-[-0.025em]">
              A company of one, with proof.
            </h1>
            <p className="max-w-xl text-[15px] leading-6 text-consul-paper-muted">
              Consul pairs a solo founder with an inspectable workforce made of markdown in git. Every recommendation carries a run id, every settlement carries a hash, and every agent stays on the record.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="font-mono text-[12px] tracking-[0.04em] px-5 py-3 border border-consul-paper-ink bg-consul-paper-ink text-consul-paper-ground">
                [ RUN THE LEDGER ]
              </Link>
              <Link href="/pricing" className="font-mono text-[12px] tracking-[0.04em] px-5 py-3 border border-consul-paper-hairline text-consul-paper-ink">
                [ INSPECT WORKFORCE ]
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              <Tag state="attested" />
              <Tag state="pending" />
              <Tag state="settled" />
              <Tag state="simulated" />
            </div>
          </div>

          <div className="border border-consul-paper-hairline bg-consul-paper-sunk p-7">
            <SectionLabel>PROOF INSTRUMENT</SectionLabel>
            <svg className="mt-5 w-full max-w-[340px]" viewBox="0 0 300 190" fill="none" aria-hidden="true">
              <path d="M30 170A120 120 0 0 1 270 170" stroke="#1B1A17" strokeWidth="2" />
              <path d="M214 51A120 120 0 0 1 270 170" stroke="#1B7F4E" strokeWidth="8" opacity="0.9" />
              <g stroke="#1B1A17" strokeWidth="1.5">
                <path d="M30 170V162" />
                <path d="M78 111V103" />
                <path d="M150 80V72" />
                <path d="M222 111V103" />
                <path d="M270 170V162" />
              </g>
              <path d="M150 170L196 82" stroke="#1B1A17" strokeWidth="3" />
              <circle cx="150" cy="170" r="7" fill="#1B1A17" />
              <circle cx="196" cy="82" r="5" fill="#1F3FA0" />
            </svg>
            <div className="mt-5 flex flex-wrap gap-2">
              <Tag state="settled" />
              <span className="font-mono text-[11px] px-2 py-1 border border-consul-paper-pending text-consul-paper-pending-text">[ 2 PENDING ]</span>
            </div>
            <div className="mt-4 font-mono text-[12px] leading-5 text-consul-paper-muted">
              RUN 84F2 · HASH 9D1C…E7A<br />FOUNDER + AGENT COUNTERSIGN
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-consul-paper-hairline">
        <div className="grid md:grid-cols-4">
          {[
            ['15 FTEs', 'INSPECTABLE WORKFORCE'],
            ['$48K/mo', 'BURN REDUCTION MODEL'],
            ['52ms', 'LOCAL DETERMINISTIC EVAL'],
            ['100%', 'DUAL-SIG VAULT READY'],
          ].map(([value, label], i) => (
            <div key={label} className={`px-5 py-5 ${i < 3 ? 'md:border-r border-consul-paper-hairline' : ''}`}>
              <div className="font-display text-2xl font-bold">{value}</div>
              <div className="mt-1 font-mono text-[11px] text-consul-paper-muted">{label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 py-12 md:px-8 lg:px-12">
        <SectionLabel>THE CONTRACT — hue means state, never decoration</SectionLabel>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { name: 'ATTESTED', desc: 'Signed, verified, cited — canonical proof exists.', value: '#1F3FA0', text: 'text-consul-paper-attested-text', border: 'border-consul-paper-attested' },
            { name: 'PENDING', desc: 'Queued for signature — unsigned, not a warning.', value: '#E8490F', text: 'text-consul-paper-pending-text', border: 'border-consul-paper-pending' },
            { name: 'SETTLED', desc: 'Both signatures in, transaction executed, chain verified.', value: '#1B7F4E', text: 'text-consul-paper-settled-text', border: 'border-consul-paper-settled' },
            { name: 'REJECTED', desc: 'Denied signature, failed check, breached covenant.', value: '#C73E1D', text: 'text-consul-paper-rejected-text', border: 'border-consul-paper-rejected' },
          ].map(item => (
            <div key={item.name} className="border border-consul-paper-hairline bg-consul-paper-surface p-4">
              <div className="h-14 border border-consul-paper-hairline" style={{ backgroundColor: item.value }} />
              <div className={`mt-4 font-mono text-[11px] tracking-[0.08em] ${item.text}`}>{item.name}</div>
              <p className="mt-2 text-[13px] leading-5 text-consul-paper-muted">{item.desc}</p>
              <div className={`mt-4 inline-flex font-mono text-[11px] px-2 py-1 border ${item.border} ${item.text}`}>[ {item.name} ]</div>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="border border-consul-paper-hairline bg-consul-paper-surface p-5">
            <SectionLabel>PAPER RAMP — surfaces and ink</SectionLabel>
            <div className="mt-4 flex flex-wrap gap-3">
              {[
                ['#F7F5F0', 'paper-ground'],
                ['#FFFFFF', 'paper-surface'],
                ['#ECE8DF', 'paper-sunk'],
                ['#E7E3D8', 'paper-grid'],
                ['#DEDACF', 'paper-hairline'],
                ['#6B6459', 'paper-muted'],
                ['#1B1A17', 'paper-ink'],
              ].map(([hex, token]) => (
                <div key={token} className="w-[132px] border border-consul-paper-hairline">
                  <div className="h-16" style={{ backgroundColor: hex }} />
                  <div className="px-2 py-2 font-mono text-[10px] leading-4 text-consul-paper-muted">{hex}<br />{token}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-sunk p-5">
            <SectionLabel>NEVER</SectionLabel>
            <p className="mt-3 text-[13px] leading-6 text-consul-paper-ink">
              Semantic hue as decoration · two semantics in one element · gradients on state · pills or soft shadows · purple agent color · unsigned claims.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-consul-paper-hairline px-5 py-12 md:px-8 lg:px-12">
        <SectionLabel>TYPE ROLES — Space Grotesk / Instrument Sans / JetBrains Mono</SectionLabel>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="border border-consul-paper-hairline bg-consul-paper-surface p-5">
            <div className="font-display text-3xl font-bold tracking-[-0.02em]">Display</div>
            <p className="mt-3 text-[13px] leading-5 text-consul-paper-muted">Space Grotesk 700 for headlines and section titles. Never italic, never below 24px on display surfaces.</p>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-surface p-5">
            <div className="text-lg font-semibold">Body</div>
            <p className="mt-3 text-[13px] leading-5 text-consul-paper-muted">Instrument Sans 400/600 for product copy. Proof over persuasion; every claim carries a mechanism or is cut.</p>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-surface p-5">
            <div className="font-mono text-sm">Data</div>
            <p className="mt-3 font-mono text-[12px] leading-5 text-consul-paper-muted">JetBrains Mono for ids, hashes, tags, and state. run_84f2 · hash 9d1c…e7a · [ ATTESTED ]</p>
          </div>
        </div>
      </section>

      <section className="border-t border-consul-paper-hairline px-5 py-12 md:px-8 lg:px-12">
        <SectionLabel>COMPONENTS — square, mono, state-labeled</SectionLabel>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="border border-consul-paper-hairline bg-consul-paper-surface p-5">
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="font-mono text-[12px] px-4 py-2.5 bg-consul-paper-ink text-consul-paper-ground">[ RUN THE LEDGER ]</Link>
              <button className="font-mono text-[12px] px-4 py-2.5 border border-consul-paper-hairline text-consul-paper-ink">[ SECONDARY ]</button>
              <button className="font-mono text-[12px] px-4 py-2.5 border border-consul-paper-attested text-consul-paper-attested-text">[ ATTEST ]</button>
              <button className="font-mono text-[12px] px-4 py-2.5 border border-consul-paper-rejected text-consul-paper-rejected-text">[ DENY ]</button>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Tag state="attested" />
              <Tag state="pending" />
              <Tag state="settled" />
              <Tag state="rejected" />
              <Tag state="simulated" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[10px] text-consul-paper-muted">RUN ID</span>
                <input readOnly value="run_84f2" className="mt-1 w-full border border-consul-paper-hairline bg-consul-paper-ground px-3 py-2.5 font-mono text-[12px] text-consul-paper-ink outline-none" />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] text-consul-paper-muted">HASH</span>
                <input readOnly value="9d1c…e7a" className="mt-1 w-full border border-consul-paper-hairline bg-consul-paper-ground px-3 py-2.5 font-mono text-[12px] text-consul-paper-ink outline-none" />
              </label>
            </div>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-sunk p-5">
            <SectionLabel>LEDGER ROW</SectionLabel>
            <div className="mt-4 flex items-center gap-3 border border-consul-paper-hairline bg-consul-paper-surface px-3 py-3">
              <div className="flex h-7 w-7 items-center justify-center border border-consul-paper-ink font-mono text-[10px] text-consul-paper-ink">PF</div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold">Pricing experiment · annual toggle</div>
                <div className="font-mono text-[10px] text-consul-paper-muted">run_19ab · hash 44bd…02f</div>
              </div>
              <Tag state="pending" />
            </div>
            <div className="mt-4 border border-consul-paper-hairline bg-consul-paper-surface px-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold">Settlement · AWS invoice reconciliation</div>
                  <div className="font-mono text-[10px] text-consul-paper-muted">run_f210 · hash b72e…9aa · dual-signed</div>
                </div>
                <Tag state="settled" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-consul-paper-hairline px-5 py-12 md:px-8 lg:px-12">
        <SectionLabel>TEMPLATES — documents, cards, notifications</SectionLabel>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="border border-consul-paper-hairline bg-consul-paper-ground p-5">
            <div className="font-mono text-[11px] tracking-[0.12em] text-consul-paper-muted">SETTLEMENT CERTIFICATE</div>
            <div className="mt-4 font-display text-2xl font-bold">Settlement certificate</div>
            <p className="mt-3 text-[13px] leading-5 text-consul-paper-muted">Documents that leave the machine keep the paper register. State is carried by one semantic rule and a mono hash.</p>
            <div className="mt-6 flex items-center justify-between border-t border-consul-paper-hairline pt-3 font-mono text-[10px] text-consul-paper-muted">
              <span>CS-001 · REV B</span>
              <span className="text-consul-paper-settled-text">[ SETTLED ]</span>
              <span>HASH 9D1C…E7A</span>
            </div>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-surface p-5 text-consul-paper-ink">
            <div className="font-mono text-[11px] tracking-[0.12em] text-consul-paper-muted">OPEN GRAPH CARD</div>
            <div className="mt-4 font-display text-3xl font-bold">Consul</div>
            <p className="mt-3 text-[13px] leading-5 text-consul-paper-muted">A company of one, with proof. Inspectable agents. Dual-signed settlements.</p>
            <div className="mt-6 flex gap-2">
              <span className="font-mono text-[10px] px-2 py-1 border border-consul-paper-attested text-consul-paper-attested-text">[ ATTESTED ]</span>
              <span className="font-mono text-[10px] px-2 py-1 border border-consul-paper-settled text-consul-paper-settled-text">[ SETTLED ]</span>
            </div>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-surface p-5">
            <div className="font-mono text-[11px] tracking-[0.12em] text-consul-paper-muted">EMAIL / SLACK</div>
            <p className="mt-4 text-[13px] leading-6 text-consul-paper-ink">
              Settlement <span className="font-mono text-[11px] text-consul-paper-settled-text">[ SETTLED ]</span> — AWS invoice reconciliation closed at hash b72e…9aa.
            </p>
            <p className="mt-3 font-mono text-[10px] leading-4 text-consul-paper-muted">Founder + Finance countersigned. No promotional language.</p>
            <div className="mt-6 flex gap-2">
              <button className="font-mono text-[10px] px-3 py-2 border border-consul-paper-ink text-consul-paper-ink">[ OPEN LEDGER ]</button>
              <button className="font-mono text-[10px] px-3 py-2 border border-consul-paper-hairline text-consul-paper-muted">[ VERIFY HASH ]</button>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-consul-paper-hairline px-5 py-12 md:px-8 lg:px-12">
        <SectionLabel>SURFACE MAP — where the brand lives</SectionLabel>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="border border-consul-paper-hairline bg-consul-paper-surface">
            <div className="border-b border-consul-paper-hairline px-4 py-3 font-mono text-[10px] tracking-[0.1em] text-consul-paper-muted">WEBSITE · 1440×720</div>
            <div className="p-5">
              <div className="font-display text-2xl font-bold leading-tight">A company of one, with proof.</div>
              <p className="mt-3 text-[12px] leading-5 text-consul-paper-muted">Inspectable workforce, cited recommendations, dual-signed settlements.</p>
              <div className="mt-5 flex gap-2">
                <span className="font-mono text-[10px] px-3 py-2 bg-consul-paper-ink text-consul-paper-ground">[ RUN THE LEDGER ]</span>
                <span className="font-mono text-[10px] px-3 py-2 border border-consul-paper-hairline">[ INSPECT ]</span>
              </div>
            </div>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-surface">
            <div className="border-b border-consul-paper-hairline px-4 py-3 font-mono text-[10px] tracking-[0.1em] text-consul-paper-muted">PRODUCT · QUEUE</div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <div className="font-display text-lg font-bold">Attestation queue</div>
                <Tag state="pending" />
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between border border-consul-paper-hairline px-3 py-2 text-[12px]"><span>Customer onboarding</span><Tag state="attested" /></div>
                <div className="flex items-center justify-between border border-consul-paper-hairline px-3 py-2 text-[12px]"><span>Pricing experiment</span><Tag state="pending" /></div>
                <div className="flex items-center justify-between border border-consul-paper-hairline px-3 py-2 text-[12px]"><span>AWS reconciliation</span><Tag state="settled" /></div>
              </div>
            </div>
          </div>
          <div className="border border-consul-paper-hairline bg-consul-paper-surface">
            <div className="border-b border-consul-paper-hairline px-4 py-3 font-mono text-[10px] tracking-[0.1em] text-consul-paper-muted">MOBILE · APPROVAL</div>
            <div className="p-5">
              <div className="font-display text-lg font-bold">Pricing experiment</div>
              <p className="mt-2 font-mono text-[10px] leading-4 text-consul-paper-muted">run_19ab · hash 44bd…02f<br />requires founder countersign</p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <span className="border border-consul-paper-rejected py-2 text-center font-mono text-[10px] text-consul-paper-rejected-text">[ DENY ]</span>
                <span className="border border-consul-paper-attested py-2 text-center font-mono text-[10px] text-consul-paper-attested-text">[ ATTEST ]</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-consul-paper-hairline px-5 py-6 md:px-8 lg:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 font-mono text-[11px] tracking-[0.04em] text-consul-paper-muted">
        <div>CONSUL · PAPER REGISTER · REV B</div>
        <div>NO GRADIENTS · NO PILLS · NO UNSIGNED CLAIMS</div>
        <div>[ DEMO DATA ]</div>
      </footer>
    </div>
  );
}
