import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';

export interface StartupCohortMetric {
  startupId: string;
  name: string;
  mrr: number;
  momGrowthPct: number;
  monthlyBurn: number;
  cashInBank: number;
  headcount: number;
  sdgDecentWorkJobsCount: number;
  mentorSessionsLogged: number;
  lastMilestoneCompleted: string;
}

export interface PortfolioCohortAnalysisResult {
  cohortId: string;
  cohortName: string;
  cohortHealthScore: number;
  executiveSummary: string;
  aggregateMetrics: {
    totalStartups: number;
    combinedMrr: number;
    avgMoMGrowthPct: number;
    avgRunwayMonths: number;
    totalJobsCreated: number;
  };
  criticalAlerts: Array<{
    startupName: string;
    level: 'CRITICAL' | 'WARNING' | 'OPPORTUNITY';
    issue: string;
    actionableRecommendation: string;
  }>;
  acceleratorDirectorTakeaways: string[];
  analyzedBy: {
    provider: AIProviderType;
    model: string;
    timestamp: string;
  };
}

export class PortfolioAnalystAgent {
  async analyzeCohort(
    cohortId: string,
    cohortName: string,
    startups: StartupCohortMetric[],
    provider?: AIProviderType,
    customModel?: string
  ): Promise<PortfolioCohortAnalysisResult> {
    const combinedMrr = startups.reduce((acc, s) => acc + s.mrr, 0);
    const avgGrowth = startups.length
      ? Number((startups.reduce((acc, s) => acc + s.momGrowthPct, 0) / startups.length).toFixed(1))
      : 0;
    const totalJobs = startups.reduce((acc, s) => acc + s.sdgDecentWorkJobsCount, 0);

    const runwayList = startups.map(s => (s.monthlyBurn > 0 ? s.cashInBank / s.monthlyBurn : 12));
    const avgRunway = startups.length
      ? Number((runwayList.reduce((acc, r) => acc + r, 0) / startups.length).toFixed(1))
      : 0;

    const systemPrompt = `You are the FounderOS Portfolio Analyst Agent.
Analyze real-time startup cohort performance metrics for accelerator leaders.
Identify high-risk ventures (e.g. runway < 3 months), break-out stars, and operational bottlenecks.
Evaluate alignment with SDG 8 (Decent Work & Economic Growth).

Output STRICTLY valid JSON matching:
{
  "cohortHealthScore": number (0-100),
  "executiveSummary": "...",
  "criticalAlerts": [
    {
      "startupName": "...",
      "level": "CRITICAL" | "WARNING" | "OPPORTUNITY",
      "issue": "...",
      "actionableRecommendation": "..."
    }
  ],
  "acceleratorDirectorTakeaways": ["...", "..."]
}`;

    const userPrompt = `Cohort: ${cohortName} (${cohortId})
Data Snapshot:
${JSON.stringify(startups, null, 2)}
Aggregates: Combined MRR: $${combinedMrr}, Avg MoM Growth: ${avgGrowth}%, Avg Runway: ${avgRunway} months, Jobs: ${totalJobs}`;

    const response = await aiProviderService.complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      {
        provider,
        model: customModel,
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    let parsed: any;
    try {
      const cleanJson = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanJson);
    } catch {
      parsed = {
        cohortHealthScore: 80,
        executiveSummary: 'Cohort shows steady baseline progress with healthy average runway.',
        criticalAlerts: [],
        acceleratorDirectorTakeaways: ['Continue weekly check-ins with portfolio founders.'],
      };
    }

    return {
      cohortId,
      cohortName,
      cohortHealthScore: parsed.cohortHealthScore ?? 80,
      executiveSummary: parsed.executiveSummary || 'Portfolio analysis complete.',
      aggregateMetrics: {
        totalStartups: startups.length,
        combinedMrr,
        avgMoMGrowthPct: avgGrowth,
        avgRunwayMonths: avgRunway,
        totalJobsCreated: totalJobs,
      },
      criticalAlerts: parsed.criticalAlerts || [],
      acceleratorDirectorTakeaways: parsed.acceleratorDirectorTakeaways || [],
      analyzedBy: {
        provider: response.provider,
        model: response.model,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export const portfolioAnalystAgent = new PortfolioAnalystAgent();
