import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { orchestratorService } from './orchestrator/orchestrator.js';
import { AIProviderType } from './ai/types.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// GCP Cloud Run Health Check
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'founderos-orchestrator',
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    activeAIProvider: process.env.AI_PROVIDER || 'simulation',
    gcpRegion: process.env.GCP_REGION || 'us-central1',
  });
});

// Score Application Endpoint
app.post('/api/v1/orchestrator/score', async (req: Request, res: Response) => {
  try {
    const { application, provider, model } = req.body;
    if (!application || !application.startupName) {
      return res.status(400).json({ error: 'Missing required startup application details' });
    }

    const result = await orchestratorService.scoreApplication(
      application,
      provider as AIProviderType,
      model
    );
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in scoring:', err);
    return res.status(500).json({ error: err.message || 'Scoring agent failure' });
  }
});

// Match Mentors Endpoint
app.post('/api/v1/orchestrator/match-mentors', async (req: Request, res: Response) => {
  try {
    const { startup, provider, model } = req.body;
    if (!startup || !startup.name) {
      return res.status(400).json({ error: 'Missing startup details for mentor matching' });
    }

    const result = await orchestratorService.matchMentorsForStartup(
      startup,
      provider as AIProviderType,
      model
    );
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in mentor matching:', err);
    return res.status(500).json({ error: err.message || 'Mentor matcher failure' });
  }
});

// Analyze Cohort Endpoint
app.post('/api/v1/orchestrator/analyze-cohort', async (req: Request, res: Response) => {
  try {
    const { cohortId, cohortName, metrics, provider, model } = req.body;
    const result = await orchestratorService.analyzeCohort(
      cohortId || 'cohort_2026_a',
      cohortName || 'Batch 2026-A (Decent Work & Tech)',
      metrics,
      provider as AIProviderType,
      model
    );
    return res.status(200).json(result);
  } catch (err: any) {
    console.error('[API] Error in portfolio analysis:', err);
    return res.status(500).json({ error: err.message || 'Portfolio analyst failure' });
  }
});

// List applications & mentors
app.get('/api/v1/orchestrator/applications', (_req: Request, res: Response) => {
  res.json({ applications: orchestratorService.getApplications() });
});

app.get('/api/v1/orchestrator/mentors', (_req: Request, res: Response) => {
  res.json({ mentors: orchestratorService.getMentors() });
});

// Run End-to-End Accelerator Pipeline Demo
app.post('/api/v1/orchestrator/demo-pipeline', async (req: Request, res: Response) => {
  try {
    const provider = (req.body.provider || process.env.AI_PROVIDER || 'simulation') as AIProviderType;
    const model = req.body.model;

    // 1. Ingest Sample Application
    const sampleApplication = {
      id: `app_${Date.now()}`,
      startupName: 'TalentGrid East Africa',
      founders: [
        { name: 'Kato Mukasa', role: 'CEO', background: 'Ex-Andela Operations, 5 years building talent marketplaces' },
        { name: 'Grace Njeri', role: 'CTO', background: 'Senior ML Engineer, M.S. Computer Science' },
      ],
      problemStatement: 'Youth unemployment in East Africa exceeds 35%, yet regional tech firms spend months sourcing vetted junior software engineers.',
      targetAudience: 'Accelerators, tech scale-ups, and 50,000+ STEM graduates across Kenya, Uganda, and Rwanda.',
      solutionDescription: 'Automated skill verification and apprenticeship marketplace with micro-stipends, directly aligned with SDG 8.',
      sdgGoal: 'SDG 8: Decent Work & Economic Growth',
      tractionMetrics: {
        mrr: 4800,
        usersCount: 1200,
        pilotPartners: ['Nairobi Tech Hub', 'Kampala Innovation Village'],
      },
      marketSizeSummary: '$1.2B African digital talent and staffing market',
      techStackSummary: 'Next.js, Python FastAPI, PostgreSQL on Cloud SQL, GCP Cloud Run',
    };

    // 2. Score Application
    const scoreResult = await orchestratorService.scoreApplication(sampleApplication, provider, model);

    // 3. Match Mentors
    const matchResult = await orchestratorService.matchMentorsForStartup(
      {
        id: sampleApplication.id,
        name: sampleApplication.startupName,
        industry: 'HR Tech / EdTech / Future of Work',
        techStack: sampleApplication.techStackSummary,
        keyChallenges: ['B2B Enterprise sales cycle', 'Cross-border payment rails for student stipends'],
        growthStage: 'Seed / Early Revenue',
      },
      provider,
      model
    );

    // 4. Portfolio Cohort Analytics
    const portfolioResult = await orchestratorService.analyzeCohort(
      'batch_2026_demo',
      'East Africa Frontier Cohort 1',
      undefined,
      provider,
      model
    );

    return res.status(200).json({
      success: true,
      providerUsed: provider,
      executionTimestamp: new Date().toISOString(),
      steps: {
        applicationIngestion: sampleApplication,
        applicationScoring: scoreResult,
        mentorMatching: matchResult,
        cohortPortfolioHealth: portfolioResult,
      },
    });
  } catch (err: any) {
    console.error('[API] Error in demo pipeline:', err);
    return res.status(500).json({ error: err.message || 'Pipeline simulation error' });
  }
});

