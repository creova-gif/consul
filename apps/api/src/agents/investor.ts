import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';

export interface InvestorProfile {
  id: string;
  name: string;
  firmName: string;
  thesis: string;
  typicalCheckSizeMinUSD: number;
  typicalCheckSizeMaxUSD: number;
  sectors: string[];
  geographies: string[];
  sdgImpactFocus: boolean;
}

export interface InvestorMatch {
  investorId: string;
  investorName: string;
  firmName: string;
  matchScore: number;
  thesisAlignmentRationale: string;
  recommendedIntroBlurb: string;
}

export interface DealCapsule {
  startupName: string;
  tagline: string;
  keyMetrics: {
    mrrUSD: number;
    momGrowthPct: number;
    sdg8JobsCreated: number;
    cashRunwayMonths: number;
  };
  askUSD: number;
  useOfFunds: string[];
  executivePitchSummary: string;
}

export interface RbfUnderwritingOffer {
  maxRecommendedAdvanceUSD: number;
  repaymentCapMultiple: number; // e.g. 1.15x
  monthlyRevenueSharePct: number; // e.g. 6% of top-line
  estimatedPayoffMonths: number;
  creditRiskTier: 'PRIME_A' | 'GROWTH_B' | 'EARLY_C';
  matchingLenders: string[];
  underwritingNotes: string;
}

export interface InvestorMatchingResult {
  startupId: string;
  startupName: string;
  dealCapsule: DealCapsule;
  topInvestorMatches: InvestorMatch[];
  rbfUnderwriting?: RbfUnderwritingOffer;
  matchedBy: {
    provider: AIProviderType;
    model: string;
    timestamp: string;
  };
}

