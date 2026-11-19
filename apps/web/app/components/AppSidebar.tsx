'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Rocket,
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
      <aside className="w-64 bg-[#0a0c12] border-r border-slate-800/80 flex flex-col justify-between shrink-0 h-screen sticky top-0 z-40 select-none">
        {/* Top: Logo & Workspace Switcher (Sample 4 Matching) */}
        <div>
          <div className="p-4 border-b border-slate-800/60">
            <Link href="/" className="flex items-center gap-2.5 px-2 py-1">
              <span className="p-2 rounded-xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 shadow-sm shadow-cyan-500/20">
                <Rocket className="w-4 h-4 text-cyan-400" />
              </span>
              <div className="flex flex-col">
                <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                  Consul
                </span>
                <span className="text-[10px] text-slate-500 font-mono -mt-0.5">Sovereign Founder OS</span>
              </div>
            </Link>

            {/* Workspace Selector Button (Efferd Style) */}
            <div className="mt-3 bg-slate-950/80 border border-slate-800/80 rounded-xl p-2.5 flex items-center justify-between hover:border-slate-700 cursor-pointer transition">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                <div className="text-left">
                  <div className="text-xs font-bold text-white tracking-tight">Acme Studio</div>
                  <div className="text-[10px] font-mono text-cyan-400">Founder Mode</div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </div>
          </div>

          {/* Navigation Links (Sample 4 Format) */}
          <div className="px-3 py-4 space-y-6 overflow-y-auto max-h-[calc(100vh-280px)]">
            {navigationGroups.map((group) => (
              <div key={group.group} className="space-y-1">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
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
                            ? 'bg-slate-900 border border-slate-800 text-white shadow-inner font-semibold'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                          <span>{item.name}</span>
                        </div>
                        {item.tag && (
                          <span className="px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60 text-[9px] font-mono">
                            {item.tag}
                          </span>
                        )}
                        {item.badge && (
                          <span className="px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/60 text-[9px] font-mono">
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
        <div className="p-3 border-t border-slate-800/80 space-y-3 bg-[#08090d]">
          {/* Sovereign Local-First Card */}
          <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/80 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span className="flex items-center gap-1.5 text-cyan-400">
                <Sparkles className="w-3.5 h-3.5" /> What's New
              </span>
              <span className="text-[9px] text-emerald-400 font-mono">v1.2</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Obsidian Neo-SaaS layout active with live DAG canvas.
            </p>
          </div>

          {/* User Profile Pill (Sample 4 Bottom Widget) */}
          <div className="p-2 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-inner">
                JM
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-white tracking-tight">Justin M.</div>
                <div className="text-[10px] text-slate-400 font-mono">Solo Founder</div>
              </div>
            </div>

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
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
