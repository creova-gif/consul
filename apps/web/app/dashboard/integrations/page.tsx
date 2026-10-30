'use client';

import React, { useState } from 'react';
import {
  Layers,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Key,
  Shield,
  Zap,
  DollarSign,
  Terminal,
  Send,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Code2,
  Database,
  Building,
  Check
} from 'lucide-react';

interface IntegrationItem {
  id: string;
  name: string;
  category: 'TREASURY' | 'DISCOVERY' | 'ENGINEERING' | 'LEGAL' | 'COMMUNICATION';
  tagline: string;
  description: string;
  status: 'CONNECTED' | 'AVAILABLE' | 'BETA';
  iconBg: string;
  authMethod: string;
  webhookEndpoint?: string;
  lastSync?: string;
  docsUrl: string;
}

export default function IntegrationsDashboardPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [testWebhookStatus, setTestWebhookStatus] = useState<string | null>(null);
  const [isFiringWebhook, setIsFiringWebhook] = useState(false);
  const [connectedMap, setConnectedMap] = useState<Record<string, boolean>>({
    mercury: true,
    mpesa: true,
    github: true,
    linear: true,
    telegram: true,
  });

  const integrations: IntegrationItem[] = [
    // 1. Treasury & Banking
    {
      id: 'mercury',
      name: 'Mercury & Brex Treasury API',
      category: 'TREASURY',
      tagline: 'Real-time bank telemetry & runway sync',
      description: 'Pulls live bank cash balances, monthly net burn, and auto-updates runway cliffs without manual CSV uploads.',
      status: 'CONNECTED',
      iconBg: 'from-blue-600 to-indigo-700',
      authMethod: 'OAuth 2.0 / Read-Only Scoped Token',
      lastSync: '12 minutes ago',
      docsUrl: 'https://mercury.com/developers',
    },
    {
      id: 'mpesa',
      name: 'Safaricom M-Pesa Daraja B2C',
      category: 'TREASURY',
      tagline: 'Instant mobile escrow & living wage payouts',
      description: 'Disburses validated milestone stipends and apprentice wages directly to Kenyan, Tanzanian, and Rwandan mobile phone numbers.',
      status: 'CONNECTED',
      iconBg: 'from-emerald-600 to-teal-700',
      authMethod: 'Daraja OAuth & HMAC Dual-Sig Signature Gate',
      webhookEndpoint: 'https://api.founderos.io/v1/webhooks/mpesa',
      lastSync: 'Today at 10:45 AM',
      docsUrl: 'https://developer.safaricom.co.ke',
    },
    {
      id: 'circle',
      name: 'Circle USDC & Coinbase CDP',
      category: 'TREASURY',
      tagline: 'Automated stablecoin FX hedging',
      description: 'Hedges 50% of cash reserves in US Dollar stablecoins when regional currency devaluation shocks exceed threshold covenants.',
      status: 'AVAILABLE',
      iconBg: 'from-blue-500 to-cyan-600',
      authMethod: 'Circle Developer API Key (Ed25519)',
      docsUrl: 'https://developers.circle.com',
    },

    // 2. Customer Discovery & GTM
    {
      id: 'granola',
      name: 'Granola & Fireflies Audio Ingestion',
      category: 'DISCOVERY',
      tagline: 'Raw customer audio to Mom Test audit',
      description: 'Automatically receives meeting recordings, transcribes customer feedback, strips polite lies, and calculates true willingness to pay.',
      status: 'AVAILABLE',
      iconBg: 'from-amber-500 to-orange-600',
      authMethod: 'Incoming Webhook & JWT Verification',
      webhookEndpoint: 'https://api.founderos.io/v1/webhooks/discovery/audio',
      docsUrl: 'https://granola.so',
    },
    {
      id: 'attio',
      name: 'Attio & Clay GTM Enrichment',
      category: 'DISCOVERY',
      tagline: 'Next-gen founder CRM & pipeline sync',
      description: 'Syncs customer discovery interview notes into custom CRM pipelines and automates non-spam cold outbound sequences.',
      status: 'AVAILABLE',
      iconBg: 'from-violet-600 to-purple-800',
      authMethod: 'Bearer Token (Granular Scopes)',
      docsUrl: 'https://attio.com/developers',
    },

    // 3. Engineering & Deployment
    {
      id: 'github',
      name: 'GitHub Sovereign Skill Sync',
      category: 'ENGINEERING',
      tagline: 'Git-backed workforce of markdown',
      description: 'Two-way sync between your FounderOS sovereign skills (/apps/api/src/skills/*.md) and your private git repository.',
      status: 'CONNECTED',
      iconBg: 'from-slate-700 to-slate-900',
      authMethod: 'GitHub App / Fine-Grained Personal Access Token',
      lastSync: 'Commit 7b14a77 (Just now)',
      docsUrl: 'https://docs.github.com/rest',
    },
    {
      id: 'linear',
      name: 'Linear Issue & Sprint Engine',
      category: 'ENGINEERING',
      tagline: 'Autonomous issue triage & ADR execution',
      description: 'Transforms Co-Founder 48-hour falsification tests and red-team findings into sprint issues with automated labels.',
      status: 'CONNECTED',
      iconBg: 'from-indigo-600 to-blue-700',
      authMethod: 'Vercel Connect / OAuth 2.0 Token',
      lastSync: 'Today at 11:20 AM',
      docsUrl: 'https://developers.linear.app',
    },
    {
      id: 'cloudrun',
      name: 'GCP Cloud Run & Artifact Registry',
      category: 'ENGINEERING',
      tagline: 'Low-latency serverless container deployment',
      description: 'Continuous deployment pipeline deploying the multi-agent container image on Google Cloud Run with automatic scaling to zero.',
      status: 'AVAILABLE',
      iconBg: 'from-sky-600 to-blue-800',
      authMethod: 'Workload Identity Federation (ADC)',
      docsUrl: 'https://cloud.google.com/run/docs',
    },

    // 4. Legal & Cap Table
    {
      id: 'carta',
      name: 'Open Cap Table (OCF) / Carta Sync',
      category: 'LEGAL',
      tagline: 'Zero lock-in equity and SAFE exports',
      description: 'Imports and exports cap table rounds in the open-source Open Cap Table format (OCF), compatible with institutional law firms.',
      status: 'AVAILABLE',
      iconBg: 'from-emerald-700 to-teal-900',
      authMethod: 'OCF Standard JSON Specification',
      docsUrl: 'https://opencaptable.org',
    },
    {
      id: 'afcfta',
      name: 'AfCFTA Regulatory Sandbox API',
      category: 'LEGAL',
      tagline: 'Pan-African central bank compliance rails',
      description: 'Automates regulatory sandbox filing packages for Central Bank of Kenya (CBK), Nigeria CBN, and South Africa SARB.',
      status: 'AVAILABLE',
      iconBg: 'from-amber-600 to-yellow-700',
      authMethod: 'AfCFTA Intergovernmental Protocol',
      docsUrl: 'https://au-afcfta.org',
    },

    // 5. Communications
    {
      id: 'telegram',
      name: 'Telegram & WhatsApp Founder Bot',
      category: 'COMMUNICATION',
      tagline: 'Morning standup audio notes to your phone',
      description: 'Delivers the 8:00 AM unvarnished Co-Founder standup review and urgent runaway alerts straight to the founder’s mobile device.',
      status: 'CONNECTED',
      iconBg: 'from-sky-500 to-blue-600',
      authMethod: 'Telegram Bot API Token & Verified Phone Number',
      lastSync: 'Sent standup digest at 08:00 AM',
      docsUrl: 'https://core.telegram.org/bots/api',
    },
  ];

  const filtered = selectedCategory === 'ALL'
    ? integrations
    : integrations.filter(i => i.category === selectedCategory);

  const toggleConnect = (id: string) => {
    setConnectedMap(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleFireTestWebhook = async () => {
    setIsFiringWebhook(true);
    setTestWebhookStatus(null);
    setTimeout(() => {
      setIsFiringWebhook(false);
      setTestWebhookStatus('Success: Received audio transcript webhook from Granola. Triggered The Mom Test validator (Score: 84/100, Urgency: HIGH).');
    }, 900);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-sm font-semibold tracking-wide uppercase">
            <Layers className="w-4 h-4" />
            Integrations & Real-World Ecosystem Hub
          </div>
          <h1 className="text-3xl font-extrabold text-white mt-1">
            Connected Rails & Sovereign Webhooks
          </h1>
          <p className="text-slate-400 text-sm mt-1 max-w-2xl">
            Bridges the founder’s autonomous markdown workforce with production banking rails, customer audio streams, git repositories, and mobile messengers.
          </p>
        </div>

        {/* Security / Secret Manager Status */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-xs">
          <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <div className="font-semibold text-white">GCP Secret Manager Active</div>
            <div className="text-slate-400">Zero plain-text keys in memory (AES-256)</div>
          </div>
        </div>
      </div>

      {/* Webhook Simulator Card */}
      <div className="bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-slate-900 border border-indigo-800/40 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm">
            <Zap className="w-4 h-4 text-amber-400" />
            Live Webhook & Ingestion Pipeline Simulator
          </div>
          <p className="text-xs text-slate-300 max-w-xl">
            Simulate an incoming audio recording webhook from Granola or an M-Pesa mobile money disbursement receipt. Test real-time agent ingestion without leaving the console.
          </p>
          {testWebhookStatus && (
            <div className="mt-3 p-3 rounded-lg bg-emerald-950/60 border border-emerald-600/60 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{testWebhookStatus}</span>
            </div>
          )}
        </div>

        <button
          onClick={handleFireTestWebhook}
          disabled={isFiringWebhook}
          className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-white text-xs transition flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-indigo-900/40 disabled:opacity-50"
        >
          {isFiringWebhook ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" /> Ingesting Webhook...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" /> Fire Test Audio Webhook
            </>
          )}
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs font-medium">
        {[
          { id: 'ALL', label: 'All Integrations' },
          { id: 'TREASURY', label: 'Banking & Treasury (Mercury, M-Pesa)' },
          { id: 'DISCOVERY', label: 'Discovery & CRM (Granola, Attio)' },
          { id: 'ENGINEERING', label: 'Engineering & CI/CD (GitHub, Linear)' },
          { id: 'LEGAL', label: 'Legal & Cap Table (Carta, AfCFTA)' },
          { id: 'COMMUNICATION', label: 'Mobile Messenger (Telegram, WhatsApp)' },
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-2 rounded-lg transition whitespace-nowrap border ${
              selectedCategory === cat.id
                ? 'bg-indigo-600 border-indigo-500 text-white font-bold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(item => {
          const isConnected = connectedMap[item.id] ?? (item.status === 'CONNECTED');
          return (
            <div
              key={item.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 flex flex-col justify-between transition group shadow-sm hover:shadow-md"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${item.iconBg} flex items-center justify-center text-white shadow-md font-bold text-lg`}>
                    {item.name[0]}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 ${
                    isConnected
                      ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}>
                    {isConnected ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Connected
                      </>
                    ) : (
                      'Available'
                    )}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-white text-base group-hover:text-indigo-300 transition">
                    {item.name}
                  </h3>
                  <div className="text-xs font-semibold text-indigo-400 mt-0.5">
                    {item.tagline}
                  </div>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <div className="flex items-center justify-between">
                    <span>Protocol:</span>
                    <span className="font-mono text-slate-300">{item.authMethod}</span>
                  </div>
                  {item.lastSync && (
                    <div className="flex items-center justify-between">
                      <span>Telemetry:</span>
                      <span className="text-emerald-400 font-medium">{item.lastSync}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between gap-2">
                <a
                  href={item.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition"
                >
                  <span>API Specs</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <button
                  onClick={() => toggleConnect(item.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    isConnected
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {isConnected ? 'Disconnect' : 'Connect'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
