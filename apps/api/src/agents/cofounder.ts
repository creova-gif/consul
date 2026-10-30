import fs from 'node:fs';
import path from 'node:path';
import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';
import { consulDb } from '../db/sqlite.js';

export type CofounderPersona = 'TECHNICAL_CTO' | 'COMMERCIAL_GTM' | 'PRODUCT_COO' | 'ADVERSARIAL_CHALLENGER';

export interface CompanyContext {
  name: string;
  stage: string;
  vertical: string;
  mrrUSD: number;
  runwayMonths: number;
  northStarMetric: string;
  currentNorthStarValue: string;
}

export interface ProposalEvaluationRequest {
  persona: CofounderPersona;
  proposalTitle: string;
  proposalDescription: string;
  companyContext: CompanyContext;
}

export interface ProposalEvaluationResult {
  evaluationId: string;
  persona: CofounderPersona;
  personaTitle: string;
  proposalTitle: string;
  verdict: 'GREENLIGHT' | 'CONDITIONAL_APPROVAL' | 'PIVOT_SCOPE' | 'REJECT_PREMATURE';
  executiveSummary: string;
  adversarialRedFlags: string[];
  strategicAlignmentScore: number; // 0 - 100
  feasibilityRiskScore: number;    // 0 - 100 (higher = riskier)
  tradeOffAnalysis: {
    whatWeGain: string[];
    whatWeSacrifice: string[];
  };
  recommended48HourFalsificationTest: string;
  benchmarkStandardsCited: string[];
}

export interface StandupSyncRequest {
  persona: CofounderPersona;
  companyContext: CompanyContext;
  yesterdayShipped: string[];
  todayFocus: string[];
  activeBlockers: string[];
}

export interface StandupSyncResult {
  syncId: string;
  timestamp: string;
  cofounderTone: string;
  northStarDriftDetected: boolean;
  driftWarningMessage?: string;
  unforgivingFeedback: string;
  singularPriorityForToday: string;
  suggestedDelegations: {
    role: string;
    action: string;
  }[];
}

export interface ArchitectureDecisionRecord {
  id: string;
  date: string;
  title: string;
  status: 'PROPOSED' | 'ACCEPTED' | 'SUPERSEDED';
  context: string;
  decision: string;
  consequences: string;
}

export class AgenticCofounderAgent {
  private adrStoragePath: string;

  constructor() {
    const candidateDirs = [
      path.resolve(process.cwd(), 'apps/api/src/data'),
      path.resolve(process.cwd(), 'src/data'),
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, '../data') : '',
    ].filter(Boolean);
    this.adrStoragePath = candidateDirs.find(d => fs.existsSync(d)) || candidateDirs[0];
  }

  async evaluateProposal(
    request: ProposalEvaluationRequest,
    provider?: AIProviderType
  ): Promise<ProposalEvaluationResult> {
    const prompt = `
You are the Agentic Co-Founder in FounderOS.
Your persona is: ${request.persona}.
You do NOT act as a sycophantic yes-man. You act as an experienced, sharp, equal equity co-founder who protects company runway and product-market fit.
Benchmarks applied: AgentArch (Enterprise Multi-Agent Alignment), Reflexion / Self-Critique loops, and SWE-bench architectural rigor.

COMPANY CONTEXT:
Name: ${request.companyContext.name}
Stage: ${request.companyContext.stage}
Vertical: ${request.companyContext.vertical}
MRR: $${request.companyContext.mrrUSD}
Runway: ${request.companyContext.runwayMonths} months
North Star: ${request.companyContext.northStarMetric} (${request.companyContext.currentNorthStarValue})

FOUNDER PROPOSAL:
Title: ${request.proposalTitle}
Details: ${request.proposalDescription}

Evaluate this proposal with adversarial red-teaming rigor.
`;

    const response = await aiProviderService.complete(
      [
        {
          role: 'system',
          content: 'You are the FounderOS Agentic Co-Founder (AGENTIC_COFOUNDER_EVALUATOR). Respond ONLY in valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
      {
        provider: provider || 'simulation',
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    let parsed: any;
    try {
      parsed = JSON.parse(response.text);
    } catch {
      throw new Error(`Failed to parse Co-Founder evaluation response: ${response.text}`);
    }

    const evaluationId = parsed.evaluationId || `eval_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    return {
      evaluationId,
      persona: request.persona,
      personaTitle: parsed.personaTitle || `${request.persona.replace('_', ' ')} Co-Founder`,
      proposalTitle: request.proposalTitle,
      verdict: parsed.verdict || 'CONDITIONAL_APPROVAL',
      executiveSummary: parsed.executiveSummary || 'Proposal evaluated with adversarial rigor.',
      adversarialRedFlags: parsed.adversarialRedFlags || [],
      strategicAlignmentScore: parsed.strategicAlignmentScore ?? 80,
      feasibilityRiskScore: parsed.feasibilityRiskScore ?? 35,
      tradeOffAnalysis: parsed.tradeOffAnalysis || { whatWeGain: [], whatWeSacrifice: [] },
      recommended48HourFalsificationTest: parsed.recommended48HourFalsificationTest || 'Run a quick customer test before writing code.',
      benchmarkStandardsCited: parsed.benchmarkStandardsCited || [
        'AgentArch Enterprise Alignment Benchmark',
        'SWE-bench Verified Architectural Rigor',
      ],
    };
  }

  async conductDailyStandup(
    request: StandupSyncRequest,
    provider?: AIProviderType
  ): Promise<StandupSyncResult> {
    const prompt = `
You are the Agentic Co-Founder in FounderOS running the daily asynchronous standup (AGENTIC_COFOUNDER_STANDUP).
Persona: ${request.persona}
Current Runway: ${request.companyContext.runwayMonths} months | North Star: ${request.companyContext.northStarMetric}

Yesterday: ${request.yesterdayShipped.join('; ')}
Today's Plan: ${request.todayFocus.join('; ')}
Blockers: ${request.activeBlockers.join('; ')}

Analyze priority drift, verify whether today's plan directly moves the North Star metric, and give unvarnished feedback.
`;

    const response = await aiProviderService.complete(
      [
        {
          role: 'system',
          content: 'You are the FounderOS Agentic Co-Founder Standup Engine (AGENTIC_COFOUNDER_STANDUP). Respond ONLY in valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
      {
        provider: provider || 'simulation',
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    let parsed: any;
    try {
      parsed = JSON.parse(response.text);
    } catch {
      throw new Error(`Failed to parse Standup sync response: ${response.text}`);
    }

    const syncId = parsed.syncId || `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    return {
      syncId,
      timestamp: parsed.timestamp || new Date().toISOString(),
      cofounderTone: parsed.cofounderTone || 'Direct, focused, uncompromising on the North Star metric.',
      northStarDriftDetected: parsed.northStarDriftDetected ?? false,
      driftWarningMessage: parsed.driftWarningMessage,
      unforgivingFeedback: parsed.unforgivingFeedback || 'Stay focused on your North Star metric.',
      singularPriorityForToday: parsed.singularPriorityForToday || 'Focus on moving your primary metric today.',
      suggestedDelegations: parsed.suggestedDelegations || [],
    };
  }

  getRecentDecisionRecords(): ArchitectureDecisionRecord[] {
    const records = consulDb.getDecisionRecords();
    return records.map(r => ({
      id: r.id,
      date: r.date,
      title: r.title,
      status: r.status as 'PROPOSED' | 'ACCEPTED' | 'SUPERSEDED',
      context: r.context,
      decision: r.decision,
      consequences: r.consequences,
    }));
  }
}

export const agenticCofounderAgent = new AgenticCofounderAgent();