export class InvestorMatcherAgent {
  async matchInvestors(
    startup: {
      id: string;
      name: string;
      tagline: string;
      sector: string;
      geography: string;
      mrrUSD: number;
      momGrowthPct: number;
      sdg8JobsCreated: number;
      cashRunwayMonths: number;
      targetRaiseUSD: number;
    },
    investorPool: InvestorProfile[],
    provider?: AIProviderType,
    customModel?: string
  ): Promise<InvestorMatchingResult> {
    const systemPrompt = `You are the FounderOS Investor Matcher Agent.
Your job is to:
1. Synthesize verified startup metrics into an investor Deal Capsule.
2. Match the startup with the most thesis-aligned seed/angel investors based on check size, geography, sector, and SDG 8 impact focus.
3. Draft a high-conversion 2-sentence warm introduction blurb for accelerator directors.

Output STRICTLY valid JSON matching:
{
  "dealCapsule": {
    "startupName": "...",
    "tagline": "...",
    "keyMetrics": {
      "mrrUSD": number,
      "momGrowthPct": number,
      "sdg8JobsCreated": number,
      "cashRunwayMonths": number
    },
    "askUSD": number,
    "useOfFunds": ["...", "..."],
    "executivePitchSummary": "..."
  },
  "topInvestorMatches": [
    {
      "investorId": "...",
      "investorName": "...",
      "firmName": "...",
      "matchScore": number (0-100),
      "thesisAlignmentRationale": "...",
      "recommendedIntroBlurb": "..."
    }
  ]
}`;

    const userPrompt = `Startup:
- Name: ${startup.name}
- Tagline: ${startup.tagline}
- Sector: ${startup.sector}
- Geography: ${startup.geography}
- MRR: $${startup.mrrUSD}
- MoM Growth: ${startup.momGrowthPct}%
- SDG 8 Jobs Created: ${startup.sdg8JobsCreated}
- Runway: ${startup.cashRunwayMonths} months
- Target Raise: $${startup.targetRaiseUSD}

Investor Pool:
${JSON.stringify(investorPool, null, 2)}`;

    const response = await aiProviderService.complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      {
        agentKey: 'investor-matcher',
        provider,
        model: customModel,
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    const capsuleFallback = () => ({
      dealCapsule: {
        startupName: startup.name,
        tagline: startup.tagline,
        keyMetrics: {
          mrrUSD: startup.mrrUSD,
          momGrowthPct: startup.momGrowthPct,
          sdg8JobsCreated: startup.sdg8JobsCreated,
          cashRunwayMonths: startup.cashRunwayMonths,
        },
        askUSD: startup.targetRaiseUSD,
        useOfFunds: ['Scale regional distribution', 'Expand engineering team'],
        executivePitchSummary: `${startup.name} is scaling rapidly in ${startup.sector} with proven MoM growth and verified job creation under SDG 8.`,
      },
      topInvestorMatches: investorPool.slice(0, 2).map((inv, idx) => ({
        investorId: inv.id,
        investorName: inv.name,
        firmName: inv.firmName,
        matchScore: 92 - idx * 6,
        thesisAlignmentRationale: `Matches ${inv.firmName}'s focus on ${inv.sectors.join(', ')} and check size of $${inv.typicalCheckSizeMinUSD / 1000}k-$${inv.typicalCheckSizeMaxUSD / 1000}k.`,
        recommendedIntroBlurb: `I wanted to connect you with ${startup.name}, a standout from our current cohort with $${startup.mrrUSD} MRR and ${startup.momGrowthPct}% MoM growth.`,
      })),
    });

    let parsed: any;
    if (response.provider === 'simulation') {
      // Simulation gets deterministic, pool-derived output — never canned
      // startups, investors, or metrics that don't exist.
      parsed = capsuleFallback();
    } else {
      try {
        const cleanJson = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        parsed = JSON.parse(cleanJson);
      } catch {
        parsed = capsuleFallback();
      }
      // Hallucination guard: only investors actually in the pool may be matched.
      const poolIds = new Set(investorPool.map(i => i.id));
      const poolNames = new Set(investorPool.flatMap(i => [i.name, i.firmName]));
      parsed.topInvestorMatches = (parsed.topInvestorMatches || []).filter(
        (m: any) => poolIds.has(m.investorId) || poolNames.has(m.investorName) || poolNames.has(m.firmName)
      );
    }

    // Automated Revenue-Based Financing (RBF) Underwriting calculation
    const rbfUnderwriting = this.underwriteRbfAdvance(startup.mrrUSD, startup.momGrowthPct);

    return {
      startupId: startup.id,
      startupName: startup.name,
      dealCapsule: parsed.dealCapsule || {
        startupName: startup.name,
        tagline: startup.tagline,
        keyMetrics: {
          mrrUSD: startup.mrrUSD,
          momGrowthPct: startup.momGrowthPct,
          sdg8JobsCreated: startup.sdg8JobsCreated,
          cashRunwayMonths: startup.cashRunwayMonths,
        },
        askUSD: startup.targetRaiseUSD,
        useOfFunds: ['Go-to-market scaling'],
        executivePitchSummary: `${startup.name} investment capsule`,
      },
      topInvestorMatches: parsed.topInvestorMatches || [],
      rbfUnderwriting,
      matchedBy: {
        provider: response.provider,
        model: response.model,
        timestamp: new Date().toISOString(),
      },
    };
  }

  public underwriteRbfAdvance(mrrUSD: number, momGrowthPct: number): RbfUnderwritingOffer {
    // Standard RBF: advance up to 3x monthly recurring revenue
    const advanceMultiplier = momGrowthPct > 15 ? 3.5 : momGrowthPct > 5 ? 2.5 : 1.5;
    const maxAdvance = Math.round(mrrUSD * advanceMultiplier);
    const tier: 'PRIME_A' | 'GROWTH_B' | 'EARLY_C' =
      momGrowthPct >= 20 && mrrUSD >= 5000 ? 'PRIME_A' : mrrUSD >= 3000 ? 'GROWTH_B' : 'EARLY_C';

    const revenueSharePct = tier === 'PRIME_A' ? 5.0 : tier === 'GROWTH_B' ? 7.0 : 9.0;
    const capMultiple = tier === 'PRIME_A' ? 1.12 : tier === 'GROWTH_B' ? 1.18 : 1.25;

    return {
      maxRecommendedAdvanceUSD: Math.max(10000, maxAdvance),
      repaymentCapMultiple: capMultiple,
      monthlyRevenueSharePct: revenueSharePct,
      estimatedPayoffMonths: Math.round((maxAdvance * capMultiple) / (mrrUSD * (revenueSharePct / 100))),
      creditRiskTier: tier,
      matchingLenders: [
        'Untapped Global (Smart Asset Financing)',
        'Founders Factory Africa Debt Facility',
        'Lighter Capital / Capchase Global',
      ],
      underwritingNotes: `Qualified for up to $${maxAdvance.toLocaleString()} non-dilutive working capital based on verified $${mrrUSD.toLocaleString()} MRR and ${momGrowthPct}% MoM velocity.`,
    };
  }
}

export const investorMatcherAgent = new InvestorMatcherAgent();
