'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ConsulIcon, { type ConsulIconName } from './cds/Icon';
import SettingsModal from './SettingsModal';
import Countersign from './brand/Countersign';
import { apiFetch } from '../utils/api';

type SidebarPrincipal = {
  kind: 'user' | 'service' | 'anonymous';
  name?: string;
  email?: string;
  role?: string;
  orgId?: string;
} | null;

export default function AppSidebar() {
  const pathname = usePathname();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [principal, setPrincipal] = useState<SidebarPrincipal>(null);
  const [authMode, setAuthMode] = useState<'accounts' | 'solo' | null>(null);
  const [orgName, setOrgName] = useState<string | null>(null);
  const [aiProvider, setAiProvider] = useState<string | null>(null);
  const [apiOffline, setApiOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const refreshPending = React.useCallback(() => {
    apiFetch('/api/v1/orchestrator/vault/pending')
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setPendingCount(Array.isArray(data.pendingActions) ? data.pendingActions.length : 0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    refreshPending();
    apiFetch('/api/v1/auth/me')
      .then(async (res) => {
        if (!res.ok || !alive) return;
        const data = await res.json();
        if (alive) {
          setPrincipal(data.principal ?? null);
          setAuthMode(data.authMode ?? null);
        }
      })
      .catch(() => {});
    apiFetch('/api/v1/orgs')
      .then(async (res) => {
        if (!res.ok || !alive) return;
        const data = await res.json();
        const first = (data.orgs || [])[0];
        if (alive && first?.name) setOrgName(first.name);
      })
      .catch(() => {});
    apiFetch('/health')
      .then(async (res) => {
        if (!res.ok) { if (alive) setApiOffline(true); return; }
        const data = await res.json();
        if (alive && data.activeAIProvider) setAiProvider(String(data.activeAIProvider).toUpperCase());
      })
      .catch(() => { if (alive) setApiOffline(true); });
    return () => { alive = false; };
  }, [refreshPending]);

  // Re-check the approval queue whenever the user navigates — signatures
  // resolve on other pages, so the count should never go stale.
  useEffect(() => {
    refreshPending();
  }, [pathname, refreshPending]);

  const primaryItems: { name: string; path: string; icon: string; tag?: string; badge?: number }[] = [
    { name: 'Dashboard', path: '/dashboard', icon: 'overview' },
    { name: 'Executive Suite', path: '/dashboard/cofounder', icon: 'cofounder', tag: 'AI' },
    { name: 'Workforce Studio', path: '/dashboard/workforce', icon: 'workforce', tag: 'DAG' },
    { name: 'Sessions', path: '/dashboard/sessions', icon: 'sessions', tag: 'LIVE' },
    { name: 'Organizations', path: '/dashboard/orgs', icon: 'orgs' },
    { name: 'Dual-Sig Vault', path: '/dashboard/vault', icon: 'vault', badge: pendingCount },
  ];

  const navigationGroups = [
    {
      group: 'Venture Ops',
      items: [
        { name: 'Venture Intel', path: '/dashboard/intel', icon: 'intel', tag: 'MOAT' },
        { name: 'Validation & PMF', path: '/dashboard/validation', icon: 'validation' },
        { name: 'Treasury & Covenants', path: '/dashboard/covenants', icon: 'covenants' },
        { name: 'Connected Rails', path: '/dashboard/integrations', icon: 'integrations' },
        { name: 'Decision Records', path: '/dashboard/decisions', icon: 'decisions', tag: 'ADR' },
        { name: 'Goals', path: '/dashboard/goals', icon: 'goals', tag: 'OKR' },
        { name: 'Risks', path: '/dashboard/risks', icon: 'risks', tag: 'REG' },
      ],
    },
    {
      group: 'Records & Capital',
      items: [
        { name: 'Meetings', path: '/dashboard/meetings', icon: 'meetings' },
        { name: 'Documents', path: '/dashboard/documents', icon: 'documents', tag: 'KB' },
        { name: 'Research', path: '/dashboard/research', icon: 'research' },
        { name: 'Memory Explorer', path: '/dashboard/memory', icon: 'memory', tag: 'Brain' },
        { name: 'Finance', path: '/dashboard/finance', icon: 'finance' },
        { name: 'Pipeline', path: '/dashboard/pipeline', icon: 'pipeline', tag: 'FUND' },
        { name: 'Data Room & Deck', path: '/dashboard/dataroom', icon: 'dataroom' },
        { name: 'Cap Table Dilution', path: '/dashboard/captable', icon: 'captable' },
        { name: 'Billing', path: '/dashboard/billing', icon: 'billing' },
      ],
    },
  ];

  const isItemActive = (path: string) =>
    path === '/dashboard' ? pathname === '/dashboard' : pathname === path || pathname.startsWith(`${path}/`);

  const groupHasActive = (group: { items: { path: string }[] }) =>
    group.items.some((item) => isItemActive(item.path));

  const isGroupOpen = (group: { group: string; items: { path: string }[] }) =>
    openGroups[group.group] ?? groupHasActive(group);

  return (
    <>
      <aside className="w-64 bg-consul-ground border-r border-consul-hairline flex flex-col justify-between shrink-0 h-screen sticky top-0 z-40 select-none">
        {/* Top: Logo & workspace link */}
        <div>
          <div className="p-4 border-b border-consul-hairline">
            <Link href="/dashboard" className="flex items-center gap-2.5 px-2 py-1">
              <Countersign size={26} />
              <div className="flex flex-col">
                <span className="font-display font-extrabold text-base text-consul-ink">
                  Consul
                </span>
                <span className="text-[12px] text-consul-muted font-mono -mt-0.5">Sovereign Founder OS</span>
              </div>
            </Link>

            <Link
              href="/dashboard/orgs"
              className="mt-3 bg-consul-void/80 border border-consul-hairline rounded-xl p-2.5 flex items-center justify-between hover:border-consul-muted transition"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-consul-attested" />
                <div className="text-left">
                  <div className="text-xs font-bold text-consul-ink truncate max-w-[180px]">
                    {orgName ?? 'Organizations'}
                  </div>
                  <div className="text-[12px] font-mono text-consul-secondary">
                    {authMode === 'accounts' ? 'Signed in' : 'Solo mode'}
                  </div>
                </div>
              </div>
              <ConsulIcon name="chevron-down" className="w-3.5 h-3.5 text-consul-muted" />
            </Link>
          </div>

          {/* Navigation Links — primary surfaces stay visible; the long tail
              collapses into groups so the shell reads like an inbox, not a sitemap. */}
          <div className="px-3 py-4 space-y-1 overflow-y-auto max-h-[calc(100vh-280px)]">
            {primaryItems.map((item) => {
              const isActive = isItemActive(item.path);
              const iconName = item.icon as ConsulIconName;
              const badge = item.badge ?? 0;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-all duration-150 ${
                    isActive
                      ? 'bg-consul-panel border border-consul-hairline text-consul-ink font-semibold shadow-[inset_2px_0_0_0_var(--consul-attested)]'
                      : 'text-consul-secondary hover:text-consul-ink hover:bg-consul-panel/40 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ConsulIcon name={iconName} className={`w-4 h-4 ${isActive ? 'text-consul-ink' : 'text-consul-muted'}`} />
                    <span>{item.name}</span>
                  </div>
                  {badge > 0 ? (
                    <span className="px-1.5 py-0.5 rounded bg-consul-pending/15 text-consul-pending-text border border-consul-pending/40 text-[12px] font-mono">
                      {badge} TO SIGN
                    </span>
                  ) : item.tag ? (
                    <span className="px-1.5 py-0.5 rounded bg-consul-raised text-consul-secondary border border-consul-hairline text-[12px] font-mono">
                      {item.tag}
                    </span>
                  ) : null}
                </Link>
              );
            })}

            <div className="pt-3 space-y-1">
              {navigationGroups.map((group) => {
                const open = isGroupOpen(group);
                return (
                  <div key={group.group}>
                    <button
                      onClick={() => setOpenGroups((prev) => ({ ...prev, [group.group]: !open }))}
                      className="w-full px-3 py-1.5 text-[12px] font-bold uppercase tracking-wider text-consul-muted font-mono flex items-center justify-between hover:text-consul-secondary transition"
                      aria-expanded={open}
                    >
                      <span>{group.group}</span>
                      <ConsulIcon
                        name="chevron-down"
                        className={`w-3.5 h-3.5 transition-transform ${open ? '' : '-rotate-90'}`}
                      />
                    </button>
                    {open && (
                      <div className="space-y-0.5 pt-1">
                        {group.items.map((item) => {
                          const isActive = isItemActive(item.path);
                          const iconName = item.icon as ConsulIconName;
                          return (
                            <Link
                              key={item.path}
                              href={item.path}
                              className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-all duration-150 ${
                                isActive
                                  ? 'bg-consul-panel border border-consul-hairline text-consul-ink font-semibold shadow-[inset_2px_0_0_0_var(--consul-attested)]'
                                  : 'text-consul-secondary hover:text-consul-ink hover:bg-consul-panel/40 border border-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <ConsulIcon name={iconName} className={`w-4 h-4 ${isActive ? 'text-consul-ink' : 'text-consul-muted'}`} />
                                <span>{item.name}</span>
                              </div>
                              {item.tag && (
                                <span className="px-1.5 py-0.5 rounded bg-consul-raised text-consul-secondary border border-consul-hairline text-[12px] font-mono">
                                  {item.tag}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom area: runtime status & user profile */}
        <div className="p-3 border-t border-consul-hairline space-y-3 bg-consul-void">
          {/* Live runtime status — real provider resolution, not marketing copy */}
          <div className="p-3 rounded-xl bg-consul-panel/80 border border-consul-hairline space-y-1">
            <div className="flex items-center justify-between text-[12px] font-bold text-consul-secondary">
              <span className="flex items-center gap-1.5 text-consul-secondary">
                <ConsulIcon name="runtime" className="w-3.5 h-3.5" /> Runtime
              </span>
              {apiOffline ? (
                <span className="cds-tag cds-tag--neutral">API OFFLINE</span>
              ) : aiProvider && (
                <span className={`text-[12px] font-mono ${aiProvider === 'SIMULATION' ? 'text-consul-pending-text' : 'text-consul-settled-text'}`}>
                  {aiProvider}
                </span>
              )}
            </div>
            <p className="text-[12px] text-consul-muted leading-snug">
              {apiOffline
                ? 'Consul API is not responding — status unknown.'
                : aiProvider === 'SIMULATION'
                ? 'Agents are simulating — add a BYOK key in Settings to go live.'
                : aiProvider
                  ? `Agents resolve through ${aiProvider}.`
                  : 'Checking provider status…'}
            </p>
          </div>

          <div className="px-2 font-mono text-[12px] text-consul-muted leading-relaxed">
            <div>AUTH: {(authMode ?? 'solo').toUpperCase()}</div>
            <div>IDENTITY: {(principal?.kind ?? 'anonymous').toUpperCase()}</div>
          </div>
          {/* User Profile Pill — only rendered for an authenticated principal */}
          {(!principal || principal.kind === 'anonymous') && (
            <div className="p-2 rounded-xl bg-consul-panel border border-consul-hairline flex items-center justify-between">
              <div className="text-[12px] text-consul-muted font-mono px-1">No active session</div>
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="p-1.5 rounded-lg text-consul-muted hover:text-consul-ink hover:bg-consul-raised transition"
                title="Open Settings"
              >
                <ConsulIcon name="settings" className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {principal && principal.kind !== 'anonymous' && (
            <div className="p-2 rounded-xl bg-consul-panel border border-consul-hairline flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-consul-raised border border-consul-hairline flex items-center justify-center text-consul-ink font-bold text-xs">
                  {(principal.name ?? principal.email ?? 'SVC')
                    .split(/\s+/)
                    .map(w => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-consul-ink">
                    {principal.name ?? (principal.kind === 'service' ? 'API Service' : principal.email)}
                  </div>
                  <div className="text-[12px] text-consul-muted font-mono">
                    {principal.role ?? principal.kind}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsSettingsOpen(true)}
                className="p-1.5 rounded-lg text-consul-muted hover:text-consul-ink hover:bg-consul-raised transition"
                title="Open Settings"
              >
                <ConsulIcon name="settings" className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}
