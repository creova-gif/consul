import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import { Rocket, LayoutDashboard, Users, TrendingUp, Send, CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'FounderOS — Startup Accelerator Operating System',
  description: 'Autonomous admissions, mentor matching, and portfolio intelligence powered by frontier AI and GCP Cloud Run.',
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
              <span className="p-2 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30">
                <Rocket className="w-5 h-5 text-blue-400" />
              </span>
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                FounderOS
              </span>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-2 text-sm font-medium">
              <Link
                href="/apply"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1.5"
              >
                <Send className="w-4 h-4 text-emerald-400" />
                <span>Apply Portal</span>
              </Link>
              <Link
                href="/dashboard/applications"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-4 h-4 text-blue-400" />
                <span>Admissions</span>
              </Link>
              <Link
                href="/dashboard/mentors"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1.5"
              >
                <Users className="w-4 h-4 text-indigo-400" />
                <span>Mentors</span>
              </Link>
              <Link
                href="/dashboard/portfolio"
                className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition flex items-center gap-1.5"
              >
                <TrendingUp className="w-4 h-4 text-purple-400" />
                <span>Cohort & Grants</span>
              </Link>
            </nav>

            <div className="hidden md:flex items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> SDG 8 Decent Work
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
          FounderOS · Open Operating System for Startup Accelerators · Deployed on GCP Cloud Run
        </footer>
      </body>
    </html>
  );
}
