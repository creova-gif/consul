'use client';

import React from 'react';
import { ArrowRight, Clock, CheckCircle2, AlertTriangle, Eye, ThumbsUp } from 'lucide-react';

export interface FeedItem {
  id: string;
  index: string; // e.g. "01", "02"
  title: string;
  category: string;
  duration: string; // e.g. "7 min"
  author: {
    name: string;
    role: string;
    avatar: string;
    isOnline: boolean;
  };
  metrics: {
    label1: string;
    label2: string;
  };
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';
  tagColor?: string;
  actionText?: string;
  onAction?: () => void;
}

interface IndexedFeedCardProps {
  item: FeedItem;
}

export default function IndexedFeedCard({ item }: IndexedFeedCardProps) {
  return (
    <div className="group obsidian-card obsidian-card-hover rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
      {/* Left side: Index Number + Content */}
      <div className="flex items-start sm:items-center gap-5 flex-1">
        {/* Subtle Large Index Number (Matching Sample 1) */}
        <span className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-700 group-hover:text-cyan-400/50 transition-colors duration-200 select-none">
          {item.index}
        </span>

        {/* Thumbnail or Badge */}
        <div className="relative w-14 h-14 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
          <span className="text-2xl">{item.author.avatar}</span>
          <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-slate-950/90 text-[9px] font-mono text-cyan-400 border border-slate-800">
            {item.duration}
          </span>
        </div>

        {/* Title & Metadata */}
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-900/50">
              {item.category}
            </span>
            <span className="text-slate-600 text-xs">•</span>
            <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-500" />
              {item.duration} triage
            </span>
          </div>

          <h3 className="text-sm font-bold text-white tracking-tight truncate group-hover:text-cyan-300 transition">
            {item.title}
          </h3>

          {/* Author Pill & Stats */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-0.5">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                {item.author.isOnline && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${item.author.isOnline ? 'bg-emerald-400' : 'bg-slate-600'}`} />
              </span>
              <span className="text-slate-300 font-medium text-xs">{item.author.name}</span>
              <span className="text-slate-500 text-[11px]">({item.author.role})</span>
            </div>

            <span className="text-slate-700 hidden sm:inline">|</span>

            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
              <span>{item.metrics.label1}</span>
              <span>•</span>
              <span>{item.metrics.label2}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Action Button */}
      <div className="flex items-center gap-2 justify-end shrink-0 border-t md:border-t-0 border-slate-800/60 pt-3 md:pt-0">
        <button
          onClick={item.onAction}
          className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition group-hover:border-cyan-500/50"
        >
          <span>{item.actionText || 'Review'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition" />
        </button>
      </div>
    </div>
  );
}
