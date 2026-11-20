'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  BrainCircuit,
  UserCheck,
  PieChart,
  ShieldAlert,
  Scale,
  Target,
  Presentation,
  DollarSign,
  KeyRound,
  LayoutDashboard,
  Cpu,
  Layers,
  ArrowRight,
  Sparkles,
  Flame,
  Clock,
  CheckCircle2,
  TrendingDown,
  Terminal,
  ExternalLink,
  Key
} from 'lucide-react';
import SettingsModal from './SettingsModal';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const navigationItems = [
    { name: 'Co-Founder Office & Adversarial Red-Team', path: '/dashboard/cofounder', icon: UserCheck, category: 'AI Leadership', tag: 'Core' },
    { name: 'Workforce Made of Markdown (Garry Tan Thesis)', path: '/dashboard/workforce', icon: BrainCircuit, category: 'Sovereign AI', tag: 'YC Keynote' },
    { name: 'Integrations & Ecosystem Hub (Mercury, M-Pesa, Linear)', path: '/dashboard/integrations', icon: Layers, category: 'Integrations', tag: 'APIs' },
    { name: 'Customer Discovery & Mom Test Audit', path: '/dashboard/validation', icon: Target, category: 'Validation', tag: 'PMF' },
    { name: 'Venture Pitch Deck & 10-Slide Data Room', path: '/dashboard/dataroom', icon: Presentation, category: 'Capital Markets', tag: 'Venture' },
    { name: 'Post-Money SAFE Cap Table Modeler', path: '/dashboard/captable', icon: PieChart, category: 'Finance', tag: 'SAFE' },
    { name: 'Venture Covenants & Runway Cliffs', path: '/dashboard/covenants', icon: ShieldAlert, category: 'Finance', tag: 'Bessemer' },
    { name: 'Cryptographic Dual-Signature Vault', path: '/dashboard/vault', icon: KeyRound, category: 'Security', tag: 'HMAC' },
    { name: 'Cross-Border AfCFTA & Regulatory Sandbox', path: '/dashboard/regulatory', icon: Scale, category: 'Compliance', tag: 'Legal' },
    { name: 'Milestone Escrow & M-Pesa Disbursals', path: '/dashboard/grants', icon: DollarSign, category: 'Escrow', tag: 'Mobile Money' },
    { name: 'Admissions & 100-Point Application Scorer', path: '/dashboard/applications', icon: LayoutDashboard, category: 'Admissions', tag: 'Cohort' },
    { name: 'Hardware Telemetry & Edge IoT Sim', path: '/dashboard/hardware', icon: Cpu, category: 'Hardware', tag: 'IoT' },
  ];

  const quickActions = [
    {
      title: 'Configure Frontier Model API Keys (BYOK)',
      action: () => setIsSettingsOpen(true),
      icon: Key,
      category: 'Settings',
      detail: 'Claude 3.5 Sonnet, GPT-4o, Gemini 1.5 Pro, Ollama Local',
    },
    {
      title: 'Generate 1-Click YC Application Dossier',
      action: () => router.push('/dashboard/dataroom?view=YC_DOSSIER'),
      icon: Presentation,
      category: 'Quick Action',
      detail: 'Export verified traction metrics into YC partner review format',
    },
    {
      title: 'Run 48-Hour Customer Falsification Test',
      action: () => router.push('/dashboard/cofounder?tab=RED_TEAM'),
      icon: Flame,
      category: 'Quick Action',
      detail: 'Kill confirmation bias before writing backend code',
    },
    {
      title: 'Simulate 25% FX Currency Devaluation Shock',
      action: () => router.push('/dashboard/covenants?view=FX_STRESS'),
      icon: TrendingDown,
      category: 'Quick Action',
      detail: 'Stress-test local currency runway against dollar burn',
    },
    {
      title: 'Trigger Sovereign Chief of Staff Goal Resolution',
      action: () => router.push('/dashboard/workforce?focus=RESOLVER'),
      icon: Sparkles,
      category: 'Quick Action',
      detail: 'Decompose goal into 6 Git Markdown skill tasks',
    },
    {
      title: 'Morning Asynchronous Co-Founder Standup',
      action: () => router.push('/dashboard/cofounder?tab=STANDUP'),
      icon: Clock,
      category: 'Quick Action',
      detail: 'Sync shipped items and detect North Star metric drift',
    },
  ];

  const filteredNav = navigationItems.filter(item =>
    item.name.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase()) ||
    item.tag.toLowerCase().includes(query.toLowerCase())
  );

  const filteredActions = quickActions.filter(action =>
    action.title.toLowerCase().includes(query.toLowerCase()) ||
    action.detail.toLowerCase().includes(query.toLowerCase())
  );

  const totalResults = [...filteredActions, ...filteredNav];

  useEffect(() => {
    itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const handleSelect = (index: number) => {
    const item = totalResults[index];
    if (!item) return;

    if ('action' in item) {
      item.action();
    } else if ('path' in item) {
      router.push(item.path);
    }
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (totalResults.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + totalResults.length) % (totalResults.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(selectedIndex);
    }
  };

  return (
    <>
      {/* Quick Search Button in Header (Desktop + Mobile) */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setIsOpen(true)}
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-consul-raised/80 hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink transition text-xs font-medium shadow-inner"
        >
          <Search className="w-3.5 h-3.5 text-consul-secondary" />
          <span>Command Menu...</span>
          <kbd className="px-1.5 py-0.5 rounded bg-consul-panel border border-consul-hairline text-[10px] font-mono text-consul-secondary">
            ⌘K
          </kbd>
        </button>

        {/* BYOK Settings Trigger */}
        <button
          onClick={() => setIsSettingsOpen(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-consul-raised/80 hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-attested transition text-xs font-medium"
          title="Configure API Keys & Local Settings"
        >
          <Key className="w-3.5 h-3.5 text-consul-attested" />
          <span className="hidden sm:inline font-mono">BYOK</span>
        </button>

        {/* Mobile Floating / Compact Trigger */}
        <button
          onClick={() => setIsOpen(true)}
          className="flex md:hidden p-2 rounded-lg bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink"
          aria-label="Open Command Menu"
        >
          <Search className="w-4 h-4 text-consul-attested" />
        </button>
      </div>

      {/* Modal Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-consul-void backdrop-blur-md flex items-start justify-center pt-20 px-4 animate-in fade-in duration-150">
          <div
            className="w-full max-w-2xl bg-consul-panel border border-consul-hairline rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            onClick={e => e.stopPropagation()}
          >
            {/* Input Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-consul-hairline bg-consul-panel/90">
              <Search className="w-5 h-5 text-consul-attested shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type a command or jump to screen (e.g. cofounder, runway, safe, mpesa)..."
                className="w-full bg-transparent text-consul-ink placeholder-consul-muted focus:outline-none text-sm font-medium"
              />
              <kbd className="px-2 py-0.5 rounded bg-consul-raised border border-consul-hairline text-consul-secondary text-[11px] font-mono">
                ESC
              </kbd>
            </div>

            {/* List Results */}
            <div className="overflow-y-auto p-2 divide-y divide-consul-hairline text-sm">
              {/* Quick Actions Group */}
              {filteredActions.length > 0 && (
                <div className="pb-2">
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-consul-attested flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" /> Quick AI Actions
                  </div>
                  {filteredActions.map((action, idx) => {
                    const isSelected = selectedIndex === idx;
                    const Icon = action.icon;
                    return (
                      <div
                        key={action.title}
                        ref={(el) => { itemRefs.current[idx] = el; }}
                        onClick={() => handleSelect(idx)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`px-3 py-2.5 rounded-xl cursor-pointer flex items-center justify-between transition ${
                          isSelected
                            ? 'bg-consul-attested/10 border border-consul-attested/70 text-consul-ink'
                            : 'text-consul-secondary hover:bg-consul-raised/50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`p-1.5 rounded-lg ${isSelected ? 'bg-consul-attested/10 text-consul-attested' : 'bg-consul-raised text-consul-secondary'}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <div>
                            <div className="font-semibold text-xs text-consul-ink">{action.title}</div>
                            <div className="text-[11px] text-consul-secondary">{action.detail}</div>
                          </div>
                        </div>
                        <ArrowRight className={`w-3.5 h-3.5 ${isSelected ? 'text-consul-attested translate-x-0.5 transition' : 'text-consul-muted'}`} />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Navigation Items Group */}
              {filteredNav.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-consul-secondary flex items-center gap-1.5">
                    <Terminal className="w-3 h-3" /> Navigation & Workspaces
                  </div>
                  {filteredNav.map((item, idx) => {
                    const actualIndex = filteredActions.length + idx;
                    const isSelected = selectedIndex === actualIndex;
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.path}
                        ref={(el) => { itemRefs.current[actualIndex] = el; }}
                        onClick={() => handleSelect(actualIndex)}
                        onMouseEnter={() => setSelectedIndex(actualIndex)}
                        className={`px-3 py-2 rounded-xl cursor-pointer flex items-center justify-between transition ${
                          isSelected
                            ? 'bg-consul-agent/10 border border-consul-agent/70 text-consul-ink'
                            : 'text-consul-secondary hover:bg-consul-raised/50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`p-1.5 rounded-lg ${isSelected ? 'bg-consul-agent/10 text-consul-agent' : 'bg-consul-raised text-consul-secondary'}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <div>
                            <div className="font-semibold text-xs text-consul-ink flex items-center gap-2">
                              {item.name}
                              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-consul-raised text-consul-secondary border border-consul-hairline">
                                {item.tag}
                              </span>
                            </div>
                            <div className="text-[11px] text-consul-secondary">{item.category}</div>
                          </div>
                        </div>
                        <span className="text-xs font-mono text-consul-muted">{item.path}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {totalResults.length === 0 && (
                <div className="py-12 text-center text-consul-muted text-xs">
                  No commands or pages matching "{query}".
                </div>
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2 border-t border-consul-hairline bg-consul-void flex items-center justify-between text-[11px] text-consul-muted font-mono">
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
              </div>
              <div className="flex items-center gap-2">
                <span>Linear & Raycast UX Standard</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Settings & BYOK Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </>
  );
}
