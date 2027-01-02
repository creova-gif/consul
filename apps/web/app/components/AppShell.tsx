'use client';

import { usePathname } from 'next/navigation';
import AppSidebar from './AppSidebar';
import AppTopBar from './AppTopBar';
import AuthGate from './AuthGate';
import MarketingChrome from './MarketingChrome';
import MobileDock from './MobileDock';

const PUBLIC_EXACT = new Set(['/', '/pricing', '/welcome', '/login', '/apply', '/brandkit']);
const PUBLIC_PREFIXES = ['/invite/', '/certificate/'];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_EXACT.has(pathname) || PUBLIC_PREFIXES.some(p => pathname.startsWith(p));
}

/**
 * Root shell router: public marketing surfaces get the lightweight
 * marketing chrome; everything else gets the authenticated app shell
 * (sidebar, topbar, mobile dock, auth gate).
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (isPublicRoute(pathname)) {
    return <MarketingChrome>{children}</MarketingChrome>;
  }

  return (
    <div className="flex min-h-screen">
      <div className="hidden md:flex shrink-0">
        <AppSidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AppTopBar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
          <AuthGate>{children}</AuthGate>
        </main>
        <footer className="border-t border-consul-hairline py-5 text-center text-xs text-consul-muted mb-16 md:mb-0 bg-consul-void">
          Consul · Sovereign Operating System for Solo Founders &amp; Venture Cohorts
        </footer>
      </div>
      <MobileDock />
    </div>
  );
}
