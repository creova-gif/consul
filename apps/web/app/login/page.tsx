'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, ShieldCheck, AlertTriangle } from 'lucide-react';
import { apiFetch, setSessionToken } from '../utils/api';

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
      router.push('/');
    } catch {
      setError('Consul API unreachable — is the API running on :8080?');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-16 rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
      <div className="flex items-center gap-3 mb-6">
        <ShieldCheck className="w-6 h-6 text-emerald-400" />
        <div>
          <h1 className="text-lg font-semibold">Consul Sign-in</h1>
          <p className="text-xs text-slate-400">This Consul instance has accounts enabled.</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6 text-xs">
        <button
          onClick={() => setMode('signin')}
          className={`px-3 py-1.5 rounded-lg border ${mode === 'signin' ? 'border-emerald-500/60 text-emerald-300' : 'border-slate-700 text-slate-400'}`}
        >
          Sign in
        </button>
        <button
          onClick={() => setMode('bootstrap')}
          className={`px-3 py-1.5 rounded-lg border ${mode === 'bootstrap' ? 'border-emerald-500/60 text-emerald-300' : 'border-slate-700 text-slate-400'}`}
        >
          Create first account
        </button>
      </div>

      <div className="space-y-4">
        {mode === 'bootstrap' && (
          <div>
            <label className="block text-xs text-slate-400 mb-1">Name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              placeholder="Founder name"
            />
          </div>
        )}
        <div>
          <label className="block text-xs text-slate-400 mb-1">Email</label>
          <input
            value={email}
            onChange={e => setEmail(e.target.value)}
            type="email"
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            placeholder="you@company.com"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Password</label>
          <input
            value={password}
            onChange={e => setPassword(e.target.value)}
            type="password"
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            placeholder="••••••••"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={submit}
          disabled={busy || !email || !password || (mode === 'bootstrap' && !name)}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 px-4 py-2 text-sm font-medium"
        >
          <KeyRound className="w-4 h-4" />
          {busy ? 'Working…' : mode === 'bootstrap' ? 'Create admin & sign in' : 'Sign in'}
        </button>

        {mode === 'bootstrap' && (
          <p className="text-[11px] text-slate-500">
            Bootstrap only works while the instance has zero users — it creates the first ADMIN.
            Afterwards, admins register additional users via the API.
          </p>
        )}
      </div>
    </div>
  );
}
