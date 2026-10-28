'use client';

import { useState } from 'react';
import { Users, Sparkles, Calendar, CheckCircle2, MessageSquare, ArrowRight } from 'lucide-react';

interface MockMentorPairing {
  id: string;
  mentorName: string;
  mentorTitle: string;
  mentorCompany: string;
  startupName: string;
  matchScore: number;
  domain: string;
  rationale: string;
  agendaTopics: string[];
}

const MOCK_PAIRINGS: MockMentorPairing[] = [
  {
    id: 'p_1',
    mentorName: 'Dr. Sarah K.',
    mentorTitle: 'Former VP of Growth',
    mentorCompany: 'FintechScale',
    startupName: 'TalentGrid East Africa',
    matchScore: 94,
    domain: 'Fintech & Workforce Marketplaces',
    rationale: 'Sarah scaled mobile money solutions across 3 East African countries and matches TalentGrid\'s regional expansion plan.',
    agendaTopics: [
      'Regulatory compliance for cross-border worker stipends',
      'Enterprise sales motion for tier-1 IT hiring partners',
    ],
  },
  {
    id: 'p_2',
    mentorName: 'David Chen',
    mentorTitle: 'Principal Cloud Architect',
    mentorCompany: 'CloudNative Labs',
    startupName: 'AgroLogix Africa',
    matchScore: 88,
    domain: 'Cloud Infrastructure & GCP Architecture',
    rationale: 'David was a Principal Architect on GCP and can optimize AgroLogix\'s IoT cold-chain sensor pipeline on Cloud Run.',
    agendaTopics: [
      'Cost optimization for high-frequency IoT telemetry on Cloud Run',
      'Firestore real-time event streaming for cooperative managers',
    ],
  },
  {
    id: 'p_3',
    mentorName: 'Amara Okafor',
    mentorTitle: 'Head of People & Operations',
    mentorCompany: 'TalentAfrica',
    startupName: 'SkillForge Africa',
    matchScore: 91,
    domain: 'SDG 8 Fair Wage Standards & HR Tech',
    rationale: 'Amara structured apprentice wage benchmarks across 6 countries and guarantees verified SDG 8 decent work compliance.',
    agendaTopics: [
      'Standardized vocational skill certification rubric',
      'Living wage audit mechanisms for industrial workshops',
    ],
  },
];

export default function MentorsPage() {
  const [pairings] = useState<MockMentorPairing[]>(MOCK_PAIRINGS);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-indigo-400" /> Mentor Matcher & Pairing Matrix
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm mt-1">
          Semantic pairing of accepted founders with industry domain leaders and pre-populated 1-on-1 meeting agendas.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {pairings.map(pair => (
          <div key={pair.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-white text-base">{pair.mentorName}</h3>
                  <p className="text-xs text-slate-400">{pair.mentorTitle} · <span className="text-slate-300 font-medium">{pair.mentorCompany}</span></p>
                </div>
                <div className="text-right">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold">
                    {pair.matchScore}% Match
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Paired Startup</div>
                <div className="text-sm font-bold text-indigo-300">{pair.startupName}</div>
                <div className="text-xs text-slate-400">{pair.domain}</div>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Match Rationale</span>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
                  {pair.rationale}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> Suggested Kickoff Agenda
                </span>
                <ul className="space-y-1 text-xs text-slate-300">
                  {pair.agendaTopics.map((topic, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-indigo-400 font-bold shrink-0">{i + 1}.</span>
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
              <button className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center justify-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Schedule 1-on-1 Kickoff
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
