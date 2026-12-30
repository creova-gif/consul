'use client';

import React, { useEffect, useState } from 'react';
import ConsulIcon from './cds/Icon';
import CommandPalette from './CommandPalette';
import SettingsModal from './SettingsModal';
import { apiFetch } from '../utils/api';

export default function AppTopBar() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  // Runtime truth comes from /health — the same source the sidebar reports.
  const [provider, setProvider] = useState<'loading' | 'simulation' | 'offline' | string>('loading');

  useEffect(() => {
    let alive = true;
    apiFetch('/health')
      .then(async (res) => {
        if (!res.ok || !alive) { if (alive) setProvider('offline'); return; }
        const data = await res.json();
        const p = String(data.activeAIProvider || 'simulation').toUpperCase();
        if (alive) setProvider(p === 'SIMULATION' ? 'simulation' : p);
      })
      .catch(() => { if (alive) setProvider('offline'); });
    return () => { alive = false; };
  }, []);

  return (
    <>
      <header className="h-16 border-b border-consul-hairline bg-consul-void sticky top-0 z-30 px-6 flex items-center justify-between">
        {/* Left: command palette trigger */}
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <CommandPalette />
        </div>

        {/* Right: Telemetry & Controls */}
        <div className="flex items-center gap-3 text-xs">
          {provider === 'loading' ? null : provider === 'simulation' ? (
            <span className="cds-tag cds-tag--simulated">SIMULATED</span>
          ) : provider === 'offline' ? (
            <span className="cds-tag cds-tag--neutral">API OFFLINE</span>
          ) : (
            <span className="cds-tag cds-tag--neutral">{provider}</span>
          )}

          {/* SDG Verified Chip */}
          <span className="hidden lg:flex px-2.5 py-1 rounded-full bg-consul-raised/60 text-consul-secondary border border-consul-hairline items-center gap-1.5 font-mono text-[12px]">
            <ConsulIcon name="check-circle" className="w-3.5 h-3.5" /> SDG 8 Living Wage
          </span>

          {/* Settings Trigger */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink transition"
            title="Consul Developer Settings"
            aria-label="Open settings"
          >
            <ConsulIcon name="settings" className="w-4 h-4" />
          </button>
        </div>
      </header>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}
