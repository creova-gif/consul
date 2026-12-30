'use client';

import Link from 'next/link';
import ConsulIcon from './cds/Icon';

const ITEMS = [
  { href: '/dashboard/cofounder', icon: 'cofounder', label: 'Executive' },
  { href: '/dashboard/validation', icon: 'validation', label: 'Validation' },
  { href: '/dashboard/covenants', icon: 'covenants', label: 'Treasury' },
  { href: '/dashboard/integrations', icon: 'integrations', label: 'Rails' },
] as const;

/** Docked bottom navigation — visible only below md breakpoint. */
export default function MobileDock() {
  const linkCls =
    'flex flex-col items-center gap-1 text-[12px] font-medium text-consul-muted hover:text-consul-ink focus-visible:text-consul-ink transition py-1';
  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-consul-void border-t border-consul-hairline px-3 py-2 flex items-center justify-around"
    >
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} className={linkCls}>
          <ConsulIcon name={item.icon} />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
