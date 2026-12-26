'use client';

import Link from 'next/link';
import { Target, ShieldAlert, Layers, UserCheck } from 'lucide-react';

/** Docked bottom navigation — visible only below md breakpoint. */
export default function MobileDock() {
  const linkCls =
    'flex flex-col items-center gap-1 text-[12px] font-medium text-consul-muted hover:text-consul-ink focus-visible:text-consul-ink transition py-1';
  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-consul-void border-t border-consul-hairline px-3 py-2 flex items-center justify-around"
    >
      <Link href="/dashboard/cofounder" className={linkCls}>
        <UserCheck className="w-4 h-4" />
        <span>Executive</span>
      </Link>
      <Link href="/dashboard/validation" className={linkCls}>
        <Target className="w-4 h-4" />
        <span>Validation</span>
      </Link>
      <Link href="/dashboard/covenants" className={linkCls}>
        <ShieldAlert className="w-4 h-4" />
        <span>Treasury</span>
      </Link>
      <Link href="/dashboard/integrations" className={linkCls}>
        <Layers className="w-4 h-4" />
        <span>Rails</span>
      </Link>
    </nav>
  );
}
