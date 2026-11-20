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
      <header className="h-16 border-b border-consul-hairline bg-consul-void/80 backdrop-blur-md sticky top-0 z-30 px-6 flex items-center justify-between">
        {/* Left: Search Bar & Command Palette trigger (Samples 1 & 4) */}
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <CommandPalette />
        </div>

        {/* Right: Telemetry & Controls */}
        <div className="flex items-center gap-3 text-xs">
          {/* SDG Verified Chip */}
          <span className="hidden lg:flex px-2.5 py-1 rounded-full bg-consul-settled/10 text-consul-settled border border-consul-settled/40 items-center gap-1.5 font-mono text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5" /> UN SDG 8 Living Wage
          </span>

          {/* Heartbeat notification indicator (Sample 1) */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink transition relative"
            title="System Heartbeat"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-consul-attested animate-pulse" />
          </button>

          {/* Settings Trigger */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink transition"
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
