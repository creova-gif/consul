'use client';

import { useState } from 'react';
import { Send, CheckCircle, AlertTriangle, Sparkles, Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '../utils/api';

export default function ApplyPage() {
  const [formData, setFormData] = useState({
    startupName: 'SkillForge Africa',
    founderName: 'Kofi Mensah',
    founderRole: 'CEO & Co-founder',
    founderBackground: 'Ex-McKinsey consultant, 4 years scaling vocational upskilling programs.',
    problemStatement: 'Over 40 million youth in West Africa lack verified digital craft credentials, while SMB manufacturers struggle with unvetted contract labor.',
    targetAudience: 'Vocational technical artisans and 25,000+ SMB industrial workshops.',
    solutionDescription: 'SkillForge combines digital skill verification passports with micro-escrow payments, ensuring living wages and verified employment contracts.',
    sdgGoal: 'SDG 8: Decent Work & Economic Growth',
    mrr: 5200,
    usersCount: 850,
    pilotPartners: 'Accra Chamber of Commerce, Lagos Artisan Syndicate',
    techStackSummary: 'Next.js, FastAPI, PostgreSQL on Cloud SQL, GCP Cloud Run',
  });

  const [provider, setProvider] = useState<'simulation' | 'nvidia' | 'gemini' | 'claude'>('simulation');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

    try {
      const payload = {
        application: {
          id: `app_web_${Date.now()}`,
          startupName: formData.startupName,
          founders: [
            {
              name: formData.founderName,
              role: formData.founderRole,
              background: formData.founderBackground,
            },
          ],
          problemStatement: formData.problemStatement,
          targetAudience: formData.targetAudience,
          solutionDescription: formData.solutionDescription,
          sdgGoal: formData.sdgGoal,
          tractionMetrics: {
            mrr: Number(formData.mrr),
            usersCount: Number(formData.usersCount),
            pilotPartners: formData.pilotPartners.split(',').map(s => s.trim()),
          },
          techStackSummary: formData.techStackSummary,
        },
        provider,
      };

      const res = await apiFetch('/api/v1/orchestrator/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}: ${res.statusText}`);
      }

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-consul-secondary hover:text-consul-ink mb-2">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>
        <h1 className="text-3xl font-extrabold text-consul-ink">Founder Application Portal</h1>
        <p className="text-consul-secondary text-sm mt-1">
          Submit your startup application for instant multi-agent evaluation against the 100-point rubric and SDG 8 criteria.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="p-6 rounded-2xl bg-consul-panel/80 border border-consul-hairline space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-consul-hairline">
              <span className="text-xs font-semibold uppercase tracking-wider text-consul-secondary">Application Intake</span>
              <div className="flex items-center gap-2">
                <label className="text-xs text-consul-secondary">AI Model:</label>
                <select
                  value={provider}
                  onChange={e => setProvider(e.target.value as any)}
                  className="bg-consul-void border border-consul-hairline rounded text-xs px-2 py-1 text-consul-ink"
                >
                  <option value="simulation">Simulator (Instant)</option>
                  <option value="nvidia">NVIDIA NIM</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="claude">Anthropic Claude</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-consul-secondary mb-1">Startup / Venture Name</label>
              <input
                type="text"
                required
                value={formData.startupName}
                onChange={e => setFormData({ ...formData, startupName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-consul-secondary mb-1">Lead Founder Name</label>
                <input
                  type="text"
                  required
                  value={formData.founderName}
                  onChange={e => setFormData({ ...formData, founderName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-consul-secondary mb-1">Role / Title</label>
                <input
                  type="text"
                  required
                  value={formData.founderRole}
                  onChange={e => setFormData({ ...formData, founderRole: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-consul-secondary mb-1">Founder Background & Experience</label>
              <textarea
                rows={2}
                value={formData.founderBackground}
                onChange={e => setFormData({ ...formData, founderBackground: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-consul-secondary mb-1">Problem Statement</label>
              <textarea
                rows={2}
                required
                value={formData.problemStatement}
                onChange={e => setFormData({ ...formData, problemStatement: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-consul-secondary mb-1">Solution Description</label>
              <textarea
                rows={3}
                required
                value={formData.solutionDescription}
                onChange={e => setFormData({ ...formData, solutionDescription: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-consul-secondary mb-1">Current MRR (USD)</label>
                <input
                  type="number"
                  value={formData.mrr}
                  onChange={e => setFormData({ ...formData, mrr: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-consul-secondary mb-1">Active Users / Customers</label>
                <input
                  type="number"
                  value={formData.usersCount}
                  onChange={e => setFormData({ ...formData, usersCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-ink focus:outline-none focus:border-consul-agent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-consul-secondary mb-1">SDG Goal Focus</label>
              <input
                type="text"
                disabled
                value={formData.sdgGoal}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-sm text-consul-settled font-medium cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-consul-agent hover:bg-consul-agent font-semibold text-consul-ink shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Evaluating via AI Scorer Agent...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Submit & Score Application
                </>
              )}
            </button>
          </form>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-5">
          {error && (
            <div className="p-4 rounded-xl bg-consul-rejected/10 border border-consul-rejected/40 text-consul-rejected text-sm flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 text-consul-rejected" />
              <div>
                <div className="font-bold">Evaluation Failed</div>
                <div className="text-xs text-consul-rejected mt-0.5">{error}</div>
              </div>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="p-6 rounded-2xl bg-consul-panel/40 border border-consul-hairline text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-consul-agent/10 text-consul-agent mx-auto flex items-center justify-center border border-consul-agent/40">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-consul-ink">Real-Time Rubric Scoring</h3>
              <p className="text-xs text-consul-secondary leading-relaxed">
                When submitted, the Scorer Agent processes the venture across 5 dimensions: Problem Grounding (20), Solution Feasibility (25), Team Capability (25), Traction (20), and SDG 8 Alignment (10).
              </p>
            </div>
          )}

          {result && (
            <div className="p-6 rounded-2xl bg-consul-panel border border-consul-hairline space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-consul-hairline">
                <div>
                  <h3 className="font-bold text-consul-ink text-lg">{result.startupName}</h3>
                  <div className="text-xs text-consul-secondary">Evaluated by: {result.evaluatedBy?.provider} ({result.evaluatedBy?.model})</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-consul-agent">{result.overallScore}<span className="text-xs text-consul-muted font-normal">/100</span></div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-consul-settled/10 text-consul-settled border border-consul-settled/40 font-semibold">
                    {result.recommendation}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-consul-secondary uppercase tracking-wider">Executive Summary</span>
                <p className="text-xs text-consul-secondary mt-1 leading-relaxed">{result.executiveSummary}</p>
              </div>

              {/* Rubric Breakdown */}
              <div className="space-y-2 pt-2 border-t border-consul-hairline">
                <span className="text-xs font-semibold text-consul-secondary uppercase tracking-wider">Rubric Breakdown</span>
                {result.rubricBreakdown && Object.entries(result.rubricBreakdown).map(([key, val]: any) => (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="capitalize text-consul-secondary">{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="font-bold text-consul-ink">{val.score}/{val.max}</span>
                    </div>
                    <div className="w-full bg-consul-void rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-consul-agent h-1.5 rounded-full"
                        style={{ width: `${(val.score / val.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Strengths */}
              {result.strengths?.length > 0 && (
                <div className="pt-2 border-t border-consul-hairline">
                  <span className="text-xs font-semibold text-consul-settled uppercase tracking-wider">Key Strengths</span>
                  <ul className="mt-1 space-y-1 text-xs text-consul-secondary">
                    {result.strengths.map((str: string, i: number) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-consul-settled shrink-0 mt-0.5" />
                        <span>{str}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
