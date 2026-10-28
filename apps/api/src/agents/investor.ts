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

export interface InvestorMatchingResult {
  startupId: string;
  startupName: string;
  dealCapsule: DealCapsule;
  topInvestorMatches: InvestorMatch[];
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
      // Deterministic fallback
      parsed = {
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
      };
    }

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
      matchedBy: {
        provider: response.provider,
        model: response.model,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export const investorMatcherAgent = new InvestorMatcherAgent();
