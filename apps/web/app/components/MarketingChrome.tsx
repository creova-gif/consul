'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Countersign from './brand/Countersign';
import CommandPalette from './CommandPalette';

const NAV_LINKS = [
  { href: '/', label: 'Platform' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/apply', label: 'Apply' },
];

/**
 * Minimal chrome for public marketing surfaces. The app shell
 * (sidebar/topbar/auth gate) only wraps authenticated product routes.
 */
export default function MarketingChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col bg-consul-void text-consul-ink">
      <header className="sticky top-0 z-40 border-b border-consul-hairline bg-consul-void/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="Consul home">
            <Countersign size={26} />
            <span className="font-display font-extrabold text-lg text-consul-ink">Consul</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1" aria-label="Marketing">
            {NAV_LINKS.map(l => (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                  pathname === l.href
                    ? 'text-consul-ink bg-consul-panel'
                    : 'text-consul-secondary hover:text-consul-ink hover:bg-consul-panel/60'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Mobile: compact text links — the full nav is hidden below sm */}
          <nav className="sm:hidden flex items-center gap-1" aria-label="Marketing mobile">
            {NAV_LINKS.filter(l => l.href !== '/').map(l => (
              <Link
                key={l.href}
                href={l.href}
                className={`px-2.5 py-2 rounded-lg text-sm font-medium transition ${
                  pathname === l.href
                    ? 'text-consul-ink bg-consul-panel'
                    : 'text-consul-secondary hover:text-consul-ink'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="px-3 py-2 rounded-lg text-sm font-medium text-consul-secondary hover:text-consul-ink transition"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-xl bg-consul-ink text-consul-ground text-sm font-bold hover:opacity-90 transition"
            >
              Open Consul
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-4 sm:px-6 py-8">{children}</main>

      <footer className="border-t border-consul-hairline py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-consul-muted">
          <span>Consul · Sovereign Operating System for Solo Founders &amp; Venture Cohorts</span>
          <nav className="flex items-center gap-4 font-mono" aria-label="Footer">
            <Link href="/brandkit" className="hover:text-consul-ink transition">Brand kit</Link>
            <a
              href="https://github.com/creova-gif/consul"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-consul-ink transition"
            >
              Source ↗
            </a>
            <a
              href="https://github.com/creova-gif/consul/blob/master/SECURITY.md"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-consul-ink transition"
            >
              Security ↗
            </a>
          </nav>
        </div>
      </footer>

      <CommandPalette />
    </div>
  );
}
