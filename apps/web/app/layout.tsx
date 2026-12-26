import type { Metadata } from 'next';
import './globals.css';
import AppShell from './components/AppShell';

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
      <body className="min-h-screen bg-consul-void text-consul-ink">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
