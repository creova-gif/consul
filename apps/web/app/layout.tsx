import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import {
  Rocket,
  LayoutDashboard,
  Users,
  Target,
  ShieldAlert,
  Layers,
  UserCheck
} from 'lucide-react';
import AppSidebar from './components/AppSidebar';
import AppTopBar from './components/AppTopBar';
import AuthGate from './components/AuthGate';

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
      <body className="min-h-screen bg-consul-void text-consul-ink flex">
        {/* Permanent Desktop Left Sidebar (Matching Efferd & Al Raihan Samples 1 & 4) */}
        <div className="hidden md:flex shrink-0">
          <AppSidebar />
        </div>

        {/* Main Application Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen">
          {/* Universal Sticky Top Bar */}
          <AppTopBar />

          {/* Content Body */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
            <AuthGate>{children}</AuthGate>
          </main>

          {/* Footer */}
          <footer className="border-t border-consul-hairline py-5 text-center text-xs text-consul-muted mb-16 md:mb-0 bg-consul-void">
            Consul · Sovereign Operating System for Solo Founders & Venture Cohorts · Deployed on GCP Cloud Run
          </footer>
        </div>

        {/* Mobile Docked Bottom Navigation (Visible only < 768px) */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-consul-void/95 backdrop-blur-md border-t border-consul-hairline px-3 py-2 flex items-center justify-around"
        >
          <Link
            href="/dashboard/cofounder"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-consul-muted hover:text-consul-attested focus-visible:text-consul-attested transition"
          >
            <UserCheck className="w-4 h-4" />
            <span>Executive</span>
          </Link>
          <Link
            href="/dashboard/validation"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-consul-muted hover:text-consul-attested focus-visible:text-consul-attested transition"
          >
            <Target className="w-4 h-4" />
            <span>Validation</span>
          </Link>
          <Link
            href="/dashboard/covenants"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-consul-muted hover:text-consul-attested focus-visible:text-consul-attested transition"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Treasury</span>
          </Link>
          <Link
            href="/dashboard/integrations"
            className="flex flex-col items-center gap-1 text-[10px] font-medium text-consul-muted hover:text-consul-attested focus-visible:text-consul-attested transition"
          >
            <Layers className="w-4 h-4" />
            <span>Rails</span>
          </Link>
        </nav>
      </body>
    </html>
  );
}
