'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch, getSessionToken } from '../utils/api';

type GateState = 'checking' | 'open' | 'redirect';

/**
 * Wraps the app shell. In solo mode (zero users) everything stays open.
 * In accounts mode, an anonymous principal is sent to /login.
 */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<GateState>('checking');

  useEffect(() => {
    if (pathname === '/login') {
      setState('open');
      return;
    }
    let cancelled = false;
    apiFetch('/api/v1/auth/me')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled) return;
        if (!data || data.authMode === 'solo') {
          setState('open');
          return;
        }
        const kind = data.principal?.kind;
        setState(kind === 'user' || kind === 'service' ? 'open' : 'redirect');
      })
      .catch(() => {
        if (!cancelled) setState('open'); // API down: don't lock the shell; pages show their own error states
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (state === 'redirect') router.replace('/login');
  }, [state, router]);

  if (state === 'redirect') return null;
  return <>{children}</>;
}
