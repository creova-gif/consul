'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface Org { id: string; name: string; slug: string | null; role?: string; createdAt: string }
interface Member { userId: string; role: string; createdAt: string }
interface Invite { token: string; email: string; role: string; expiresAt: string; acceptedAt: string | null }

const ROLE_HUE: Record<string, string> = {
  OWNER: 'cds-tag--attested',
  ADMIN: 'cds-tag--pending',
  APPROVER: 'cds-tag--agent',
  CONTRIBUTOR: 'cds-tag--neutral',
  OBSERVER: 'cds-tag--simulated',
};

export default function OrgsPage() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [orgName, setOrgName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('CONTRIBUTOR');
  const [lastInvite, setLastInvite] = useState<string | null>(null);
  const [acceptToken, setAcceptToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOrgs = async () => {
    try {
      const res = await apiFetch('/api/v1/orgs');
      const data = await res.json();
      if (res.ok) setOrgs(data.orgs || []);
      else setError(data.error || 'Failed to load orgs');
    } catch (e: any) { setError(e.message); }
  };

  const loadDetail = async (orgId: string) => {
    try {
      const res = await apiFetch(`/api/v1/orgs/${orgId}`);
      const data = await res.json();
      if (res.ok) { setMembers(data.members || []); setSelected(orgId); }
    } catch { /* detail is best-effort */ }
    try {
      const res = await apiFetch(`/api/v1/orgs/${orgId}/invites`);
      const data = await res.json();
      if (res.ok) setInvites(data.invites || []);
    } catch { setInvites([]); }
  };

  useEffect(() => { void loadOrgs(); }, []);

  const createOrg = async () => {
    if (!orgName.trim() || busy) return;
    setBusy(true); setError(null);
    try {
      const res = await apiFetch('/api/v1/orgs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: orgName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setOrgName(''); setNotice(`Organization "${data.org.name}" created — you're OWNER.`);
      await loadOrgs();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const sendInvite = async () => {
    if (!selected || !inviteEmail.trim() || busy) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      const res = await apiFetch(`/api/v1/orgs/${selected}/invites`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Invite failed (${res.status})`);
      setLastInvite(`${data.invite.token} — share with ${data.invite.email} (expires ${new Date(data.invite.expiresAt).toLocaleDateString()})`);
      setInviteEmail('');
      await loadDetail(selected);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const acceptInvite = async () => {
    const token = acceptToken.trim();
    if (!token || busy) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      const res = await apiFetch(`/api/v1/invites/${token}/accept`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Accept failed (${res.status})`);
      setNotice(`Joined "${data.org?.name}" as ${data.role}.`);
      setAcceptToken('');
      await loadOrgs();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Organizations</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Workspaces your team shares — sessions, memory, and agent runs stay inside the org boundary.
        </p>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}
      {notice && <div className="cds-tag cds-tag--settled text-[12px] border rounded-lg px-3 py-2">{notice}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create + accept */}
        <div className="space-y-4">
          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-consul-ink">New organization</div>
            <div className="flex gap-2">
              <input value={orgName} onChange={e => setOrgName(e.target.value)} onKeyDown={e => e.key === 'Enter' && void createOrg()}
                placeholder="e.g. Acme Ventures"
                className="flex-1 bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested" />
              <Button variant="primary" size="sm" onClick={() => void createOrg()} disabled={busy || !orgName.trim()}>
                {busy ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="building2" className="w-3.5 h-3.5" />} Create
              </Button>
            </div>
          </div>

          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-consul-ink">Accept an invite</div>
            <div className="flex gap-2">
              <input value={acceptToken} onChange={e => setAcceptToken(e.target.value)} onKeyDown={e => e.key === 'Enter' && void acceptInvite()}
                placeholder="Paste invite token (inv_…)"
                className="flex-1 bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm font-mono text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested" />
              <Button variant="primary" size="sm" onClick={() => void acceptInvite()} disabled={busy || !acceptToken.trim()}>
                Accept
              </Button>
            </div>
          </div>
        </div>

        {/* Org list + detail */}
        <div className="space-y-4">
          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl divide-y divide-consul-hairline">
            {orgs.length === 0 && <div className="p-6 text-sm text-consul-secondary text-center">No organizations — sign in and create one.</div>}
            {orgs.map(o => (
              <button key={o.id} onClick={() => void loadDetail(o.id)}
                className={`w-full text-left px-4 py-3 flex items-center justify-between hover:bg-consul-raised/40 transition ${selected === o.id ? 'bg-consul-raised/30' : ''}`}>
                <div>
                  <div className="text-sm font-semibold text-consul-ink">{o.name}</div>
                  <div className="text-[12px] font-mono text-consul-secondary">{o.id}{o.slug ? ` · ${o.slug}` : ''}</div>
                </div>
                {o.role && <span className={`cds-tag ${ROLE_HUE[o.role] || 'cds-tag--neutral'} text-[12px] font-mono px-2 py-0.5 rounded border`}>{o.role}</span>}
              </button>
            ))}
          </div>

          {selected && (
            <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-4">
              <div>
                <div className="text-xs font-bold text-consul-ink mb-2">Members</div>
                <div className="space-y-1.5">
                  {members.map(m => (
                    <div key={m.userId} className="flex items-center justify-between text-[12px] font-mono">
                      <span className="text-consul-ink">{m.userId}</span>
                      <span className={`cds-tag ${ROLE_HUE[m.role] || 'cds-tag--neutral'} text-[12px] px-1.5 py-0.5 rounded border`}>{m.role}</span>
                    </div>
                  ))}
                  {members.length === 0 && <div className="text-[12px] text-consul-muted">No members visible.</div>}
                </div>
              </div>

              <div className="border-t border-consul-hairline pt-3 space-y-2">
                <div className="text-xs font-bold text-consul-ink">Invite teammate</div>
                <div className="flex gap-2">
                  <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="teammate@company.com"
                    className="flex-1 bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested" />
                  <select value={inviteRole} onChange={e => setInviteRole(e.target.value)}
                    className="bg-consul-void border border-consul-hairline rounded-xl px-2 py-2 text-xs font-mono text-consul-ink">
                    {['CONTRIBUTOR', 'OBSERVER', 'APPROVER', 'ADMIN'].map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <Button variant="primary" size="sm" onClick={() => void sendInvite()} disabled={busy || !inviteEmail.trim()}>
                    <ConsulIcon name="user-plus" className="w-3.5 h-3.5" /> Invite
                  </Button>
                </div>
                {lastInvite && (
                  <div className="text-[12px] font-mono text-consul-secondary bg-consul-void rounded-lg px-2 py-1.5 break-all">
                    <ConsulIcon name="mail" className="w-3 h-3 inline mr-1" />{lastInvite}
                  </div>
                )}
                {invites.filter(i => !i.acceptedAt).length > 0 && (
                  <div className="text-[12px] font-mono text-consul-muted">
                    Pending: {invites.filter(i => !i.acceptedAt).map(i => i.email).join(', ')}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
