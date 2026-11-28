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
        <span className="font-mono text-2xl sm:text-3xl font-extrabold text-consul-muted group-hover:text-consul-secondary transition-colors duration-200 select-none">
          {item.index}
        </span>

        {/* Sigil — board 06: deterministic monogram, indigo hairline, never emoji */}
        <div className="relative w-14 h-14 rounded-xl bg-consul-panel border border-consul-agent/40 flex items-center justify-center shrink-0 overflow-hidden">
          <span className="font-mono text-sm text-consul-agent">
            {item.author.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
          </span>
          <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-consul-void text-[9px] font-mono text-consul-secondary border border-consul-hairline">
            {item.duration}
          </span>
        </div>

        {/* Title & Metadata */}
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-consul-secondary bg-consul-panel px-2 py-0.5 rounded border border-consul-hairline">
              {item.category}
            </span>
            <span className="text-consul-muted text-xs">•</span>
            <span className="text-xs text-consul-secondary font-mono flex items-center gap-1">
              <Clock className="w-3 h-3 text-consul-muted" />
              {item.duration} triage
            </span>
          </div>

          <h3 className="text-sm font-bold text-consul-ink tracking-tight truncate group-hover:text-consul-secondary transition">
            {item.title}
          </h3>

          {/* Author Pill & Stats */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-consul-secondary pt-0.5">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                {item.author.isOnline && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-consul-agent opacity-75" />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${item.author.isOnline ? 'bg-consul-agent' : 'bg-consul-raised'}`} />
              </span>
              <span className="text-consul-secondary font-medium text-xs">{item.author.name}</span>
              <span className="text-consul-muted text-[11px]">({item.author.role})</span>
            </div>

            <span className="text-consul-muted hidden sm:inline">|</span>

            <div className="flex items-center gap-3 text-[11px] font-mono text-consul-muted">
              <span>{item.metrics.label1}</span>
              <span>•</span>
              <span>{item.metrics.label2}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Action Button */}
      <div className="flex items-center gap-2 justify-end shrink-0 border-t md:border-t-0 border-consul-hairline pt-3 md:pt-0">
        <button
          onClick={item.onAction}
          className="px-3.5 py-1.5 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink text-xs font-semibold flex items-center gap-1.5 transition group-hover:border-consul-muted"
        >
          <span>{item.actionText || 'Review'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-consul-secondary group-hover:text-consul-ink group-hover:translate-x-0.5 transition" />
        </button>
      </div>
    </div>
  );
}
