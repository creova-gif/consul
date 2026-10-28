import Link from 'next/link';
import { Rocket, Send, ShieldCheck, Users, TrendingUp, Sparkles, ArrowRight, MessageSquareCode } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="text-center py-12 max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/70 border border-blue-800 text-blue-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" /> Autonomous 5-Agent Accelerator Infrastructure
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
          Accelerate Startups with Zero Spreadsheet Chaos
        </h1>
        <p className="text-slate-400 text-base sm:text-lg">
          FounderOS replaces manual evaluation meetings and WhatsApp spreadsheets with autonomous AI agents for admissions, mentor pairing, investor syndication, and verified SDG 8 grant disbursements.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            href="/apply"
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 font-semibold text-white shadow-lg shadow-blue-600/30 transition flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> Founder Application Portal
          </Link>
          <Link
            href="/dashboard/applications"
            className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-semibold text-slate-200 transition flex items-center gap-2"
          >
            Accelerator Admissions Board <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 5-Agent Architecture Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Application Scorer Agent</h3>
          <p className="text-sm text-slate-400">
            Ranks startup pitches against an objective 100-point rubric, extracting team caliber, unit economics, and UN SDG 8 alignment in seconds.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Mentor Matcher Agent</h3>
          <p className="text-sm text-slate-400">
            Pairs founders with domain leaders based on immediate operational bottlenecks, pre-generating kickoff 1-on-1 agendas.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
            <TrendingUp className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Portfolio Analyst & Escrow</h3>
          <p className="text-sm text-slate-400">
            Tracks batch cash runway and MRR velocity, automatically disbursing Mobile Money stipends upon verified SDG 8 job creation.
          </p>
        </div>
      </section>

      {/* WhatsApp Intake Banner */}
      <section className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-800/40 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
            <MessageSquareCode className="w-4 h-4" /> WhatsApp Ingestion Gateway
          </div>
          <h4 className="text-xl font-bold text-white">Founders apply directly through WhatsApp</h4>
          <p className="text-sm text-slate-400">
            Send a 2-minute pitch note or PDF pitch deck. The multi-modal agent extracts data and responds with instant confirmation.
          </p>
        </div>
        <Link
          href="/apply"
          className="whitespace-nowrap px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition"
        >
          Test Application Flow →
        </Link>
      </section>
    </div>
  );
}