// Interactive HTML UI for live demo and testing
app.get('/', (_req: Request, res: Response) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FounderOS — Startup Accelerator Operating System</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen">
  <div class="max-w-6xl mx-auto px-6 py-10">
    <header class="flex flex-col md:flex-row md:items-center justify-between pb-8 border-b border-slate-800 gap-4">
      <div>
        <div class="flex items-center gap-3">
          <span class="text-3xl">🚀</span>
          <h1 class="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">FounderOS</h1>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-blue-900/60 text-blue-300 border border-blue-700/50">GCP Cloud Run</span>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-700/50">SDG 8: Decent Work</span>
        </div>
        <p class="text-slate-400 mt-2 text-sm">Operating System for Startup Accelerators: Multi-Agent Admissions, Mentor Matching & Portfolio Intelligence.</p>
      </div>
      <div class="flex items-center gap-3">
        <select id="providerSelect" class="bg-slate-900 border border-slate-700 text-xs rounded-lg px-3 py-2 text-slate-200">
          <option value="simulation">Mode: Simulation (Local Engine)</option>
          <option value="nvidia">NVIDIA NIM (Llama-3.1-70B)</option>
          <option value="gemini">Google Gemini (Gemini 1.5 Flash)</option>
          <option value="claude">Anthropic Claude (3.5 Sonnet)</option>
        </select>
        <button onclick="runPipeline()" id="runBtn" class="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <i class="fa-solid fa-play"></i> Run Live Pipeline
        </button>
      </div>
    </header>

    <main class="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
      <!-- Agent 1 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs uppercase font-bold tracking-wider text-blue-400">Agent 1</span>
            <span class="text-xs px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">Scorer</span>
          </div>
          <h3 class="text-lg font-bold text-slate-100 mb-2">Application Scorer</h3>
          <p class="text-xs text-slate-400">Scores startup applicants against the 100-point rubric with strict SDG 8 validation.</p>
          <div id="scorerResult" class="mt-4 p-3 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to score. Click "Run Live Pipeline".
          </div>
        </div>
      </div>

      <!-- Agent 2 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs uppercase font-bold tracking-wider text-indigo-400">Agent 2</span>
            <span class="text-xs px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">Matcher</span>
          </div>
          <h3 class="text-lg font-bold text-slate-100 mb-2">Mentor Matcher</h3>
          <p class="text-xs text-slate-400">Semantic pairing of accepted founders with industry domain mentors and discussion agendas.</p>
          <div id="matcherResult" class="mt-4 p-3 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to match mentors.
          </div>
        </div>
      </div>

      <!-- Agent 3 Card -->
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs uppercase font-bold tracking-wider text-purple-400">Agent 3</span>
            <span class="text-xs px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">Analyst</span>
          </div>
          <h3 class="text-lg font-bold text-slate-100 mb-2">Portfolio Analyst</h3>
          <p class="text-xs text-slate-400">Monitors batch runway, burn rate, and SDG job generation with automated risk flags.</p>
          <div id="analystResult" class="mt-4 p-3 bg-slate-950/70 rounded-lg text-xs font-mono text-slate-300 border border-slate-800/80 min-h-[140px] overflow-auto">
            Ready to compute cohort health.
          </div>
        </div>
      </div>
    </main>

    <!-- Raw Output Details -->
    <section class="mt-8 bg-slate-900/50 border border-slate-800 rounded-xl p-6">
      <div class="flex items-center justify-between mb-3">
        <h4 class="text-sm font-semibold uppercase tracking-wider text-slate-400">Full Execution Payload (JSON)</h4>
        <span id="execMeta" class="text-xs text-slate-500 font-mono">Status: Idle</span>
      </div>
      <pre id="jsonDump" class="bg-slate-950 p-4 rounded-lg text-xs font-mono text-emerald-400/90 overflow-x-auto max-h-96 border border-slate-800">Waiting for trigger...</pre>
    </section>
  </div>

  <script>
    async function runPipeline() {
      const btn = document.getElementById('runBtn');
      const provider = document.getElementById('providerSelect').value;
      const execMeta = document.getElementById('execMeta');
      
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Running Agents...';
      execMeta.innerText = 'Status: Agents executing with provider: ' + provider;

      try {
        const res = await fetch('/api/v1/orchestrator/demo-pipeline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider })
        });
        const data = await res.json();

        // Populate Scorer Box
        const score = data.steps.applicationScoring;
        document.getElementById('scorerResult').innerHTML = \`
          <div class="font-bold text-blue-300 text-sm mb-1">\${score.startupName}</div>
          <div class="flex items-center gap-2 mb-2">
            <span class="px-2 py-0.5 rounded bg-blue-900/80 font-bold">\${score.overallScore}/100</span>
            <span class="text-emerald-400 font-semibold">\${score.recommendation}</span>
          </div>
          <div class="text-slate-300 mb-2">\${score.executiveSummary}</div>
          <div class="text-slate-400 text-[11px]">Strengths: \${score.strengths.slice(0, 2).join(' • ')}</div>
        \`;

        // Populate Matcher Box
        const match = data.steps.mentorMatching;
        document.getElementById('matcherResult').innerHTML = match.topMatches.map(m => \`
          <div class="mb-2 pb-2 border-b border-slate-800/80 last:border-0">
            <div class="font-bold text-indigo-300">\${m.mentorName} <span class="text-emerald-400 text-[11px]">(\${m.matchScore}% match)</span></div>
            <div class="text-slate-300 text-[11px]">\${m.matchingRationale}</div>
          </div>
        \`).join('');

        // Populate Analyst Box
        const analyst = data.steps.cohortPortfolioHealth;
        document.getElementById('analystResult').innerHTML = \`
          <div class="font-bold text-purple-300 text-sm mb-1">Cohort Health: \${analyst.cohortHealthScore}/100</div>
          <div class="text-slate-300 mb-2">\${analyst.executiveSummary}</div>
          <div class="text-slate-400 text-[11px]">Jobs Created (SDG 8): <span class="text-emerald-400 font-bold">\${analyst.aggregateMetrics.totalJobsCreated}</span></div>
          <div class="text-slate-400 text-[11px]">Avg Runway: <span class="text-amber-300 font-bold">\${analyst.aggregateMetrics.avgRunwayMonths} mo</span></div>
        \`;

        // Full JSON dump
        document.getElementById('jsonDump').innerText = JSON.stringify(data, null, 2);
        execMeta.innerText = 'Completed successfully at ' + new Date().toLocaleTimeString();
      } catch (err) {
        document.getElementById('jsonDump').innerText = 'Error: ' + err.message;
        execMeta.innerText = 'Failed: ' + err.message;
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-play"></i> Run Live Pipeline';
      }
    }
  </script>
</body>
</html>`);
});

app.listen(port, () => {
  console.log(`[FounderOS] Orchestrator API running on http://localhost:${port}`);
  console.log(`[FounderOS] Health check available at http://localhost:${port}/health`);
  console.log(`[FounderOS] AI Provider mode: ${process.env.AI_PROVIDER || 'simulation'}`);
});
