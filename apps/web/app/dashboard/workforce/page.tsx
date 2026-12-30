'use client';

import { useState, useEffect } from 'react';

import NodeGraphCanvas from '../../components/NodeGraphCanvas';
import Sigil from '../../components/brand/Sigil';
import { apiFetch, streamRunEvents } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface SkillItem {
  id: string;
  name: string;
  role: string;
  category: string;
  markdownPath: string;
  description: string;
  operatingPrinciple: string;
  markdownContent?: string;
}

export default function WorkforceStudioPage() {
  const [operatingMode, setOperatingMode] = useState<'FOUNDER_MODE' | 'ACCELERATOR_MODE'>('FOUNDER_MODE');
  const [founderGoal, setFounderGoal] = useState(
    'Validate an on-demand solar cold chain network for avocado farmers in East Africa, stress-test currency devaluation, check AfCFTA and data privacy compliance, and build our 10-slide venture deck.'
  );
  const [resolving, setResolving] = useState(false);
  const [resolvedResult, setResolvedResult] = useState<any>(null);

  // Selected skill for in-browser markdown editor
  const [activeSkillId, setActiveSkillId] = useState<string>('customer-discovery');
  const [editorContent, setEditorContent] = useState<string>('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [skillsError, setSkillsError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/orchestrator/skills')
      .then(async res => {
        if (!res.ok) throw new Error(`Skills API ${res.status}`);
        const data = await res.json();
        if (!alive) return;
        const loaded: SkillItem[] = data.skills.map((sk: any) => ({ ...sk, markdownContent: '' }));
        setSkills(loaded);
        if (loaded.length > 0) {
          const first = loaded.find(sk => sk.id === 'customer-discovery') || loaded[0];
          void loadSkillContent(first.id);
        }
      })
      .catch(err => alive && setSkillsError(err.message || 'Failed to load skills'));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSkillContent = async (skillId: string) => {
    try {
      const res = await apiFetch(`/api/v1/orchestrator/skills/${skillId}`);
      if (!res.ok) throw new Error(`Skill API ${res.status}`);
      const data = await res.json();
      setEditorContent(data.content);
    } catch (err: any) {
      setSkillsError(err.message || 'Failed to load skill');
    }
  };

  const handleSelectSkill = (skill: SkillItem) => {
    setActiveSkillId(skill.id);
    setEditorContent('');
    setSavedSuccess(false);
    void loadSkillContent(skill.id);
  };

  const [saveError, setSaveError] = useState<string | null>(null);
  const handleSaveSkill = async () => {
    setSaveError(null);
    try {
      const res = await apiFetch(`/api/v1/orchestrator/skills/${activeSkillId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editorContent }),
      });
      if (!res.ok) throw new Error(`Save failed: API ${res.status}`);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save skill');
    }
  };

  const [resolveError, setResolveError] = useState<string | null>(null);
  const [runTasks, setRunTasks] = useState<any[]>([]);
  const [execMode, setExecMode] = useState<'ask' | 'research' | 'plan' | 'execute'>('research');
  const [runEvents, setRunEvents] = useState<{ type: string; createdAt?: string; taskId?: string }[]>([]);
  const [liveRunStatus, setLiveRunStatus] = useState<string | null>(null);

  const handleExecuteResolver = async () => {
    setResolving(true);
    setResolveError(null);
    setRunEvents([]);
    setLiveRunStatus(null);

    // Attach to the run's durable event stream once the runId is known —
    // replay for finished runs, live frames for long-running ones.
    const attachStream = (runId: string) => {
      streamRunEvents(
        runId,
        async (event, data) => {
          if (event === 'event') {
            setRunEvents(prev => [...prev, data as { type: string; createdAt?: string; taskId?: string }]);
          } else if (event === 'terminal') {
            setLiveRunStatus(String(data.status));
            const runRes = await apiFetch(`/api/v1/runs/${runId}`);
            if (runRes.ok) {
              const runData = await runRes.json();
              setRunTasks(runData.tasks || []);
              if (runData.run?.status === 'DONE' && runData.run?.output) {
                setResolvedResult({ ...(runData.run.output as object), runId });
              }
            }
            setResolving(false);
          } else if (event === 'stream.timeout' || event === 'error') {
            setResolveError('Live run feed ended — refresh the run to see final state.');
            setResolving(false);
          }
        }
      ).catch(() => {
        setResolveError('Live run feed unavailable — the run is still persisted; refresh to inspect it.');
        setResolving(false);
      });
    };
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

    try {
      const res = await apiFetch('/api/v1/orchestrator/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: {
            founderGoal,
            startupContext: {
              name: 'SolarCold Agro',
              stage: 'Pre-Seed',
              region: 'Sub-Saharan Africa',
              vertical: 'AGRITECH_SUPPLYCHAIN',
            },
          },
          mode: execMode,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setResolveError(data.error || `Resolver failed (${res.status})`);
        return;
      }
      if (data.runId) attachStream(data.runId);
      if (data.taskDecompositionPlan) {
        // Fast path — the run finished inside the POST's wait window.
        setResolvedResult(data);
        setResolving(false);
      } else if (data.runId && data.status) {
        // Still running — live frames will drive the UI to terminal.
        setLiveRunStatus(String(data.status));
        return;
      }
      if (data.runId) {
        const runRes = await apiFetch(`/api/v1/runs/${data.runId}`);
        if (runRes.ok) {
          const runData = await runRes.json();
          setRunTasks(runData.tasks || []);
        }
      }
    } catch {
      setResolveError(`Resolver unavailable — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-consul-panel text-consul-agent border border-consul-agent/30">
              <ConsulIcon name="brain-circuit" className="w-5 h-5 text-consul-agent" />
            </span>
            <h1 className="text-2xl font-black text-consul-ink">
              Sovereign Workforce Studio
            </h1>
          </div>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Y Combinator Thesis: <span className="text-consul-agent font-semibold">"Own Your Intelligence"</span> — Managing a workforce made of Markdown for the modern Company of One.
          </p>
        </div>

        {/* Operating Mode Selector (Founder Mode vs. Accelerator Mode) */}
        <div className="flex items-center gap-1.5 bg-consul-panel p-1.5 rounded-xl border border-consul-hairline text-xs">
          <button
            onClick={() => setOperatingMode('FOUNDER_MODE')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
              operatingMode === 'FOUNDER_MODE'
                ? 'bg-consul-agent text-white shadow-md shadow-consul-agent'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            <ConsulIcon name="bot" className="w-3.5 h-3.5" /> Founder Mode (Company of One)
          </button>
          <button
            onClick={() => setOperatingMode('ACCELERATOR_MODE')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
              operatingMode === 'ACCELERATOR_MODE'
                ? 'bg-consul-agent text-white shadow-md shadow-consul-agent'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            <ConsulIcon name="users" className="w-3.5 h-3.5" /> Accelerator Mode (Cohort OS)
          </button>
        </div>
      </div>

      {/* Garry Tan Banner Quote */}
      <div className="bg-consul-panel p-4 rounded-2xl border border-consul-agent/40 flex items-start gap-3.5 shadow-lg">
        <ConsulIcon name="sparkles" className="w-5 h-5 text-consul-agent shrink-0 mt-0.5" />
        <div className="text-xs text-consul-secondary leading-relaxed">
          <span className="font-bold text-consul-ink">Garry Tan (YC Startup School 2026): </span>
          "You are not just coding; you are managing a workforce written in Markdown. If a smart intern could follow it, an agent can run it. Own your skills in your Git repository—because if you don’t, your job becomes someone else’s skill file."
        </div>
      </div>

      {/* Autonomous Resolver Goal Input Card */}
      <div className="bg-consul-panel/70 p-6 rounded-2xl border border-consul-hairline space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-consul-ink flex items-center gap-2">
            <ConsulIcon name="terminal" className="w-4 h-4 text-consul-agent" /> Autonomous Resolver (Your Automated Chief of Staff)
          </h2>
          <span className="text-[12px] font-mono text-consul-secondary bg-consul-void px-2 py-0.5 rounded border border-consul-hairline">
            Orchestration DAG Engine
          </span>
        </div>

        <div>
          <label className="block text-xs text-consul-secondary mb-1.5">
            State your high-level objective. The Resolver will decompose it across your Markdown workforce:
          </label>
          <textarea
            rows={3}
            value={founderGoal}
            onChange={e => setFounderGoal(e.target.value)}
            className="w-full bg-consul-void border border-consul-hairline rounded-xl p-3 text-xs text-consul-ink focus:outline-none focus:border-consul-attested font-sans leading-relaxed"
            placeholder="Type any strategic or operational objective..."
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="text-[12px] text-consul-muted">
            Delegates across: <span className="text-consul-secondary">Customer Discovery · CFO Treasury · Regulatory · GTM · Pitch Deck</span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={execMode}
              onChange={e => setExecMode(e.target.value as typeof execMode)}
              title="Execution mode — Ask / Research / Plan / Execute (policy preset + prompt assembly)"
              className="bg-consul-void border border-consul-hairline rounded-xl px-3 py-2.5 text-xs text-consul-secondary focus:outline-none focus:border-consul-attested"
            >
              <option value="ask">Ask</option>
              <option value="research">Research</option>
              <option value="plan">Plan</option>
              <option value="execute">Execute</option>
            </select>
            <button
              onClick={handleExecuteResolver}
              disabled={resolving}
              className="py-2.5 px-5 bg-consul-panel hover:bg-consul-raised hover:border-consul-muted text-consul-ink font-bold text-xs rounded-xl shadow-lg transition flex items-center gap-2 disabled:opacity-50"
            >
              {resolving ? (
                <>
                  <ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Resolving Goal Across Workforce...
                </>
              ) : (
                <>
                  <ConsulIcon name="play" className="w-4 h-4 fill-white" /> Resolve & Delegate to Markdown Workforce
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {resolveError && (
 <div className="cds-tag cds-tag--rejected rounded-xl border px-4 py-3 text-xs ">
          {resolveError}
        </div>
      )}

      {(runEvents.length > 0 || liveRunStatus) && (
        <div className="rounded-xl border border-consul-hairline bg-consul-void p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-consul-secondary font-mono uppercase tracking-wider">Run Event Stream</h3>
            {liveRunStatus && (
              <span className={`text-[12px] font-mono px-2 py-0.5 rounded border ${
                liveRunStatus === 'DONE'
 ? 'text-consul-settled-text border-consul-settled/40 bg-consul-settled/10'
                  : liveRunStatus === 'FAILED' || liveRunStatus === 'CANCELLED'
 ? 'text-consul-rejected-text border-consul-rejected/40 bg-consul-rejected/10'
                : 'text-consul-agent border-consul-agent/40 bg-consul-agent/10'
              }`}>
                {liveRunStatus}
              </span>
            )}
          </div>
          <div className="space-y-1 max-h-56 overflow-y-auto font-mono text-[12px]">
            {runEvents.map((ev, i) => (
              <div key={i} className="flex items-center gap-2 text-consul-secondary">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  ev.type.includes('done') || ev.type.includes('completed') ? 'bg-consul-settled'
                  : ev.type.includes('fail') || ev.type.includes('denied') ? 'bg-consul-rejected'
                  : ev.type.includes('start') || ev.type.includes('queued') ? 'bg-consul-agent'
                  : 'bg-consul-raised'
                }`} />
                <span className="text-consul-muted">{ev.createdAt ? new Date(ev.createdAt).toLocaleTimeString() : ''}</span>
                <span className="text-consul-secondary">{ev.type}</span>
                {ev.taskId && <span className="text-consul-muted truncate">{ev.taskId}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive node graph canvas */}
      <div className="space-y-3">
        <NodeGraphCanvas />
      </div>

      {/* Execution Results View */}
      {resolvedResult && (
        <div className="bg-consul-panel/60 p-6 rounded-2xl border border-consul-hairline space-y-6 animate-in fade-in duration-300 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
            <div>
              <div className="text-xs font-mono uppercase font-bold text-consul-agent tracking-wider">
                Executive Operational Briefing
              </div>
              <h3 className="text-base font-bold text-consul-ink mt-1">
                {resolvedResult.primaryStrategicObjective}
              </h3>
            </div>

            {/* Sovereign Leverage Metrics */}
            <div className="flex items-center gap-3">
              <div className="bg-consul-void px-3 py-2 rounded-xl border border-consul-hairline text-center">
                <div className="text-[12px] text-consul-secondary">Headcount Saved</div>
                <div className="text-lg font-black text-consul-agent">
                  {resolvedResult.sovereignWorkforceSummary.estimatedHumanHeadcountEquivalent} FTEs
                </div>
              </div>
              <div className="bg-consul-void px-3 py-2 rounded-xl border border-consul-hairline text-center">
                <div className="text-[12px] text-consul-secondary">Monthly Burn Saved</div>
                <div className="text-lg font-black text-consul-settled-text">
                  ${resolvedResult.sovereignWorkforceSummary.burnSavingsMonthlyUSD.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Execution run timeline — real task statuses from GET /api/v1/runs/:id */}
          {runTasks.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-consul-secondary font-mono uppercase tracking-wider flex items-center gap-2">
                <ConsulIcon name="layers" className="w-4 h-4 text-consul-agent" /> Execution Run
                {resolvedResult.runId && (
                  <span className="font-mono text-consul-muted normal-case tracking-normal">{resolvedResult.runId}</span>
                )}
              </h4>
              <div className="space-y-1.5">
                {runTasks.map((task: any) => (
                  <div key={task.taskId} className="flex items-center justify-between bg-consul-void px-3 py-2 rounded-lg border border-consul-hairline">
                    <span className="text-[12px] text-consul-secondary truncate">{task.name}</span>
                    <span className={`text-[12px] font-mono px-2 py-0.5 rounded border ${
                      task.status === 'DONE'
 ? 'text-consul-settled-text border-consul-settled/40 bg-consul-settled/10'
                        : task.status === 'FAILED'
 ? 'text-consul-rejected-text border-consul-rejected/40 bg-consul-rejected/10'
                      : 'bg-consul-panel text-consul-secondary border-consul-hairline'
                    }`}>{task.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Task Decomposition DAG Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-consul-secondary font-mono uppercase tracking-wider flex items-center gap-2">
              <ConsulIcon name="layers" className="w-4 h-4 text-consul-agent" /> Resolved Workforce Deliverables
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {resolvedResult.taskDecompositionPlan.map((task: any, idx: number) => (
                <div key={idx} className="bg-consul-void p-4 rounded-xl border border-consul-hairline space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-mono px-2 py-0.5 rounded bg-consul-panel text-consul-agent border border-consul-agent/40">
                      {task.assignedRole}
                    </span>
 <span className="cds-tag cds-tag--settled text-[12px] font-bold px-2 py-0.5 rounded-full border ">
                      {task.status}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-consul-ink">{task.skillName}</div>
                  <p className="text-[12px] text-consul-secondary italic">"{task.executionObjective}"</p>

                  <div className="space-y-1 pt-1 border-t border-consul-hairline">
                    {task.keyInsightsOrOutput.map((insight: string, iIdx: number) => (
                      <div key={iIdx} className="text-[12px] text-consul-secondary flex items-start gap-1.5">
                        <span className="text-consul-agent mt-0.5">•</span>
                        <span>{insight}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Immediate Actions */}
          <div className="border border-consul-agent/40 rounded-xl bg-consul-agent/5 p-4 space-y-2">
            <div className="text-xs font-bold text-consul-agent flex items-center gap-1.5">
              <ConsulIcon name="check-circle" className="w-4 h-4 text-consul-settled-text" /> Immediate Founder Action Items (Next 24 Hours)
            </div>
            <div className="space-y-1">
              {resolvedResult.recommendedImmediateActions.map((action: string, aIdx: number) => (
                <div key={aIdx} className="text-xs text-consul-secondary flex items-center gap-2">
                  <ConsulIcon name="arrow-right" className="w-3.5 h-3.5 text-consul-agent shrink-0" />
                  <span>{action}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Org Chart & Markdown Skill Inspector */}
      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-bold text-consul-ink font-mono uppercase tracking-wider flex items-center gap-2">
            <ConsulIcon name="users" className="w-4 h-4 text-consul-agent" /> Your Sovereign Org Chart (Skills as Code)
          </h2>
          <p className="text-xs text-consul-secondary mt-0.5">
            Click any Markdown skill file to inspect or customize your employee's operating directives directly in Git.
          </p>
        </div>

        {/* 6 Skill Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {skills.map(skill => (
            <button
              key={skill.id}
              onClick={() => handleSelectSkill(skill)}
              className={`p-4 rounded-xl border text-left transition flex flex-col justify-between ${
                activeSkillId === skill.id
                  ? 'border-consul-agent bg-consul-agent/10 text-consul-ink shadow-lg shadow-consul-agent/40'
                  : 'border-consul-hairline bg-consul-panel/60 text-consul-secondary hover:border-consul-hairline'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[12px] font-mono px-2 py-0.5 rounded bg-consul-void text-consul-secondary border border-consul-hairline">
                    {skill.category}
                  </span>
                  <span className="text-[12px] font-mono text-consul-agent">{skill.markdownPath}</span>
                </div>
                <div className="flex items-center gap-2.5 mb-1.5">
                  <Sigil name={skill.role} size={28} active={activeSkillId === skill.id} />
                  <div className="text-xs font-bold text-consul-ink">{skill.role}</div>
                </div>
                <div className="text-[12px] text-consul-agent font-medium mb-1.5">{skill.name}</div>
                <p className="text-[12px] text-consul-secondary leading-relaxed">{skill.description}</p>
              </div>

              <div className="pt-3 mt-3 border-t border-consul-hairline text-[12px] text-consul-muted flex items-center justify-between">
                <span>Rule: {skill.operatingPrinciple.slice(0, 32)}...</span>
                <span className="text-consul-agent font-bold flex items-center gap-0.5">
                  Inspect <ConsulIcon name="arrow-right" className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* In-Browser Sovereign Markdown Editor */}
        <div className="bg-consul-panel/80 p-5 rounded-2xl border border-consul-hairline space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-consul-hairline">
            <div className="flex items-center gap-2">
              <ConsulIcon name="file-code" className="w-4 h-4 text-consul-agent" />
              <span className="text-xs font-bold text-consul-ink font-mono">
                apps/api/src/skills/{activeSkillId}.md
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="primary" size="sm"
                onClick={handleSaveSkill}
                
              >
                {savedSuccess ? (
                  <>
                    <ConsulIcon name="check" className="w-3.5 h-3.5" /> Saved
                  </>
                ) : (
                  <>
                    <ConsulIcon name="save" className="w-3.5 h-3.5" /> Save Directives
                  </>
                )}
              </Button>
            </div>
          </div>
          {saveError && (
            <div className="text-[12px] font-mono text-consul-rejected-text">{saveError} — skill was not saved.</div>
          )}
          {skillsError && (
            <div className="text-[12px] font-mono text-consul-secondary">Skills API unavailable: {skillsError}</div>
          )}

          <div>
            <textarea
              rows={12}
              value={editorContent}
              onChange={e => setEditorContent(e.target.value)}
              className="w-full bg-consul-void border border-consul-hairline rounded-xl p-3.5 text-xs text-consul-ink font-mono leading-relaxed focus:outline-none focus:border-consul-attested"
              spellCheck={false}
            />
          </div>

          <div className="text-[12px] text-consul-muted flex items-center justify-between">
            <span>Sovereign Storage: Plain-text Markdown stored locally in your repository.</span>
            <span className="text-consul-settled-text font-medium">Zero vendor lock-in</span>
          </div>
        </div>
      </div>
    </div>
  );
}
