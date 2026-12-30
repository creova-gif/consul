import fs from 'node:fs';
import path from 'node:path';
import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';
import { consulDb } from '../db/sqlite.js';
import { ventureDigest } from '../venture-intel/service.js';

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
  companyContext?: CompanyContext;
  orgId?: string;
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
  companyContext?: CompanyContext;
  yesterdayShipped: string[];
  todayFocus: string[];
  activeBlockers: string[];
  orgId?: string;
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
    const root = process.cwd().includes(path.join('apps', 'api'))
      ? path.resolve(process.cwd(), '../..')
      : process.cwd();
    const candidateDirs = [
      path.resolve(root, '.consul/decisions'),
      path.resolve(root, 'data/decisions'),
      path.resolve(root, 'docs/decisions'),
    ];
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

${request.companyContext ? `COMPANY CONTEXT:
Name: ${request.companyContext.name}
Stage: ${request.companyContext.stage}
Vertical: ${request.companyContext.vertical}
MRR: $${request.companyContext.mrrUSD}
Runway: ${request.companyContext.runwayMonths} months
North Star: ${request.companyContext.northStarMetric} (${request.companyContext.currentNorthStarValue})

` : ''}FOUNDER PROPOSAL:
Title: ${request.proposalTitle}
Details: ${request.proposalDescription}
${request.orgId ? `\n${ventureDigest(request.orgId)}\n` : ''}
Evaluate this proposal with adversarial red-teaming rigor — check it against the venture state above: flag any recommendation that contradicts validated hypotheses or ignores pending evidence.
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
        agentKey: 'agentic-cofounder',
        provider: provider || 'simulation',
        orgId: request.orgId,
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
${request.companyContext ? `Current Runway: ${request.companyContext.runwayMonths} months | North Star: ${request.companyContext.northStarMetric}\n` : ''}

Yesterday: ${request.yesterdayShipped.join('; ')}
Today's Plan: ${request.todayFocus.join('; ')}
Blockers: ${request.activeBlockers.join('; ')}
${request.orgId ? `\n${ventureDigest(request.orgId)}\n` : ''}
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
        agentKey: 'cofounder-standup',
        provider: provider || 'simulation',
        orgId: request.orgId,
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

  createOrUpdateDecisionRecord(adr: Partial<ArchitectureDecisionRecord>): {
    record: ArchitectureDecisionRecord;
    markdownPath: string;
    gitCommitted: boolean;
    gitMessage?: string;
  } {
    const existing = this.getRecentDecisionRecords();
    const id = adr.id || `ADR-${String(existing.length + 1).padStart(3, '0')}`;
    const date = adr.date || new Date().toISOString().split('T')[0];
    const status = adr.status || 'PROPOSED';
    const title = adr.title || 'Untitled Architectural Decision';
    const context = adr.context || 'Context not specified.';
    const decision = adr.decision || 'Decision pending evaluation.';
    const consequences = adr.consequences || 'Consequences under review.';

    const fullRecord: ArchitectureDecisionRecord = {
      id,
      date,
      title,
      status,
      context,
      decision,
      consequences,
    };

    // 1. Insert into local SQLite WAL store
    consulDb.insertDecisionRecord({
      id,
      date,
      title,
      status,
      context,
      decision,
      consequences,
      created_at: new Date().toISOString(),
    });

    // 2. Ensure sovereign markdown storage in root .consul/decisions
    const root = process.cwd().includes(path.join('apps', 'api'))
      ? path.resolve(process.cwd(), '../..')
      : process.cwd();

    const candidateDirs = [
      path.resolve(root, '.consul/decisions'),
      path.resolve(root, 'docs/decisions'),
      path.resolve(root, 'data/decisions'),
    ];
    let targetDir = candidateDirs[0];
    try {
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
    } catch {
      targetDir = candidateDirs[1];
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
    }

    const safeFilename = `${id}.md`;
    const markdownPath = path.join(targetDir, safeFilename);

    const mdContent = `# ${id}: ${title}

- **Date:** ${date}
- **Status:** ${status}

## Context
${context}

## Decision
${decision}

## Consequences
${consequences}
`;

    fs.writeFileSync(markdownPath, mdContent, 'utf8');

    // 3. Automated Git Commit on ACCEPTED status
    let gitCommitted = false;
    let gitMessage: string | undefined;

    if (status === 'ACCEPTED') {
      try {
        const { execSync } = require('node:child_process');
        const commitMsg = `adr: ${id} - ${title.replace(/["$`\\]/g, '')} [accepted]`;
        execSync(`git add "${markdownPath}"`, { stdio: 'pipe' });
        execSync(`git commit -m "${commitMsg}"`, { stdio: 'pipe' });
        gitCommitted = true;
        gitMessage = commitMsg;
      } catch (err: any) {
        // Safe degrade if no git working tree changes or git is unavailable
        gitMessage = err.message;
      }
    }

    return {
      record: fullRecord,
      markdownPath,
      gitCommitted,
      gitMessage,
    };
  }
}

export const agenticCofounderAgent = new AgenticCofounderAgent();
