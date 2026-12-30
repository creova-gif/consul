'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';


interface Covenant {
  id: string;
  type?: string;
  name?: string;
  threshold?: string;
  current?: string;
  status?: string;
  [key: string]: unknown;
}

export default function CovenantsPage() {
  const [covenants, setCovenants] = useState<(Covenant & { simulated?: boolean })[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/venture/covenant')
      .then(async res => {
        if (!res.ok) throw new Error(`Venture API ${res.status}`);
        const data = await res.json();
        if (alive) setCovenants(data.entities.map((e: any) => ({ ...e.payload, simulated: e.source === 'seed' })));
      })
      .catch(err => alive && setLoadError(err.message || 'Failed to load covenants'))
      .finally(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, []);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-consul-hairline">
        <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
          <ConsulIcon name="landmark" className="w-6 h-6 text-consul-agent" /> Venture Covenants
        </h1>
        <p className="text-consul-secondary text-xs sm:text-sm mt-1">
          Covenant terms and live telemetry for your venture record. Covenants are written through the
          venture API or agent runs — nothing here is fabricated.
        </p>
      </div>

      {loadError && (
        <div className="cds-tag cds-tag--rejected rounded-xl border px-4 py-3 text-xs font-mono">
          Covenant store unreachable: {loadError}
        </div>
      )}

      {loaded && !loadError && covenants.length === 0 && (
        <div className="bg-consul-panel/60 border border-consul-hairline border-dashed rounded-2xl p-10 text-center space-y-2">
          <ConsulIcon name="shield-check" className="w-8 h-8 text-consul-muted mx-auto" />
          <p className="text-sm font-semibold text-consul-ink">No covenants on record</p>
          <p className="text-xs text-consul-secondary max-w-md mx-auto">
            Covenants appear here when they are written to the venture store — via
            {' '}<code className="font-mono">PUT /api/v1/venture/covenant/:id</code> or an agent run.
            The sample workspace (onboarding → load sample data) includes example covenants if you
            want to see the shape.
          </p>
        </div>
      )}

      {covenants.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {covenants.map(cov => (
            <div key={cov.id} className="bg-consul-void p-4 rounded-xl border border-consul-hairline space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-mono px-2 py-0.5 rounded bg-consul-panel text-consul-secondary border border-consul-hairline">
                  {cov.type || 'COVENANT'}
                </span>
                <span className="flex items-center gap-1.5">
                  {cov.simulated && (
                    <span className="cds-tag cds-tag--simulated text-[12px] font-mono px-1.5 py-0.5">SEED</span>
                  )}
                  <span className={`cds-tag ${cov.status === 'ACTIVE' || cov.status === 'MET' ? 'cds-tag--settled' : 'cds-tag--neutral'} text-[12px] font-bold px-2 py-0.5`}>
                    {String(cov.status || 'UNKNOWN')}
                  </span>
                </span>
              </div>
              <div className="text-xs font-bold text-consul-ink">{cov.name || cov.id}</div>
              {cov.threshold != null && (
                <div className="text-[12px] text-consul-secondary">
                  <span className="text-consul-muted">Requirement: </span>{String(cov.threshold)}
                </div>
              )}
              {cov.current != null && (
                <div className="text-[12px] text-consul-settled-text">
                  <span className="text-consul-muted">Telemetry: </span>{String(cov.current)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {covenants.length > 0 && (
        <div className="flex items-center gap-2 text-[12px] font-mono text-consul-muted">
          <ConsulIcon name="file-check2" className="w-3.5 h-3.5" />
          {covenants.filter(c => c.simulated).length} of {covenants.length} rows are sample seeds —
          delete them or load your own via the venture API.
        </div>
      )}
    </div>
  );
}
