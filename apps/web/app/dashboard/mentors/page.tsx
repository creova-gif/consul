'use client';

import { useEffect, useState } from 'react';

import Button from '../../components/cds/Button';
import { apiFetch } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';

interface MentorProfile {
  id: string;
  name: string;
  title: string;
  company: string;
  domainExpertise: string[];
  skills: string[];
  geography: string;
  previousExitsOrScaleExperience?: string;
  availableHoursPerMonth: number;
}

interface MentorMatch {
  mentorId: string;
  mentorName: string;
  matchScore: number;
  matchingRationale: string;
  suggestedDiscussionTopics: string[];
}

interface MatchResult {
  startupName: string;
  topMatches: MentorMatch[];
  matchedBy?: { provider: string; model: string; timestamp: string };
}

const EMPTY_FORM = {
  name: '',
  industry: '',
  techStack: '',
  growthStage: 'Pre-seed',
  keyChallenges: '',
};

const EMPTY_MENTOR = {
  name: '',
  title: '',
  company: '',
  domainExpertise: '',
  geography: '',
  availableHoursPerMonth: '4',
};

export default function MentorsPage() {
  const [pool, setPool] = useState<MentorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [mentorForm, setMentorForm] = useState(EMPTY_MENTOR);
  const [adding, setAdding] = useState(false);
  const [mentorError, setMentorError] = useState<string | null>(null);

  const loadPool = (oid: string | null) => {
    const qs = oid ? `?orgId=${encodeURIComponent(oid)}` : '';
    apiFetch(`/api/v1/orchestrator/mentors${qs}`)
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Mentors API ${res.status}`);
        setPool(data.mentors || []);
      })
      .catch(err => setLoadError(err.message || 'Failed to load mentor pool'));
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError(null);
    apiFetch('/api/v1/orgs')
      .then(async res => {
        if (!res.ok) return null;
        const data = await res.json();
        return (data.orgs || [])[0]?.id ?? null;
      })
      .catch(() => null)
      .then(oid => {
        if (!alive) return;
        setOrgId(oid);
        loadPool(oid);
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runMatch = async () => {
    if (!form.name.trim() || matching) return;
    setMatching(true);
    setMatchError(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/match-mentors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: orgId ?? undefined,
          startup: {
            id: `st_${Date.now().toString(36)}`,
            name: form.name.trim(),
            industry: form.industry.trim() || 'General',
            techStack: form.techStack.trim() || 'Not specified',
            keyChallenges: form.keyChallenges.split(',').map(s => s.trim()).filter(Boolean),
            growthStage: form.growthStage.trim() || 'Pre-seed',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Matching failed (${res.status})`);
      setResult(data);
    } catch (e: any) {
      setMatchError(e.message || 'Matching failed');
    } finally {
      setMatching(false);
    }
  };

  const addMentor = async () => {
    if (!mentorForm.name.trim() || adding) return;
    setAdding(true);
    setMentorError(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/mentors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: orgId ?? undefined,
          mentor: {
            name: mentorForm.name.trim(),
            title: mentorForm.title.trim(),
            company: mentorForm.company.trim(),
            domainExpertise: mentorForm.domainExpertise.split(',').map(s => s.trim()).filter(Boolean),
            skills: [],
            geography: mentorForm.geography.trim() || 'Global',
            availableHoursPerMonth: Number(mentorForm.availableHoursPerMonth) || 0,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to add mentor (${res.status})`);
      setMentorForm(EMPTY_MENTOR);
      loadPool(orgId);
    } catch (e: any) {
      setMentorError(e.message || 'Failed to add mentor');
    } finally {
      setAdding(false);
    }
  };

  const removeMentor = async (id: string) => {
    const qs = orgId ? `?orgId=${encodeURIComponent(orgId)}` : '';
    const res = await apiFetch(`/api/v1/orchestrator/mentors/${encodeURIComponent(id)}${qs}`, { method: 'DELETE' });
    if (res.ok) loadPool(orgId);
  };

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-consul-hairline">
        <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
          <ConsulIcon name="users" className="w-6 h-6 text-consul-agent" /> Mentor Matcher
        </h1>
        <p className="text-consul-secondary text-xs sm:text-sm mt-1">
          The mentor pool below is the accelerator roster served by the API. Describe your startup
          and the Matcher Agent ranks the best fits with rationale and kickoff topics.
        </p>
      </div>

      {/* Match form */}
      <div className="p-5 rounded-2xl bg-consul-panel border border-consul-hairline space-y-3">
        <div className="text-sm font-bold text-consul-ink">Match mentors for your startup</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="Startup name *" aria-label="Startup name"
            className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          <input value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}
            placeholder="Industry (e.g. HR Tech)" aria-label="Industry"
            className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          <input value={form.techStack} onChange={e => setForm(f => ({ ...f, techStack: e.target.value }))}
            placeholder="Tech stack" aria-label="Tech stack"
            className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          <input value={form.growthStage} onChange={e => setForm(f => ({ ...f, growthStage: e.target.value }))}
            placeholder="Growth stage" aria-label="Growth stage"
            className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
        </div>
        <input value={form.keyChallenges} onChange={e => setForm(f => ({ ...f, keyChallenges: e.target.value }))}
          placeholder="Key challenges / bottlenecks (comma-separated)" aria-label="Key challenges"
          className="w-full bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
        {matchError && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{matchError}</div>}
        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={() => void runMatch()} disabled={matching || !form.name.trim()}>
            {matching ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="sparkles" className="w-3.5 h-3.5" />} Run matcher
          </Button>
        </div>
      </div>

      {/* Match results */}
      {result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-consul-ink">
              Matches for <span className="text-consul-agent">{result.startupName}</span>
            </h2>
            {result.matchedBy && (
              <span className="text-[12px] font-mono text-consul-muted">
                {result.matchedBy.provider}/{result.matchedBy.model}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {result.topMatches.map((m, i) => {
              const profile = pool.find(p => p.id === m.mentorId || p.name === m.mentorName);
              return (
                <div key={m.mentorId || i} className="p-5 rounded-2xl bg-consul-panel border border-consul-hairline space-y-4 shadow-xl flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-consul-ink text-base">{m.mentorName}</h3>
                        {profile && (
                          <p className="text-xs text-consul-secondary">
                            {profile.title} · {profile.company}
                          </p>
                        )}
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-consul-raised text-consul-ink border border-consul-hairline font-bold">
                        {m.matchScore}% Match
                      </span>
                    </div>
                    {profile && (
                      <div className="p-3 rounded-xl bg-consul-void border border-consul-hairline space-y-1.5 text-xs">
                        <div className="flex flex-wrap gap-1">
                          {profile.domainExpertise.map(d => (
                            <span key={d} className="px-1.5 py-0.5 rounded bg-consul-panel border border-consul-hairline text-[12px] font-mono text-consul-secondary">{d}</span>
                          ))}
                        </div>
                        <div className="flex items-center gap-3 text-consul-muted font-mono text-[12px]">
                          <span className="flex items-center gap-1"><ConsulIcon name="map-pin" className="w-3 h-3" />{profile.geography}</span>
                          <span className="flex items-center gap-1"><ConsulIcon name="clock" className="w-3 h-3" />{profile.availableHoursPerMonth}h/mo</span>
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-xs font-semibold font-mono uppercase tracking-wider text-consul-secondary">Match Rationale</span>
                      <p className="text-xs text-consul-secondary mt-1 leading-relaxed bg-consul-void p-2.5 rounded-lg border border-consul-hairline">
                        {m.matchingRationale}
                      </p>
                    </div>
                    {m.suggestedDiscussionTopics?.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold font-mono uppercase tracking-wider text-consul-secondary">Suggested Kickoff Agenda</span>
                        <ul className="space-y-1 text-xs text-consul-secondary">
                          {m.suggestedDiscussionTopics.map((topic, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-consul-secondary font-bold shrink-0">{i + 1}.</span>
                              <span>{topic}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {result.topMatches.length === 0 && (
              <div className="md:col-span-3 p-6 rounded-xl bg-consul-panel/40 border border-consul-hairline border-dashed text-center text-xs text-consul-secondary">
                The matcher returned no pairings — check the mentor pool is populated.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mentor directory — user-managed, org-scoped */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-consul-ink">Mentor directory ({pool.length})</h2>
        <div className="p-4 rounded-2xl bg-consul-panel/60 border border-consul-hairline space-y-3">
          <div className="text-xs font-bold font-mono uppercase tracking-wider text-consul-secondary flex items-center gap-1.5">
            <ConsulIcon name="user-plus" className="w-3.5 h-3.5" /> Register a mentor
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <input value={mentorForm.name} onChange={e => setMentorForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Name *" aria-label="Mentor name"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={mentorForm.title} onChange={e => setMentorForm(f => ({ ...f, title: e.target.value }))}
              placeholder="Title" aria-label="Mentor title"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={mentorForm.company} onChange={e => setMentorForm(f => ({ ...f, company: e.target.value }))}
              placeholder="Company" aria-label="Mentor company"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={mentorForm.domainExpertise} onChange={e => setMentorForm(f => ({ ...f, domainExpertise: e.target.value }))}
              placeholder="Expertise (comma-separated)" aria-label="Domain expertise"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={mentorForm.geography} onChange={e => setMentorForm(f => ({ ...f, geography: e.target.value }))}
              placeholder="Geography" aria-label="Geography"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          </div>
          {mentorError && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{mentorError}</div>}
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => void addMentor()} disabled={adding || !mentorForm.name.trim()}>
              {adding ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="user-plus" className="w-3.5 h-3.5" />} Add to directory
            </Button>
          </div>
        </div>
        {loading && <div className="text-xs text-consul-muted font-mono">Loading roster…</div>}
        {loadError && (
          <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{loadError}</div>
        )}
        {!loading && !loadError && pool.length === 0 && (
          <div className="p-6 rounded-xl bg-consul-panel/40 border border-consul-hairline border-dashed text-center text-xs text-consul-secondary">
            No mentors registered yet — add your first mentor above, then run the matcher.
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pool.map(m => (
            <div key={m.id} className="p-4 rounded-xl bg-consul-panel/60 border border-consul-hairline space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-consul-ink">{m.name}</div>
                  <div className="text-xs text-consul-secondary">{m.title} · {m.company}</div>
                </div>
                <button onClick={() => void removeMentor(m.id)} aria-label={`Remove ${m.name}`}
                  className="p-1 text-consul-muted hover:text-consul-rejected-text transition shrink-0">
                  <ConsulIcon name="trash2" className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {m.domainExpertise.map(d => (
                  <span key={d} className="px-1.5 py-0.5 rounded bg-consul-void border border-consul-hairline text-[12px] font-mono text-consul-secondary">{d}</span>
                ))}
              </div>
              <div className="flex items-center gap-3 text-[12px] font-mono text-consul-muted">
                <span className="flex items-center gap-1"><ConsulIcon name="map-pin" className="w-3 h-3" />{m.geography}</span>
                <span className="flex items-center gap-1"><ConsulIcon name="clock" className="w-3 h-3" />{m.availableHoursPerMonth}h/mo</span>
              </div>
              {m.previousExitsOrScaleExperience && (
                <p className="text-[12px] text-consul-secondary">{m.previousExitsOrScaleExperience}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
