'use client';

import React, { useState } from 'react';
import {
  Bell,
  Search,
  Sparkles,
  CheckCircle2,
  Sliders,
  Settings,
  ShieldCheck,
  Calendar,
  Command
} from 'lucide-react';
import CommandPalette from './CommandPalette';
import SettingsModal from './SettingsModal';

export default function AppTopBar() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <>
      <header className="h-16 border-b border-slate-800/80 bg-[#08090d]/80 backdrop-blur-md sticky top-0 z-30 px-6 flex items-center justify-between">
        {/* Left: Search Bar & Command Palette trigger (Samples 1 & 4) */}
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <CommandPalette />
        </div>

        {/* Right: Telemetry & Controls */}
        <div className="flex items-center gap-3 text-xs">
          {/* SDG Verified Chip */}
          <span className="hidden lg:flex px-2.5 py-1 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 items-center gap-1.5 font-mono text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5" /> UN SDG 8 Living Wage
          </span>

          {/* Heartbeat notification indicator (Sample 1) */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition relative"
            title="System Heartbeat"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          </button>

          {/* Settings Trigger */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition"
            title="Consul Developer Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}
