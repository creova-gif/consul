'use client';

import React, { useCallback, useEffect, useState } from 'react';

import Button from '../../components/cds/Button';
import { apiFetch, apiBaseUrl } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';

interface ByokStatusEntry {
  configured?: boolean;
  masked?: string;
}

interface ConnectorItem {
  id: string;
  configured: boolean;
  description: string;
}

const MODEL_PROVIDERS: { id: string; name: string; hint: string }[] = [
  { id: 'anthropic', name: 'Anthropic Claude', hint: 'claude-* models via Anthropic API' },
  { id: 'openai', name: 'OpenAI', hint: 'GPT models via OpenAI API or compatible endpoint' },
  { id: 'gemini', name: 'Google Gemini', hint: 'Gemini models via AI Studio API key' },
  { id: 'nvidia', name: 'NVIDIA NIM', hint: 'Free-tier hosted open models' },
  { id: 'ollama', name: 'Ollama (local)', hint: 'Runs on your machine — no key, no cost' },
];

const SUBSCRIPTIONS: { id: 'claude' | 'chatgpt'; name: string; hint: string; needsAccountId: boolean; howTo: string }[] = [
  {
    id: 'claude',
    name: 'Claude subscription',
    hint: 'Claude Pro / Max — flat-rate OAuth token, no per-token billing',
    needsAccountId: false,
    howTo: 'Run `claude setup-token` in Claude Code, or paste the OAuth access token from your Claude account credentials.',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT subscription',
    hint: 'ChatGPT Plus / Pro via Codex — flat-rate OAuth token',
    needsAccountId: true,
    howTo: 'Paste the OAuth access token and account ID from your Codex/ChatGPT login (`~/.codex/auth.json`).',
  },
];

const WEBHOOKS = [
  {
    id: 'stripe',
    name: 'Stripe',
    path: '/api/v1/webhooks/stripe',
    description: 'Billing events — subscriptions, invoices, checkout completions.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    path: '/api/v1/webhooks/whatsapp',
    description: 'Inbound founder messages delivered to the agent runtime.',
  },
];

