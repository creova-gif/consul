'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  UserCheck,
  Target,
  ShieldAlert,
  BrainCircuit,
  Layers,
  FileText,
  PieChart,
  Lock,
  Cpu,
  ChevronDown,
  Sparkles,
  Settings,
  HelpCircle,
  ExternalLink,
  CheckCircle2,
  Sliders,
  DollarSign,
  Database,
  Scale
} from 'lucide-react';
import SettingsModal from './SettingsModal';
import Countersign from './brand/Countersign';

export default function AppSidebar() {
  const pathname = usePathname();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const navigationGroups = [
    {
      group: 'Platform',
      items: [
        { name: 'Dashboard', path: '/', icon: LayoutDashboard },
        { name: 'Executive Suite', path: '/dashboard/cofounder', icon: UserCheck, tag: 'AI' },
        { name: 'Validation & PMF', path: '/dashboard/validation', icon: Target },
        { name: 'Treasury & Covenants', path: '/dashboard/covenants', icon: ShieldAlert, badge: 'Solvent' },
        { name: 'Workforce Studio', path: '/dashboard/workforce', icon: BrainCircuit, tag: 'DAG' },
        { name: 'Connected Rails', path: '/dashboard/integrations', icon: Layers },
        { name: 'Memory Explorer', path: '/dashboard/memory', icon: Database, tag: 'Brain' },
        { name: 'Decision Records', path: '/dashboard/decisions', icon: Scale, tag: 'ADR' },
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
        {/* Top: Logo & Workspace Switcher (Sample 4 Matching) */}
        <div>
          <div className="p-4 border-b border-consul-hairline">
            <Link href="/" className="flex items-center gap-2.5 px-2 py-1">
              <Countersign size={26} />
              <div className="flex flex-col">
                <span className="font-extrabold text-base tracking-tight text-consul-ink">
                  Consul
                </span>
                <span className="text-[10px] text-consul-muted font-mono -mt-0.5">Sovereign Founder OS</span>
              </div>
            </Link>

            {/* Workspace Selector Button (Efferd Style) */}
            <div className="mt-3 bg-consul-void/80 border border-consul-hairline rounded-xl p-2.5 flex items-center justify-between hover:border-consul-muted cursor-pointer transition">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-consul-settled shadow-sm shadow-consul-settled/50" />
                <div className="text-left">
                  <div className="text-xs font-bold text-consul-ink tracking-tight">Acme Studio</div>
                  <div className="text-[10px] font-mono text-consul-attested">Founder Mode</div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-consul-muted" />
            </div>
          </div>

          {/* Navigation Links (Sample 4 Format) */}
          <div className="px-3 py-4 space-y-6 overflow-y-auto max-h-[calc(100vh-280px)]">
            {navigationGroups.map((group) => (
              <div key={group.group} className="space-y-1">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-consul-muted font-mono">
                  {group.group}
                </div>
                <div className="space-y-0.5 pt-1">
                  {group.items.map((item) => {
                    const isActive = pathname === item.path;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-all duration-150 ${
                          isActive
                            ? 'bg-consul-panel border border-consul-hairline text-consul-ink shadow-inner font-semibold'
                            : 'text-consul-secondary hover:text-consul-ink hover:bg-consul-panel/40 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-consul-attested' : 'text-consul-muted'}`} />
                          <span>{item.name}</span>
                        </div>
                        {item.tag && (
                          <span className="px-1.5 py-0.2 rounded bg-consul-attested/10 text-consul-attested border border-consul-attested/40 text-[9px] font-mono">
                            {item.tag}
                          </span>
                        )}
                        {item.badge && (
                          <span className="px-1.5 py-0.2 rounded bg-consul-settled/10 text-consul-settled border border-consul-settled/40 text-[9px] font-mono">
                            {item.badge}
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

        {/* Bottom Area: Update Card & User Profile (Sample 4) */}
        <div className="p-3 border-t border-consul-hairline space-y-3 bg-consul-void">
          {/* Sovereign Local-First Card */}
          <div className="p-3 rounded-xl bg-consul-panel/80 border border-consul-hairline space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-consul-secondary">
              <span className="flex items-center gap-1.5 text-consul-attested">
                <Sparkles className="w-3.5 h-3.5" /> What's New
              </span>
              <span className="text-[9px] text-consul-settled font-mono">v1.2</span>
            </div>
            <p className="text-[10px] text-consul-muted leading-tight">
              Obsidian Neo-SaaS layout active with live DAG canvas.
            </p>
          </div>

          {/* User Profile Pill (Sample 4 Bottom Widget) */}
          <div className="p-2 rounded-xl bg-consul-panel border border-consul-hairline flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-consul-agent flex items-center justify-center text-consul-ink font-bold text-xs shadow-inner">
                JM
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-consul-ink tracking-tight">Justin M.</div>
                <div className="text-[10px] text-consul-muted font-mono">Solo Founder</div>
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
        </div>
      </aside>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}
