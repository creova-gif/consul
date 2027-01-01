'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { apiBaseUrl, apiFetch, setSessionToken } from '../utils/api';
import Button from '../components/cds/Button';
import ConsulIcon from '../components/cds/Icon';

type Mode = 'signin' | 'bootstrap';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'bootstrap') {
        const res = await apiFetch('/api/v1/auth/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name, password }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          setError(body.error || `Bootstrap failed (HTTP ${res.status}).`);
          return;
        }
      }
      const res = await apiFetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Sign-in failed (HTTP ${res.status}).`);
        return;
      }
      const data = await res.json();
      setSessionToken(data.token);
      router.push('/dashboard');
    } catch {
      setError(`Consul API unreachable — is the API running at ${apiBaseUrl()}?`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-16 rounded-2xl border border-consul-hairline bg-consul-panel/60 p-8">
      <div className="flex items-center gap-3 mb-6">
        <ConsulIcon name="shield-check" className="w-6 h-6 text-consul-settled-text" />
        <div>
          <h1 className="text-lg font-semibold">Consul Sign-in</h1>
          <p className="text-xs text-consul-secondary">This Consul instance has accounts enabled.</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6 text-xs">
        <button
          onClick={() => setMode('signin')}
          className={`px-3 py-1.5 rounded-lg border ${mode === 'signin' ? 'border-consul-settled/60 text-consul-settled-text' : 'border-consul-hairline text-consul-secondary'}`}
        >
          Sign in
        </button>
        <button
          onClick={() => setMode('bootstrap')}
          className={`px-3 py-1.5 rounded-lg border ${mode === 'bootstrap' ? 'border-consul-settled/60 text-consul-settled-text' : 'border-consul-hairline text-consul-secondary'}`}
        >
          Create first account
        </button>
      </div>

      <div className="space-y-4">
        {mode === 'bootstrap' && (
          <div>
            <label className="block text-xs text-consul-secondary mb-1">Name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full rounded-lg bg-consul-panel border border-consul-hairline px-3 py-2 text-sm placeholder:text-consul-muted"
              placeholder="Founder name"
            />
          </div>
        )}
        <div>
          <label className="block text-xs text-consul-secondary mb-1">Email</label>
          <input
            value={email}
            onChange={e => setEmail(e.target.value)}
            type="email"
            className="w-full rounded-lg bg-consul-panel border border-consul-hairline px-3 py-2 text-sm placeholder:text-consul-muted"
            placeholder="you@company.com"
          />
        </div>
        <div>
          <label className="block text-xs text-consul-secondary mb-1">Password</label>
          <input
            value={password}
            onChange={e => setPassword(e.target.value)}
            type="password"
            className="w-full rounded-lg bg-consul-panel border border-consul-hairline px-3 py-2 text-sm placeholder:text-consul-muted"
            placeholder="••••••••"
          />
        </div>

        {error && (
 <div className="cds-tag cds-tag--rejected flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ">
            <ConsulIcon name="alert-triangle" className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Button variant="primary" size="md"
          onClick={submit}
          disabled={busy || !email || !password || (mode === 'bootstrap' && !name)}
          className="w-full"
        >
          <ConsulIcon name="key-round" className="w-4 h-4" />
          {busy ? 'Working…' : mode === 'bootstrap' ? 'Create admin & sign in' : 'Sign in'}
        </Button>

        {mode === 'bootstrap' && (
          <p className="text-[12px] text-consul-muted">
            Bootstrap only works while the instance has zero users — it creates the first ADMIN.
            Afterwards, admins register additional users via the API.
          </p>
        )}
      </div>
    </div>
  );
}