export default function IntegrationsDashboardPage() {
  const [byokStatus, setByokStatus] = useState<Record<string, ByokStatusEntry>>({});
  const [activeProvider, setActiveProvider] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<ConnectorItem[]>([]);
  const [connectorsError, setConnectorsError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [subForm, setSubForm] = useState<{ provider: 'claude' | 'chatgpt'; token: string; accountId: string } | null>(null);
  const [subBusy, setSubBusy] = useState(false);
  const [subMessage, setSubMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/api/v1/orchestrator/byok');
      if (res.ok) {
        const data = await res.json();
        if (data.status) setByokStatus(data.status);
        if (data.activeProvider) setActiveProvider(data.activeProvider);
      }
    } catch {
      /* leave defaults */
    }
    try {
      const res = await apiFetch('/api/v1/intel/connectors');
      if (res.ok) {
        const data = await res.json();
        setConnectors(data.connectors || []);
        setConnectorsError(null);
      } else {
        setConnectorsError(`Connector status unavailable (${res.status})`);
      }
    } catch {
      setConnectorsError('Connector status unavailable — is the API reachable?');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStripeSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await apiFetch('/api/v1/intel/connectors/stripe/sync', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSyncResult(`Sync complete — ${JSON.stringify(data.result ?? data).slice(0, 200)}`);
      } else {
        setSyncResult(`Sync failed: ${data.error || res.status}`);
      }
    } catch {
      setSyncResult('Sync failed — API unreachable');
    } finally {
      setSyncing(false);
    }
  };

  const connectSubscription = async () => {
    if (!subForm) return;
    setSubBusy(true);
    setSubMessage(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: 'local',
          provider: subForm.provider,
          token: subForm.token.trim(),
          accountId: subForm.accountId.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Connect failed (${res.status})`);
      setSubForm(null);
      setSubMessage(`${SUBSCRIPTIONS.find(s => s.id === subForm.provider)?.name} connected.`);
      await load();
    } catch (err: any) {
      setSubMessage(err.message);
    } finally {
      setSubBusy(false);
    }
  };

  const disconnectSubscription = async (provider: 'claude' | 'chatgpt') => {
    setSubBusy(true);
    setSubMessage(null);
    try {
      const res = await apiFetch(`/api/v1/orchestrator/subscription/${provider}?orgId=local`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Disconnect failed (${res.status})`);
      setSubMessage('Subscription disconnected.');
      await load();
    } catch (err: any) {
      setSubMessage(err.message);
    } finally {
      setSubBusy(false);
    }
  };

  const copyWebhook = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    } catch { /* clipboard unavailable */ }
  };

  const configuredCount = MODEL_PROVIDERS.filter(p => byokStatus[p.id]?.configured).length;
  const webhookBase = apiBaseUrl();

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-consul-hairline pb-6">
        <div>
          <div className="flex items-center gap-2 text-consul-agent text-sm font-semibold tracking-wide font-mono uppercase">
            <ConsulIcon name="layers" className="w-4 h-4" />
            Integrations
          </div>
          <h1 className="text-3xl font-extrabold text-consul-ink mt-1">
            Models, connectors & inbound rails
          </h1>
          <p className="text-consul-secondary text-sm mt-1 max-w-2xl">
            Consul is open source — you bring your own model keys, connect your own data sources, and receive webhooks on your own deployment.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-consul-panel border border-consul-hairline rounded-xl px-4 py-3 text-xs">
          <ConsulIcon name="shield" className="w-4 h-4 text-consul-settled-text shrink-0" />
          <div>
            <div className="font-semibold text-consul-ink">Secrets encrypted at rest</div>
            <div className="text-consul-secondary">AES-256-GCM · keys never leave your instance</div>
          </div>
        </div>
      </div>

      {/* Model providers (BYOK) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
              <ConsulIcon name="cpu" className="w-4 h-4" /> Model providers
            </h2>
            <p className="text-xs text-consul-secondary mt-1">
              {configuredCount > 0
                ? `${configuredCount} of ${MODEL_PROVIDERS.length} configured · active: ${activeProvider ?? 'simulation'}`
                : 'No keys configured — agents run in simulation mode until you add one.'}
            </p>
          </div>
          <a href="/dashboard" className="text-xs text-consul-secondary hover:text-consul-ink flex items-center gap-1">
            Manage keys in Settings <ConsulIcon name="arrow-right" className="w-3 h-3" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODEL_PROVIDERS.map(p => {
            const st = byokStatus[p.id];
            const isActive = activeProvider === p.id;
            const configured = !!st?.configured;
            return (
              <div key={p.id} className={`bg-consul-panel border rounded-2xl p-5 flex flex-col gap-3 ${isActive ? 'border-consul-attested' : 'border-consul-hairline'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-consul-ink text-sm">{p.name}</div>
                    <div className="text-xs text-consul-secondary mt-0.5">{p.hint}</div>
                  </div>
                  {isActive && (
                    <span className="cds-tag cds-tag--settled shrink-0">Active</span>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-consul-hairline">
                  {configured ? (
                    <span className="text-xs font-mono text-consul-secondary">{st?.masked ?? '••••'}</span>
                  ) : (
                    <span className="text-xs text-consul-secondary">Not configured</span>
                  )}
                  <a
                    href="/dashboard"
                    className="text-xs font-bold text-consul-attested hover:underline"
                  >
                    {configured ? 'Update' : 'Add key'}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* LLM subscriptions — use your existing Claude/ChatGPT plan */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
            <ConsulIcon name="zap" className="w-4 h-4" /> LLM subscriptions
          </h2>
          <p className="text-xs text-consul-secondary mt-1">
            Already pay for Claude Pro/Max or ChatGPT? Connect the subscription token and agents
            run on your flat-rate plan instead of metered API keys. Tokens are stored encrypted
            (AES-256-GCM) and never displayed again.
          </p>
        </div>

        {subMessage && (
          <div className="text-xs text-consul-secondary bg-consul-panel border border-consul-hairline rounded-xl px-4 py-3">{subMessage}</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SUBSCRIPTIONS.map(s => {
            const st = byokStatus[`${s.id}_subscription`];
            const connected = !!st?.configured;
            const formOpen = subForm?.provider === s.id;
            return (
              <div key={s.id} className="bg-consul-panel border border-consul-hairline rounded-2xl p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-consul-ink text-sm">{s.name}</div>
                    <div className="text-xs text-consul-secondary mt-0.5">{s.hint}</div>
                  </div>
                  <span className={`cds-tag shrink-0 ${connected ? 'cds-tag--settled' : 'cds-tag--neutral'}`}>
                    {connected ? 'Connected' : 'Not connected'}
                  </span>
                </div>

                {connected && !formOpen ? (
                  <div className="pt-3 border-t border-consul-hairline flex items-center justify-between">
                    <span className="text-xs font-mono text-consul-secondary">{st?.masked ?? '••••'}</span>
                    <button
                      onClick={() => disconnectSubscription(s.id)}
                      disabled={subBusy}
                      className="text-xs font-bold text-consul-rejected hover:underline disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                  </div>
                ) : formOpen ? (
                  <div className="pt-3 border-t border-consul-hairline space-y-2">
                    <p className="text-[11px] text-consul-secondary leading-relaxed">{s.howTo}</p>
                    <input
                      type="password"
                      value={subForm.token}
                      onChange={e => setSubForm({ ...subForm, token: e.target.value })}
                      placeholder={s.id === 'claude' ? 'OAuth access token' : 'OAuth access token'}
                      className="w-full bg-consul-raised border border-consul-hairline rounded-lg px-3 py-2 text-xs font-mono text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested"
                      autoComplete="off"
                    />
                    {s.needsAccountId && (
                      <input
                        type="text"
                        value={subForm.accountId}
                        onChange={e => setSubForm({ ...subForm, accountId: e.target.value })}
                        placeholder="Account ID (chatgpt-account-id)"
                        className="w-full bg-consul-raised border border-consul-hairline rounded-lg px-3 py-2 text-xs font-mono text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested"
                        autoComplete="off"
                      />
                    )}
                    <div className="flex items-center gap-2">
                      <Button variant="primary" size="sm" onClick={connectSubscription} disabled={subBusy || !subForm.token.trim() || (s.needsAccountId && !subForm.accountId.trim())}>
                        {subBusy ? 'Connecting…' : 'Connect'}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => setSubForm(null)} disabled={subBusy}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-consul-hairline">
                    <button
                      onClick={() => { setSubForm({ provider: s.id, token: '', accountId: '' }); setSubMessage(null); }}
                      className="text-xs font-bold text-consul-attested hover:underline"
                    >
                      {connected ? 'Reconnect' : 'Connect subscription'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Data connectors */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
            <ConsulIcon name="database" className="w-4 h-4" /> Data connectors
          </h2>
          <p className="text-xs text-consul-secondary mt-1">
            Sync external business data into the venture knowledge graph.
          </p>
        </div>

        {connectorsError && (
          <div className="flex items-center gap-2 text-xs text-consul-pending-text bg-consul-panel border border-consul-hairline rounded-xl px-4 py-3">
            <ConsulIcon name="alert-circle" className="w-4 h-4 shrink-0" /> {connectorsError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {connectors.map(c => (
            <div key={c.id} className="bg-consul-panel border border-consul-hairline rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-consul-ink text-sm capitalize">{c.id}</div>
                  <div className="text-xs text-consul-secondary mt-1 leading-relaxed">{c.description}</div>
                </div>
                <span className={`cds-tag shrink-0 ${c.configured ? 'cds-tag--settled' : 'cds-tag--neutral'}`}>
                  {c.configured ? 'Configured' : 'Not configured'}
                </span>
              </div>
              {c.id === 'stripe' && (
                <div className="pt-3 border-t border-consul-hairline space-y-2">
                  <Button
                    variant={c.configured ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={handleStripeSync}
                    disabled={syncing || !c.configured}
                  >
                    {syncing ? <ConsulIcon name="refresh-cw" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="zap" className="w-3.5 h-3.5" />}
                    {syncing ? 'Syncing…' : 'Sync revenue to graph'}
                  </Button>
                  {!c.configured && (
                    <p className="text-[11px] text-consul-secondary">
                      Set <code className="font-mono">STRIPE_SECRET_KEY</code> on the API to enable.
                    </p>
                  )}
                  {syncResult && (
                    <p className="text-[11px] font-mono text-consul-secondary break-all">{syncResult}</p>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Community / contribution card */}
          <a
            href="https://github.com/creova-gif/consul"
            target="_blank"
            rel="noreferrer"
            className="bg-consul-raised/50 border border-dashed border-consul-hairline rounded-2xl p-5 flex flex-col gap-3 hover:border-consul-agent transition group"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold text-consul-ink text-sm flex items-center gap-2">
                  <ConsulIcon name="github" className="w-4 h-4" /> Build an integration
                </div>
                <div className="text-xs text-consul-secondary mt-1 leading-relaxed">
                  Consul is open source. Connectors are TypeScript modules under{' '}
                  <code className="font-mono">apps/api/src/integrations/</code> — PRs welcome.
                </div>
              </div>
              <ConsulIcon name="external-link" className="w-4 h-4 text-consul-secondary group-hover:text-consul-ink transition shrink-0" />
            </div>
            <div className="pt-3 border-t border-consul-hairline">
              <span className="text-xs font-bold text-consul-attested">Contribute on GitHub →</span>
            </div>
          </a>
        </div>
      </section>

      {/* Inbound webhooks */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
            <ConsulIcon name="webhook" className="w-4 h-4" /> Inbound webhooks
          </h2>
          <p className="text-xs text-consul-secondary mt-1">
            Point external services at these endpoints on your deployment.
          </p>
        </div>

        <div className="bg-consul-panel border border-consul-hairline rounded-2xl divide-y divide-consul-hairline">
          {WEBHOOKS.map(w => {
            const url = `${webhookBase}${w.path}`;
            return (
              <div key={w.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-consul-ink text-sm">{w.name}</div>
                  <div className="text-xs text-consul-secondary mt-0.5">{w.description}</div>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-[11px] font-mono text-consul-secondary bg-consul-raised px-2.5 py-1.5 rounded-lg break-all">{url}</code>
                  <button
                    onClick={() => copyWebhook(w.id, url)}
                    className="text-xs font-bold text-consul-attested hover:underline shrink-0"
                  >
                    {copied === w.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
