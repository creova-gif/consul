'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  CalendarDays,
  FileText,
  Telescope,
  TrendingUp,
  CreditCard,
  UserCheck,
  Target,
  ShieldAlert,
  BrainCircuit,
  Layers,
  PieChart,
  Lock,
  ChevronDown,
  Sparkles,
  Settings,
  CheckCircle2,
  Database,
  Scale,
  MessagesSquare,
  Building2,
  FlaskConical
} from 'lucide-react';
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

  useEffect(() => {
    let alive = true;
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
  }, []);

  const navigationGroups = [
    {
      group: 'Platform',
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Executive Suite', path: '/dashboard/cofounder', icon: UserCheck, tag: 'AI' },
        { name: 'Workforce Studio', path: '/dashboard/workforce', icon: BrainCircuit, tag: 'DAG' },
        { name: 'Sessions', path: '/dashboard/sessions', icon: MessagesSquare, tag: 'LIVE' },
        { name: 'Organizations', path: '/dashboard/orgs', icon: Building2 },
      ],
    },
    {
      group: 'Venture Ops',
      items: [
        { name: 'Venture Intel', path: '/dashboard/intel', icon: FlaskConical, tag: 'MOAT' },
        { name: 'Validation & PMF', path: '/dashboard/validation', icon: Target },
        { name: 'Treasury & Covenants', path: '/dashboard/covenants', icon: ShieldAlert },
        { name: 'Connected Rails', path: '/dashboard/integrations', icon: Layers },
        { name: 'Decision Records', path: '/dashboard/decisions', icon: Scale, tag: 'ADR' },
        { name: 'Goals', path: '/dashboard/goals', icon: CheckCircle2, tag: 'OKR' },
        { name: 'Risks', path: '/dashboard/risks', icon: ShieldAlert, tag: 'REG' },
      ],
    },
    {
      group: 'Records & Finance',
      items: [
        { name: 'Meetings', path: '/dashboard/meetings', icon: CalendarDays },
        { name: 'Documents', path: '/dashboard/documents', icon: FileText, tag: 'KB' },
        { name: 'Research', path: '/dashboard/research', icon: Telescope },
        { name: 'Memory Explorer', path: '/dashboard/memory', icon: Database, tag: 'Brain' },
        { name: 'Finance', path: '/dashboard/finance', icon: TrendingUp },
        { name: 'Pipeline', path: '/dashboard/pipeline', icon: TrendingUp, tag: 'FUND' },
        { name: 'Billing', path: '/dashboard/billing', icon: CreditCard },
      ],
    },
    {
      group: 'Venture Tools',
      items: [
        { name: 'Data Room & Deck', path: '/dashboard/dataroom', icon: FileText },
        { name: 'Cap Table Dilution', path: '/dashboard/captable', icon: PieChart },
        { name: 'Dual-Sig Vault', path: '/dashboard/vault', icon: Lock },
      ],
    },
  ];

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
              <ChevronDown className="w-3.5 h-3.5 text-consul-muted" />
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="px-3 py-4 space-y-6 overflow-y-auto max-h-[calc(100vh-280px)]">
            {navigationGroups.map((group) => (
              <div key={group.group} className="space-y-1">
                <div className="px-3 text-[12px] font-bold uppercase tracking-wider text-consul-muted font-mono">
                  {group.group}
                </div>
                <div className="space-y-0.5 pt-1">
                  {group.items.map((item) => {
                    const isActive = item.path === '/dashboard'
                      ? pathname === '/dashboard'
                      : pathname === item.path || pathname.startsWith(`${item.path}/`);
                    const Icon = item.icon;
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
                          <Icon className={`w-4 h-4 ${isActive ? 'text-consul-ink' : 'text-consul-muted'}`} />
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
              </div>
            ))}
          </div>
        </div>

        {/* Bottom area: runtime status & user profile */}
        <div className="p-3 border-t border-consul-hairline space-y-3 bg-consul-void">
          {/* Live runtime status — real provider resolution, not marketing copy */}
          <div className="p-3 rounded-xl bg-consul-panel/80 border border-consul-hairline space-y-1">
            <div className="flex items-center justify-between text-[12px] font-bold text-consul-secondary">
              <span className="flex items-center gap-1.5 text-consul-secondary">
                <Sparkles className="w-3.5 h-3.5" /> Runtime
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
                <Settings className="w-3.5 h-3.5" />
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
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}
