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
  localCurrencyCode?: string; // e.g. "KES", "NGN", "GHS", "BRL", "USD"
  localCurrencyRevenueRatio?: number; // e.g. 0.85 = 85% revenue in local currency
}

export interface FxShockSimulationResult {
  devaluationPercentage: number;
  unaffectedRunwayMonthsAvg: number;
  postShockRunwayMonthsAvg: number;
  runwayLossMonthsAvg: number;
  startupsFallingBelow90DaysRunway: string[];
  vulnerabilityIndex: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendedTreasuryActions: string[];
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
  fxStressTest?: FxShockSimulationResult;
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
    customModel?: string,
    simulateDevaluationPct: number = 25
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

    // FX Devaluation Stress-Test calculation
    const fxStress = this.calculateFxShock(startups, simulateDevaluationPct);

    const systemPrompt = `You are the FounderOS Portfolio Analyst Agent.
Analyze real-time startup cohort performance metrics for accelerator leaders.
Identify high-risk ventures (e.g. runway < 3 months), break-out stars, and operational bottlenecks.
Evaluate alignment with SDG 8 (Decent Work & Economic Growth) and multi-currency macroeconomic resilience.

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
Aggregates: Combined MRR: $${combinedMrr}, Avg MoM Growth: ${avgGrowth}%, Avg Runway: ${avgRunway} months, Jobs: ${totalJobs}
FX Stress Shock: -${simulateDevaluationPct}% local currency devaluation drops runway from ${fxStress.unaffectedRunwayMonthsAvg} to ${fxStress.postShockRunwayMonthsAvg} months.`;

    const response = await aiProviderService.complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      {
        agentKey: 'portfolio-analyst',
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
      fxStressTest: fxStress,
      acceleratorDirectorTakeaways: parsed.acceleratorDirectorTakeaways || [],
      analyzedBy: {
        provider: response.provider,
        model: response.model,
        timestamp: new Date().toISOString(),
      },
    };
  }

  public calculateFxShock(
    startups: StartupCohortMetric[],
    devaluationPct: number = 25
  ): FxShockSimulationResult {
    const shockFactor = 1 - devaluationPct / 100;
    const criticalBelow3Months: string[] = [];

    let totalBaseRunway = 0;
    let totalShockedRunway = 0;

    startups.forEach(s => {
      const baseRunway = s.monthlyBurn > 0 ? s.cashInBank / s.monthlyBurn : 12;
      totalBaseRunway += baseRunway;

      // Local currency revenue devalues, effectively increasing net monthly burn in USD equivalent
      const localRatio = s.localCurrencyRevenueRatio ?? 0.8; // default 80% local revenue
      const postShockMrr = s.mrr * (1 - localRatio + localRatio * shockFactor);
      const effectiveBurn = Math.max(1000, s.monthlyBurn + (s.mrr - postShockMrr));
      const postShockRunway = s.cashInBank / effectiveBurn;

      totalShockedRunway += postShockRunway;

      if (postShockRunway < 3.0) {
        criticalBelow3Months.push(s.name);
      }
    });

    const avgBase = Number((totalBaseRunway / Math.max(1, startups.length)).toFixed(1));
    const avgShocked = Number((totalShockedRunway / Math.max(1, startups.length)).toFixed(1));
    const loss = Number((avgBase - avgShocked).toFixed(1));

    let vulnerability: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
    if (criticalBelow3Months.length >= 2 || loss >= 3.0) vulnerability = 'CRITICAL';
    else if (criticalBelow3Months.length >= 1 || loss >= 1.5) vulnerability = 'HIGH';
    else if (loss >= 0.8) vulnerability = 'MEDIUM';

    return {
      devaluationPercentage: devaluationPct,
      unaffectedRunwayMonthsAvg: avgBase,
      postShockRunwayMonthsAvg: avgShocked,
      runwayLossMonthsAvg: loss,
      startupsFallingBelow90DaysRunway: criticalBelow3Months,
      vulnerabilityIndex: vulnerability,
      recommendedTreasuryActions: [
        'Mandate US Dollar stablecoin (USDC) treasury accounts for seed capital reserves.',
        'Index enterprise B2B SaaS contracts to real-time central bank exchange rates.',
        'Diversify into pan-regional cross-border revenues (AfCFTA corridor settlement).',
      ],
    };
  }
}

export const portfolioAnalystAgent = new PortfolioAnalystAgent();
