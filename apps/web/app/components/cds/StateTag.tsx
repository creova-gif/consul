import React from 'react';

export type TagState =
  | 'pending' | 'attested' | 'settled' | 'rejected' | 'simulated' | 'neutral' | 'agent';

export default function StateTag({ state, label }: { state: TagState; label?: string }) {
  return <span className={`cds-tag cds-tag--${state}`}>{label ?? state}</span>;
}
