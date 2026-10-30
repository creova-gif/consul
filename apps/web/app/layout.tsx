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
            <Link href="/" className="flex items-center gap-2.5 font-bold text-lg">
              <span className="p-2 rounded-lg bg-cyan-600/20 text-cyan-400 border border-cyan-500/30">
                <Rocket className="w-5 h-5 text-cyan-400" />
              </span>
              <span className="bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                Consul
              </span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm font-medium">
              <Link
                href="/apply"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5 text-emerald-400" />
                <span>Apply</span>
              </Link>
              <Link
                href="/dashboard/applications"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-blue-400" />
                <span>Admissions</span>
              </Link>
              <Link
                href="/dashboard/workforce"
                className="px-2.5 py-1.5 rounded-lg text-indigo-300 hover:text-white hover:bg-indigo-900/40 border border-indigo-700/40 transition flex items-center gap-1"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-bold">Workforce</span>
              </Link>
              <Link
                href="/dashboard/cofounder"
                className="px-2.5 py-1.5 rounded-lg text-cyan-300 hover:text-white hover:bg-cyan-900/40 border border-cyan-700/40 transition flex items-center gap-1"
              >
                <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-bold">Co-Founder</span>
              </Link>
              <Link
                href="/dashboard/mentors"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                <span>Mentors</span>
              </Link>
              <Link
                href="/dashboard/portfolio"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                <span>Runway</span>
              </Link>
              <Link
                href="/dashboard/investors"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <Briefcase className="w-3.5 h-3.5 text-pink-400" />
                <span>Investors</span>
              </Link>
              <Link
                href="/dashboard/captable"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <PieChart className="w-3.5 h-3.5 text-pink-400" />
                <span>Cap Table</span>
              </Link>
              <Link
                href="/dashboard/dataroom"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <Presentation className="w-3.5 h-3.5 text-indigo-400" />
                <span>Data Room</span>
              </Link>
              <Link
                href="/dashboard/grants"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                <span>Grants</span>
              </Link>
              <Link
                href="/dashboard/covenants"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
                <span>Covenants</span>
              </Link>
              <Link
                href="/dashboard/vault"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>Vault</span>
              </Link>
              <Link
                href="/dashboard/regulatory"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <Scale className="w-3.5 h-3.5 text-cyan-400" />
                <span>Compliance</span>
              </Link>
              <Link
                href="/dashboard/validation"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <Target className="w-3.5 h-3.5 text-indigo-400" />
                <span>Validation</span>
              </Link>
              <Link
                href="/dashboard/hardware"
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1"
              >
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                <span>IoT/Sim</span>
              </Link>
              <Link
                href="/dashboard/integrations"
                className="px-2.5 py-1.5 rounded-lg text-indigo-300 hover:text-white hover:bg-indigo-900/40 border border-indigo-700/40 transition flex items-center gap-1"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-bold">Rails</span>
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
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
          Consul · Sovereign Operating System for Solo Founders & Venture Cohorts · Deployed on GCP Cloud Run
        </footer>
      </body>
    </html>
  );
}
