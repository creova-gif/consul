import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import { Rocket, LayoutDashboard, Users, TrendingUp, Send, CheckCircle2, Briefcase, Cpu, DollarSign, Scale, Target, Presentation, ShieldAlert, PieChart, KeyRound, BrainCircuit, UserCheck, Layers } from 'lucide-react';
import CommandPalette from './components/CommandPalette';

export const metadata: Metadata = {
  title: 'Consul — Sovereign Agentic Co-Founder & Operating System',
  description: 'Consul: Sovereign Personal AGI, Workforce Made of Markdown, and Agentic Co-Founder for Solo Founders and Venture Cohorts.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        {/* Navigation Bar */}
        <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2.5 font-bold text-lg">
                <span className="p-2 rounded-lg bg-cyan-600/20 text-cyan-400 border border-cyan-500/30">
                  <Rocket className="w-5 h-5 text-cyan-400" />
                </span>
                <span className="bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                  Consul
                </span>
              </Link>

              {/* Workspace Context Switcher */}
              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-white font-semibold">Acme Studio</span>
                <span className="text-slate-600">/</span>
                <span className="text-cyan-400">Founder Mode</span>
              </div>
            </div>

            {/* 4 Core Functional Hubs */}
            <nav className="hidden md:flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-medium">
              <Link
                href="/dashboard/cofounder"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent hover:border-slate-700/60 transition flex items-center gap-1.5"
              >
                <UserCheck className="w-4 h-4 text-cyan-400" />
                <span>Executive Suite</span>
              </Link>
              <Link
                href="/dashboard/validation"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent hover:border-slate-700/60 transition flex items-center gap-1.5"
              >
                <Target className="w-4 h-4 text-indigo-400" />
                <span>Validation & Discovery</span>
              </Link>
              <Link
                href="/dashboard/covenants"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent hover:border-slate-700/60 transition flex items-center gap-1.5"
              >
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
                <span>Treasury & Covenants</span>
              </Link>
              <Link
                href="/dashboard/integrations"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent hover:border-slate-700/60 transition flex items-center gap-1.5"
              >
                <Layers className="w-4 h-4 text-purple-400" />
                <span>Connected Rails</span>
              </Link>
            </nav>

            <div className="flex items-center gap-2 text-xs">
              <CommandPalette />
              <span className="hidden xl:flex px-2.5 py-1 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> SDG 8 Verified
              </span>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-8">
          {children}
        </main>

        {/* Mobile Docked Bottom Navigation (Visible only < 768px) */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/90 backdrop-blur-md border-t border-slate-800 px-3 py-2 flex items-center justify-around"
        >
          <Link
            href="/dashboard/cofounder"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-slate-400 hover:text-cyan-400 focus-visible:text-cyan-400 transition"
          >
            <UserCheck className="w-4 h-4 text-cyan-400" />
            <span>Executive</span>
          </Link>
          <Link
            href="/dashboard/validation"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-slate-400 hover:text-indigo-400 focus-visible:text-indigo-400 transition"
          >
            <Target className="w-4 h-4 text-indigo-400" />
            <span>Validation</span>
          </Link>
          <Link
            href="/dashboard/covenants"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-slate-400 hover:text-emerald-400 focus-visible:text-emerald-400 transition"
          >
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
            <span>Treasury</span>
          </Link>
          <Link
            href="/dashboard/integrations"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-slate-400 hover:text-purple-400 focus-visible:text-purple-400 transition"
          >
            <Layers className="w-4 h-4 text-purple-400" />
            <span>Rails</span>
          </Link>
        </nav>

        {/* Footer */}
        <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500 mb-16 md:mb-0">
          Consul · Sovereign Operating System for Solo Founders & Venture Cohorts · Deployed on GCP Cloud Run
        </footer>
      </body>
    </html>
  );
}
