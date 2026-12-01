import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';
import { IndustryVerticalId, VerticalPackRegistry } from './verticals.js';
import { redactPii } from '../utils/pii.js';

export interface CustomerInterviewRecord {
  intervieweeRole: string;
  organizationType: string; // e.g. "Community Hospital", "Tier-2 Bank", "Mid-size Logistics Fleet"
  rawNotesOrQuotes: string;
}

export interface CustomerDiscoveryValidationRequest {
  startupId: string;
  startupName: string;
  verticalId: IndustryVerticalId;
  problemHypothesis: string;
  proposedSolution: string;
  interviews: CustomerInterviewRecord[];
}

export interface CustomerDiscoveryValidationResult {
  startupId: string;
  startupName: string;
  verticalId: IndustryVerticalId;
  overallPmfRealityScore: number; // 0 to 100
  urgencyIndex: number; // 0 to 100 (Is this a hair-on-fire top-3 priority?)
  willingnessToPayScore: number; // 0 to 100 (Budget authority and proven spending behavior)
  falsePositiveComplimentRisk: 'LOW' | 'MODERATE' | 'CRITICAL';
  momTestViolations: string[];
  behavioralEvidence: {
    existingWorkaroundsObserved: string[];
    currentBudgetSpentUSD?: number;
    quoteEvidence: string;
  }[];
  verticalRiskAnalysis: {
    killerTrapStatus: 'MITIGATED' | 'AT_RISK' | 'UNADDRESSED';
    verticalTrapSummary: string;
    actionableWedgeStrategy: string;
  };
  recommendedNextExperiment: {
    experimentName: string;
    falsificationCriteria: string;
    executionTimeDays: number;
  };
}

export class CustomerDiscoveryValidatorAgent {
  async validateDiscovery(
    request: CustomerDiscoveryValidationRequest,
    provider?: AIProviderType
  ): Promise<CustomerDiscoveryValidationResult> {
    const verticalConfig = VerticalPackRegistry.getVertical(request.verticalId);

    const prompt = `
You are the FounderOS Product-Market Fit & Customer Discovery Validator Agent (Agent 7).
You apply the empirical Harvard Business School "False Start" prevention framework (Tom Eisenmann) and "The Mom Test" (Rob Fitzpatrick) to eliminate the #1 startup killer across all industries: building products nobody actually urgently needs or pays for.

STARTUP CONTEXT:
- Startup Name: ${request.startupName}
- Industry Vertical: ${verticalConfig.name} (Baseline Failure Rate: ${verticalConfig.baselineFailureRatePct}%)
- Vertical Killer Trap: ${verticalConfig.primaryKillerTrap}
- Stated Problem Hypothesis: "${request.problemHypothesis}"
- Proposed Solution: "${request.proposedSolution}"

CUSTOMERS INTERVIEWS / DISCOVERY EVIDENCE SUBMITTED (PII-Sanitized):
${request.interviews
  .map(
    (iv, idx) => {
      const sanitizedQuotes = redactPii(iv.rawNotesOrQuotes).sanitizedText;
      return `
[Interview ${idx + 1}]
- Role: ${iv.intervieweeRole} (${iv.organizationType})
- Sanitized Notes/Quotes: "${sanitizedQuotes}"`;
    }
  )
  .join('\n')}

EVALUATION RULES:
1. Filter out Polite Lies & Hypotheticals: "I would definitely buy this" or "That sounds amazing" have ZERO value. Only count past behavior (money spent, time wasted, workarounds built).
2. Check Hair-on-Fire Urgency: Is the prospect actively trying to solve this today with spreadsheets, manual labor, or broken tools?
3. Check Budget Authority: Does this role have discretionary purchasing power, or will they get blocked by procurement/committees?
4. Vertical-Specific Trap Check: Address the known killer trap for ${verticalConfig.name}.

Return your analysis as valid JSON matching this schema:
{
  "overallPmfRealityScore": number (0-100),
  "urgencyIndex": number (0-100),
  "willingnessToPayScore": number (0-100),
  "falsePositiveComplimentRisk": "LOW" | "MODERATE" | "CRITICAL",
  "momTestViolations": [
    "string: specific instances where founders asked for opinions instead of past facts"
  ],
  "behavioralEvidence": [
    {
      "existingWorkaroundsObserved": ["string"],
      "currentBudgetSpentUSD": number or null,
      "quoteEvidence": "string"
    }
  ],
  "verticalRiskAnalysis": {
    "killerTrapStatus": "MITIGATED" | "AT_RISK" | "UNADDRESSED",
    "verticalTrapSummary": "string",
    "actionableWedgeStrategy": "string: hyper-specific wedge to land the first paid customer"
  },
  "recommendedNextExperiment": {
    "experimentName": "string",
    "falsificationCriteria": "string: what result proves this hypothesis FALSE within 7-14 days",
    "executionTimeDays": number
  }
}
`;

    const response = await aiProviderService.complete(
      [
        {
          role: 'system',
          content: 'You are the FounderOS PMF & Customer Discovery Validator Agent. Respond ONLY in valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
      {
        agentKey: 'pmf-validator',
        provider: provider || 'simulation',
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    let parsed: any;
    try {
      parsed = JSON.parse(response.text);
    } catch (e) {
      throw new Error(`Failed to parse Validator response: ${response.text}`);
    }

    return {
      startupId: request.startupId,
      startupName: request.startupName,
      verticalId: request.verticalId,
      overallPmfRealityScore: parsed.overallPmfRealityScore ?? 72,
      urgencyIndex: parsed.urgencyIndex ?? 75,
      willingnessToPayScore: parsed.willingnessToPayScore ?? 68,
      falsePositiveComplimentRisk: parsed.falsePositiveComplimentRisk ?? 'MODERATE',
      momTestViolations: parsed.momTestViolations ?? [],
      behavioralEvidence: parsed.behavioralEvidence ?? [],
      verticalRiskAnalysis: {
        killerTrapStatus: parsed.verticalRiskAnalysis?.killerTrapStatus ?? 'AT_RISK',
        verticalTrapSummary: parsed.verticalRiskAnalysis?.verticalTrapSummary ?? verticalConfig.primaryKillerTrap,
        actionableWedgeStrategy: parsed.verticalRiskAnalysis?.actionableWedgeStrategy ?? 'Focus on high-pain subsegment with existing budget authority.',
      },
      recommendedNextExperiment: {
        experimentName: parsed.recommendedNextExperiment?.experimentName ?? 'Pre-Commitment Letter of Intent (LOI) Test',
        falsificationCriteria: parsed.recommendedNextExperiment?.falsificationCriteria ?? 'Fewer than 2 out of 5 interviewed prospects agree to sign a non-binding pilot LOI with price lock.',
        executionTimeDays: parsed.recommendedNextExperiment?.executionTimeDays ?? 10,
      },
    };
  }
}
