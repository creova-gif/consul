'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';


export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');
  const [message, setMessage] = useState('');

  useEffect(() => {
    (async () => {
      const res = await apiFetch(`/api/v1/invites/${token}/accept`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setState('done');
        setMessage(`Welcome to ${data.org?.name || 'the organization'} — role: ${data.role}`);
        setTimeout(() => router.push('/dashboard'), 1500);
      } else {
        setState('error');
        setMessage(data.error || 'Invite could not be accepted');
      }
    })();
  }, [token, router]);

  return (
    <div className="min-h-screen bg-consul-void flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-xl border border-consul-hairline bg-consul-panel p-8 text-center space-y-4">
        {state === 'working' && (
          <>
            <ConsulIcon name="loader" className="w-8 h-8 animate-spin text-consul-agent mx-auto" />
            <p className="text-sm text-consul-secondary">Accepting invite…</p>
          </>
        )}
        {state === 'done' && (
          <>
            <ConsulIcon name="check-circle" className="w-8 h-8 text-consul-settled-text mx-auto" />
            <p className="text-sm text-consul-ink font-medium">{message}</p>
            <p className="text-xs text-consul-secondary">Redirecting to dashboard…</p>
          </>
        )}
        {state === 'error' && (
          <>
            <ConsulIcon name="x-circle" className="w-8 h-8 text-consul-rejected-text mx-auto" />
            <p className="text-sm text-consul-ink font-medium">Invite failed</p>
            <p className="text-xs text-consul-secondary">{message}</p>
            <button onClick={() => router.push('/dashboard/orgs')} className="text-xs text-consul-agent hover:underline">
              Go to organizations
            </button>
          </>
        )}
      </div>
    </div>
  );
}
