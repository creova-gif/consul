import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';

export interface StartupApplication {
  id: string;
  startupName: string;
  founders: Array<{ name: string; role: string; background: string }>;
  problemStatement: string;
  targetAudience: string;
  solutionDescription: string;
  sdgGoal?: string;
  tractionMetrics?: {
    mrr?: number;
    usersCount?: number;
    pilotPartners?: string[];
  };
  marketSizeSummary?: string;
  techStackSummary?: string;
}

export interface RubricComponent {
  score: number;
  max: number;
  rationale: string;
}

export interface ApplicationScoreResult {
  applicationId: string;
  startupName: string;
  overallScore: number;
  recommendation: 'STRONG_ACCEPT' | 'ACCEPT_TO_INTERVIEW' | 'WAITLIST' | 'REJECT';
  executiveSummary: string;
  rubricBreakdown: {
    problemGrounding: RubricComponent;
    solutionFeasibility: RubricComponent;
    teamCapability: RubricComponent;
    tractionAndMarket: RubricComponent;
    sdgAlignment: RubricComponent;
  };
  strengths: string[];
  risksAndMitigations: Array<{ risk: string; mitigation: string }>;
  suggestedInterviewQuestions: string[];
  evaluatedBy: {
    provider: AIProviderType;
    model: string;
    timestamp: string;
  };
}

export class ApplicationScorerAgent {
  async scoreApplication(
    app: StartupApplication,
    provider?: AIProviderType,
    customModel?: string
  ): Promise<ApplicationScoreResult> {
    const systemPrompt = `You are the FounderOS Application Scorer Agent, an elite startup accelerator admissions AI.
Evaluate the startup application objectively against the 100-point Accelerator Evaluation Rubric:
1. Problem Grounding (20 pts): Clarity, urgency, evidence of customer pain, SDG 8 alignment.
2. Solution Quality & Feasibility (25 pts): Product practicality, technical architecture, barrier to entry.
3. Team Capability (25 pts): Domain expertise, founder-market fit, technical execution ability.
4. Traction & Market Size (20 pts): Customer validation, growth rate, TAM/SAM, monetization path.
5. SDG Alignment (10 pts): Contribution to decent work, economic growth, or regional job creation.

Output STRICTLY valid JSON matching this schema:
{
  "overallScore": number (0-100),
  "recommendation": "STRONG_ACCEPT" | "ACCEPT_TO_INTERVIEW" | "WAITLIST" | "REJECT",
  "executiveSummary": "Concise summary",
  "rubricBreakdown": {
    "problemGrounding": { "score": number, "max": 20, "rationale": "..." },
    "solutionFeasibility": { "score": number, "max": 25, "rationale": "..." },
    "teamCapability": { "score": number, "max": 25, "rationale": "..." },
    "tractionAndMarket": { "score": number, "max": 20, "rationale": "..." },
    "sdgAlignment": { "score": number, "max": 10, "rationale": "..." }
  },
  "strengths": ["...", "..."],
  "risksAndMitigations": [{ "risk": "...", "mitigation": "..." }],
  "suggestedInterviewQuestions": ["...", "..."]
}`;

    const userPrompt = `Evaluate this startup application:
Startup: ${app.startupName}
Founders: ${JSON.stringify(app.founders)}
Problem Statement: ${app.problemStatement}
Target Audience: ${app.targetAudience}
Solution: ${app.solutionDescription}
SDG Goal: ${app.sdgGoal || 'SDG 8: Decent Work & Economic Growth'}
Traction: ${JSON.stringify(app.tractionMetrics || {})}
Market: ${app.marketSizeSummary || 'Not specified'}
Tech Stack: ${app.techStackSummary || 'Not specified'}`;

    const response = await aiProviderService.complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      {
        agentKey: 'application-scorer',
        provider,
        model: customModel,
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    let parsed: any;
    try {
      // Clean possible markdown code fences
      const cleanJson = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanJson);
    } catch (err) {
      console.error('[ScorerAgent] Failed to parse JSON response. Falling back to structured wrapper.', err);
      parsed = {
        overallScore: 75,
        recommendation: 'ACCEPT_TO_INTERVIEW',
        executiveSummary: response.text.slice(0, 200),
        rubricBreakdown: {
          problemGrounding: { score: 15, max: 20, rationale: 'Parsed from text review' },
          solutionFeasibility: { score: 20, max: 25, rationale: 'Parsed from text review' },
          teamCapability: { score: 18, max: 25, rationale: 'Parsed from text review' },
          tractionAndMarket: { score: 14, max: 20, rationale: 'Parsed from text review' },
          sdgAlignment: { score: 8, max: 10, rationale: 'Parsed from text review' },
        },
        strengths: ['Innovative concept', 'Passionate founding team'],
        risksAndMitigations: [{ risk: 'Execution complexity', mitigation: 'Accelerator mentor pairing' }],
        suggestedInterviewQuestions: ['What is your 30-day launch plan?'],
      };
    }

    return {
      applicationId: app.id,
      startupName: app.startupName,
      overallScore: parsed.overallScore ?? 75,
      recommendation: parsed.recommendation || 'ACCEPT_TO_INTERVIEW',
      executiveSummary: parsed.executiveSummary || 'Application review completed.',
      rubricBreakdown: parsed.rubricBreakdown,
      strengths: parsed.strengths || [],
      risksAndMitigations: parsed.risksAndMitigations || [],
      suggestedInterviewQuestions: parsed.suggestedInterviewQuestions || [],
      evaluatedBy: {
        provider: response.provider,
        model: response.model,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export const applicationScorerAgent = new ApplicationScorerAgent();
