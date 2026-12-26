import React from 'react';
import type { TagState } from './StateTag';

// Board 08: stat tiles = mono caps label (state-hue when it is a state
// count) + large mono count + optional provenance line.
export default function StatTile({
  label,
  value,
  state,
  provenance,
}: {
  label: string;
  value: string | number;
  state?: TagState;
  provenance?: string;
}) {
  const hue = state && state !== 'neutral' && state !== 'simulated' ? `text-consul-${state}` : 'text-consul-secondary';
  return (
    <div className="bg-consul-panel border border-consul-hairline p-4 rounded-xl">
      <div className={`text-[12px] font-mono font-semibold uppercase tracking-widest ${hue}`}>{label}</div>
      <div className="text-2xl font-mono font-bold text-consul-ink mt-1">{value}</div>
      {provenance && <div className="text-[12px] font-mono text-consul-muted mt-1">{provenance}</div>}
    </div>
  );
}
