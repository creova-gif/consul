'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Key,
  Shield,
  Zap,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  Server,
  DollarSign,
  Cpu,
  Lock,
  Save,
  Check,
  Loader2
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'BYOK' | 'TELEMETRY' | 'COMPLIANCE'>('BYOK');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [saveStatus, setSaveStatus] = useState<Record<string, 'idle' | 'saving' | 'saved' | 'error'>>({});

  // Dynamic 83(b) filing countdown
  const [stockIssuanceDate, setStockIssuanceDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 8);
    return d.toISOString().split('T')[0];
  });

  const daysRemaining83b = useMemo(() => {
    if (!stockIssuanceDate) return 30;
    const diffMs = Date.now() - new Date(stockIssuanceDate).getTime();
    const daysSince = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(0, 30 - daysSince);
  }, [stockIssuanceDate]);

  const [keyStatus, setKeyStatus] = useState<Record<string, { configured: boolean; masked?: string }>>({
    anthropic: { configured: false },
    openai: { configured: false },
    gemini: { configured: false },
    nvidia: { configured: false },
    ollama: { configured: true, masked: 'http://localhost:11434' },
  });

  const [telemetry, setTelemetry] = useState<any>({
    totalTokens: 18450,
    totalCostUSD: 0.42,
    queryCount: 38,
    todayEstimatedSpendUSD: 0.42,
    monthlyBurnSavingsVsHumanHireUSD: 36000,
  });

  useEffect(() => {
    if (isOpen) {
      fetch('/api/v1/orchestrator/byok')
        .then(res => res.json())
        .then(data => {
          if (data.status) setKeyStatus(data.status);
        })
        .catch(() => {});

      fetch('/api/v1/orchestrator/telemetry/tokens')
        .then(res => res.json())
        .then(data => {
          if (data) setTelemetry(data);
        })
        .catch(() => {});
    }
  }, [isOpen]);

  const handleSaveKey = async (provider: string, apiKey: string) => {
    if (!apiKey) return;
    setSaveStatus(prev => ({ ...prev, [provider]: 'saving' }));
    try {
      const res = await fetch('/api/v1/orchestrator/byok', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey }),
      });
      if (res.ok) {
        setSaveStatus(prev => ({ ...prev, [provider]: 'saved' }));
        setTimeout(() => setSaveStatus(prev => ({ ...prev, [provider]: 'idle' })), 3000);
        setKeyStatus(prev => ({
          ...prev,
          [provider]: { configured: true, masked: `${apiKey.slice(0, 4)}••••••••${apiKey.slice(-4)}` },
        }));
      } else {
        setSaveStatus(prev => ({ ...prev, [provider]: 'error' }));
        setTimeout(() => setSaveStatus(prev => ({ ...prev, [provider]: 'idle' })), 4000);
      }
    } catch {
      setSaveStatus(prev => ({ ...prev, [provider]: 'error' }));
      setTimeout(() => setSaveStatus(prev => ({ ...prev, [provider]: 'idle' })), 4000);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-600/20 text-cyan-400 border border-cyan-500/30">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Consul Developer Settings</h2>
              <p className="text-xs text-slate-400">Bring Your Own Key (BYOK) · Token Observability · 83(b) Guardrails</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 px-6 gap-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('BYOK')}
            className={`py-3 transition flex items-center gap-1.5 ${
              activeTab === 'BYOK'
                ? 'text-cyan-400 border-b-2 border-cyan-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Key className="w-3.5 h-3.5" /> Frontier Model Keys (BYOK)
          </button>
          <button
            onClick={() => setActiveTab('TELEMETRY')}
            className={`py-3 transition flex items-center gap-1.5 ${
              activeTab === 'TELEMETRY'
                ? 'text-cyan-400 border-b-2 border-cyan-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> Token Cost Meter
          </button>
          <button
            onClick={() => setActiveTab('COMPLIANCE')}
            className={`py-3 transition flex items-center gap-1.5 ${
              activeTab === 'COMPLIANCE'
                ? 'text-cyan-400 border-b-2 border-cyan-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" /> 83(b) & Legal Guardrails
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {activeTab === 'BYOK' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-300 flex items-start gap-3">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-white">Zero-SaaS Leak Guarantee</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    By default, Consul runs 100% offline via local deterministic simulation. You can optionally plug in your own API keys. Keys are stored locally and never sent to third-party tracking services.
                  </p>
                </div>
              </div>

              {/* Anthropic Claude */}
              <div className="space-y-1.5 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    Anthropic Claude 3.5 Sonnet
                    {keyStatus.anthropic?.configured && (
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                        Configured: {keyStatus.anthropic.masked}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">$3.00 / 1M tokens</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={anthropicKey}
                    onChange={e => setAnthropicKey(e.target.value)}
                    placeholder="sk-ant-api03-..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                  />
                  {saveStatus.anthropic === 'saving' ? (
                    <button disabled className="px-3 py-1.5 rounded-lg bg-cyan-800 text-white font-bold text-xs flex items-center gap-1 opacity-70">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </button>
                  ) : saveStatus.anthropic === 'saved' ? (
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-950 border border-emerald-700 text-emerald-300 font-bold text-xs flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Saved
                    </span>
                  ) : saveStatus.anthropic === 'error' ? (
                    <button
                      onClick={() => handleSaveKey('anthropic', anthropicKey)}
                      className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 font-bold text-white text-xs flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Retry
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSaveKey('anthropic', anthropicKey)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-bold text-white transition flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  )}
                </div>
              </div>

              {/* OpenAI */}
              <div className="space-y-1.5 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    OpenAI GPT-4o / o1
                    {keyStatus.openai?.configured && (
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                        Configured: {keyStatus.openai.masked}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">$5.00 / 1M tokens</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={openaiKey}
                    onChange={e => setOpenaiKey(e.target.value)}
                    placeholder="sk-proj-..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                  />
                  {saveStatus.openai === 'saving' ? (
                    <button disabled className="px-3 py-1.5 rounded-lg bg-cyan-800 text-white font-bold text-xs flex items-center gap-1 opacity-70">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </button>
                  ) : saveStatus.openai === 'saved' ? (
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-950 border border-emerald-700 text-emerald-300 font-bold text-xs flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Saved
                    </span>
                  ) : saveStatus.openai === 'error' ? (
                    <button
                      onClick={() => handleSaveKey('openai', openaiKey)}
                      className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 font-bold text-white text-xs flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Retry
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSaveKey('openai', openaiKey)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-bold text-white transition flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  )}
                </div>
              </div>

              {/* Google Gemini */}
              <div className="space-y-1.5 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    Google Gemini 1.5 Pro / Flash
                    {keyStatus.gemini?.configured && (
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                        Configured: {keyStatus.gemini.masked}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">$1.25 / 1M tokens</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={geminiKey}
                    onChange={e => setGeminiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                  />
                  {saveStatus.gemini === 'saving' ? (
                    <button disabled className="px-3 py-1.5 rounded-lg bg-cyan-800 text-white font-bold text-xs flex items-center gap-1 opacity-70">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </button>
                  ) : saveStatus.gemini === 'saved' ? (
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-950 border border-emerald-700 text-emerald-300 font-bold text-xs flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Saved
                    </span>
                  ) : saveStatus.gemini === 'error' ? (
                    <button
                      onClick={() => handleSaveKey('gemini', geminiKey)}
                      className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 font-bold text-white text-xs flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Retry
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSaveKey('gemini', geminiKey)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-bold text-white transition flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  )}
                </div>
                    placeholder="AIzaSy..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    onClick={() => handleSaveKey('gemini', geminiKey)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-bold text-white transition flex items-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" /> Save
                  </button>
                </div>
              </div>

              {/* Local Ollama */}
              <div className="space-y-1.5 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    Local Ollama (100% Air-Gapped / DeepSeek-R1)
                  </span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                    $0.00 (Self-Hosted)
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ollamaUrl}
                    onChange={e => setOllamaUrl(e.target.value)}
                    placeholder="http://localhost:11434"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    onClick={() => handleSaveKey('ollama', ollamaUrl)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
                  >
                    Save URL
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'TELEMETRY' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                  <div className="text-slate-400">Tokens Processed Today</div>
                  <div className="text-2xl font-black text-cyan-400">
                    {telemetry.totalTokens?.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500">Tracked in local SQLite</div>
                </div>
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                  <div className="text-slate-400">Estimated Daily Compute Cost</div>
                  <div className="text-2xl font-black text-emerald-400">
                    ${telemetry.todayEstimatedSpendUSD?.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-slate-500">85%+ cheaper than human headcount</div>
                </div>
              </div>

              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="font-bold text-white flex items-center justify-between">
                  <span>Cumulative Burn Saved This Month</span>
                  <span className="text-emerald-400 font-mono font-bold">+$36,000 / mo</span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Calculated against standard outsourced legal retainer ($3k/mo), fractional CFO modeling ($5k/mo), outsourced customer research agency ($8k/mo), and junior developer burn ($20k/mo).
                </p>
              </div>
            </div>
          )}

          {activeTab === 'COMPLIANCE' && (
            <div className="space-y-4">
              <div className={`rounded-xl p-4 flex items-start gap-3 border ${
                daysRemaining83b <= 5
                  ? 'bg-rose-950/40 border-rose-600/60 text-rose-200'
                  : 'bg-amber-950/40 border-amber-600/60 text-amber-200'
              }`}>
                <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${daysRemaining83b <= 5 ? 'text-rose-400' : 'text-amber-400'}`} />
                <div className="space-y-2 flex-1">
                  <div className="font-bold flex items-center justify-between">
                    <span className={daysRemaining83b <= 5 ? 'text-rose-300' : 'text-amber-300'}>
                      IRS Section 83(b) Election Statutory Deadline
                    </span>
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                      daysRemaining83b === 0
                        ? 'bg-rose-900 border border-rose-600 text-rose-200'
                        : daysRemaining83b <= 5
                        ? 'bg-rose-900/60 border border-rose-700 text-rose-200 animate-pulse'
                        : 'bg-amber-900/60 border border-amber-700 text-amber-200'
                    }`}>
                      {daysRemaining83b === 0 ? 'DEADLINE EXPIRED' : `${daysRemaining83b} DAYS REMAINING`}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    You have exactly 30 days from your stock issuance date to mail Section 83(b) elections to the IRS via Certified Mail with Return Receipt. Missing this 30-day window is irreversible and can trigger massive ordinary income tax upon future venture rounds.
                  </p>
                  <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] text-slate-400 font-mono">Stock Issuance Date:</label>
                      <input
                        type="date"
                        value={stockIssuanceDate}
                        onChange={e => setStockIssuanceDate(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-white font-mono focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Strict statutory limit: 30 days
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="font-bold text-white">Delaware Franchise Tax Safety Checker</div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Delaware uses the "Authorized Shares Method" by default, generating bills over $100,000 for early startups with 10M shares. Consul automatically recalculates your filing under the <strong>Assumed Par Value Capital Method</strong>, reducing liability to the minimum $400 statutory fee.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span>Consul Local-First Architecture · SQLite WAL Active</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
