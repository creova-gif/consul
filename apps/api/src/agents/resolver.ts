import fs from 'node:fs';
import path from 'node:path';
import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';

export interface SovereignSkillMetadata {
  id: string;
  name: string;
  role: string;
  category: string;
  markdownPath: string;
  description: string;
  operatingPrinciple: string;
  version: string;
  custom?: boolean;
}

export interface ParsedSkillFile {
  attrs: Record<string, string>;
  body: string;
}

/** Parse a `---` fenced frontmatter block into flat key: value attrs. */
export function parseSkillFrontmatter(content: string): ParsedSkillFile {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(content);
  if (!match) return { attrs: {}, body: content };
  const attrs: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (kv) attrs[kv[1]] = kv[2].trim();
  }
  return { attrs, body: content.slice(match[0].length) };
}

export function slugifySkillId(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export interface ResolverExecutionRequest {
  founderGoal: string;
  startupContext?: {
    name?: string;
    stage?: string;
    region?: string;
    vertical?: string;
  };
  /** Mode prompt assembly — injected directives from the run's ExecutionMode preset. */
  promptDirectives?: string[];
}

export interface ResolvedSkillTask {
  skillId: string;
  skillName: string;
  assignedRole: string;
  markdownSkillPath: string;
  executionObjective: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'BLOCKED';
  keyInsightsOrOutput: string[];
}

export interface ResolverExecutionResult {
  resolutionId: string;
  founderGoal: string;
  resolvedAt: string;
  primaryStrategicObjective: string;
  taskDecompositionPlan: ResolvedSkillTask[];
  executiveBriefing: string;
  sovereignWorkforceSummary: {
    skillsInvokedCount: number;
    estimatedHumanHeadcountEquivalent: number;
    burnSavingsMonthlyUSD: number;
  };
  recommendedImmediateActions: string[];
}

export class AutonomousResolverAgent {
  private skillsDir: string;
  private defaultSkills: SovereignSkillMetadata[] = [
    {
      id: 'customer-discovery',
      name: 'The Mom Test & Problem Urgency Validator',
      role: 'Chief Customer Officer',
      category: 'CUSTOMER_DISCOVERY',
      markdownPath: 'skills/customer-discovery.md',
      description: 'Audits customer interview notes, strips polite lies, and identifies true willingness to pay.',
      operatingPrinciple: 'The Mom Test (Fitzpatrick) & HBS False Start Prevention (Eisenmann)',
      version: '1.0.0',
    },
    {
      id: 'cfo-treasury',
      name: 'Capital Efficiency & FX Shock Engine',
      role: 'Chief Financial Officer',
      category: 'FINANCE_TREASURY',
      markdownPath: 'skills/cfo-treasury.md',
      description: 'Calculates Burn Multiple, Magic Number, runway cliffs, and stress-tests foreign currency devaluation.',
      operatingPrinciple: 'Bessemer Efficiency Score & Craft Ventures Capital Discipline',
      version: '1.0.0',
    },
    {
      id: 'regulatory-counsel',
      name: 'Cross-Border Compliance & Corporate Architect',
      role: 'General Counsel',
      category: 'LEGAL_REGULATORY',
      markdownPath: 'skills/regulatory-counsel.md',
      description: 'Maps Delaware C-Corp flips, AfCFTA trade rails, data residency, and central bank FinTech sandboxes.',
      operatingPrinciple: 'Pan-African Trade Protocols, GDPR/NDPR & Central Bank Regulatory Sandboxes',
      version: '1.0.0',
    },
    {
      id: 'growth-marketer',
      name: 'Wedge Strategy & Outbound Acquisition',
      role: 'Head of Growth',
      category: 'GROWTH_SALES',
      markdownPath: 'skills/growth-marketer.md',
      description: 'Engineers high-converting wedge offers, cold outbound sequences, and viral K-factor mechanics.',
      operatingPrinciple: 'Beachhead Wedge Strategy & Organic Virality',
      version: '1.0.0',
    },
    {
      id: 'venture-fundraiser',
      name: '10-Slide Deck & SAFE Cap Table Architect',
      role: 'Head of Capital Markets',
      category: 'VENTURE_CAPITAL',
      markdownPath: 'skills/venture-fundraiser.md',
      description: 'Generates institutional 10-slide decks, models Post-Money SAFEs, and audits MFN/pro-rata covenants.',
      operatingPrinciple: 'Y Combinator Post-Money SAFE Standard & Tier-1 VC Memos',
      version: '1.0.0',
    },
    {
      id: 'decent-work-auditor',
      name: 'UN SDG 8 Decent Work & Mobile Escrow Auditor',
      role: 'Chief Impact Officer',
      category: 'IMPACT_ESCROW',
      markdownPath: 'skills/decent-work-auditor.md',
      description: 'Audits living-wage employment contracts and triggers automated M-Pesa mobile money grant disbursements.',
      operatingPrinciple: 'UN Sustainable Development Goal 8 & Telecom Daraja B2C Protocol',
      version: '1.0.0',
    },
  ];

  constructor() {
    const root = process.cwd().includes(path.join('apps', 'api'))
      ? path.resolve(process.cwd(), '../..')
      : process.cwd();

    const candidateDirs = [
      path.resolve(root, '.consul/skills'),
      path.resolve(root, 'apps/api/src/skills'),
      path.resolve(process.cwd(), 'src/skills'),
      path.resolve(process.cwd(), 'dist/skills'),
      typeof __dirname !== 'undefined' ? path.resolve(__dirname, '../skills') : '',
    ].filter(Boolean);
    this.skillsDir = candidateDirs.find(d => fs.existsSync(d)) || candidateDirs[0];
  }

  listSkills(): SovereignSkillMetadata[] {
    return [...this.defaultSkills, ...this.scanCustomSkills()];
  }

  getSkillContract(skillId: string): SovereignSkillMetadata | null {
    return this.listSkills().find(s => s.id === skillId) ?? null;
  }

  private scanCustomSkills(): SovereignSkillMetadata[] {
    if (!fs.existsSync(this.skillsDir)) return [];
    const builtinIds = new Set(this.defaultSkills.map(s => s.id));
    return fs.readdirSync(this.skillsDir)
      .filter(f => f.endsWith('.md') && !builtinIds.has(f.replace(/\.md$/, '')))
      .map(f => {
        const { attrs } = parseSkillFrontmatter(fs.readFileSync(path.join(this.skillsDir, f), 'utf8'));
        const id = attrs.id || f.replace(/\.md$/, '');
        return {
          id,
          name: attrs.name || id,
          role: attrs.role || 'Custom Agent',
          category: attrs.category || 'CUSTOM',
          markdownPath: `skills/${f}`,
          description: attrs.description || '',
          operatingPrinciple: attrs.operatingPrinciple || '',
          version: attrs.version || '0.1.0',
          custom: true,
        };
      });
  }

  createSkill(input: {
    name: string;
    role: string;
    category?: string;
    description?: string;
    operatingPrinciple?: string;
    markdown?: string;
  }): SovereignSkillMetadata {
    const id = slugifySkillId(input.name);
    if (!id) throw new Error('Skill name produces an empty id');
    if (this.getSkillContract(id)) throw new Error(`Skill '${id}' already exists`);

    const meta: SovereignSkillMetadata = {
      id,
      name: input.name,
      role: input.role,
      category: input.category || 'CUSTOM',
      markdownPath: `skills/${id}.md`,
      description: input.description || '',
      operatingPrinciple: input.operatingPrinciple || '',
      version: '0.1.0',
      custom: true,
    };
    const frontmatter = [
      '---',
      `id: ${meta.id}`,
      `name: ${meta.name}`,
      `role: ${meta.role}`,
      `category: ${meta.category}`,
      `description: ${meta.description}`,
      `operatingPrinciple: ${meta.operatingPrinciple}`,
      `version: ${meta.version}`,
      'custom: true',
      '---',
      '',
    ].join('\n');
    fs.writeFileSync(
      path.join(this.skillsDir, `${id}.md`),
      frontmatter + (input.markdown || `# ${meta.name}\n\nRole: ${meta.role}\n\n${meta.description}\n`),
      'utf8'
    );
    return meta;
  }

  /** Custom skills only — builtins are code-owned, not file-owned. */
  deleteSkill(skillId: string): boolean {
    const skill = this.getSkillContract(skillId);
    if (!skill) throw new Error(`Skill ${skillId} not found.`);
    if (!skill.custom) throw new Error(`Builtin skill '${skillId}' cannot be deleted — it is code-owned.`);
    fs.unlinkSync(path.join(this.skillsDir, `${skillId}.md`));
    return true;
  }

  getSkillMarkdown(skillId: string): string {
    const skill = this.getSkillContract(skillId);
    if (!skill) {
      throw new Error(`Sovereign skill ${skillId} not found.`);
    }

    const fullPath = path.join(this.skillsDir, `${skillId}.md`);
    if (fs.existsSync(fullPath)) {
      return fs.readFileSync(fullPath, 'utf8');
    }
    return `# ${skill.name}\nRole: ${skill.role}\n\n${skill.description}`;
  }

  updateSkillMarkdown(skillId: string, content: string): boolean {
    const fullPath = path.join(this.skillsDir, `${skillId}.md`);
    fs.writeFileSync(fullPath, content, 'utf8');
    return true;
  }

  async resolveGoal(
    request: ResolverExecutionRequest,
    provider?: AIProviderType
  ): Promise<ResolverExecutionResult> {
    const availableSkillsPrompt = this.defaultSkills
      .map(s => `- [${s.id}] Role: ${s.role} | Skill: ${s.name} | Principle: ${s.operatingPrinciple}`)
      .join('\n');

    const prompt = `
You are the Autonomous Resolver & Chief of Staff in FounderOS.
You embody Garry Tan's "Own Your Intelligence" and "Workforce Made of Markdown" framework.

FOUNDER'S HIGH-LEVEL GOAL:
"${request.founderGoal}"

STARTUP CONTEXT:
${JSON.stringify(request.startupContext || {}, null, 2)}

SOVEREIGN WORKFORCE REGISTRY AVAILABLE:
${availableSkillsPrompt}

TASK:
${(request.promptDirectives && request.promptDirectives.length > 0 ? request.promptDirectives.join('\n') + '\n' : '')}\
1. Act as the founder's Chief of Staff. Deconstruct the founder's goal into a structured execution plan.
2. Assign each task to the best matching sovereign Markdown skill employee.
3. For each task, provide key strategic insights, execution objectives, and concrete deliverables.
4. Calculate the equivalent headcount of human hires saved and estimated monthly burn reduction.
5. Provide 3 immediate actionable next steps for the founder to execute today.

Return strictly valid JSON matching this schema:
{
  "primaryStrategicObjective": "string",
  "taskDecompositionPlan": [
    {
      "skillId": "string",
      "skillName": "string",
      "assignedRole": "string",
      "markdownSkillPath": "string",
      "executionObjective": "string",
      "status": "COMPLETED",
      "keyInsightsOrOutput": ["string", "string"]
    }
  ],
  "executiveBriefing": "string",
  "sovereignWorkforceSummary": {
    "skillsInvokedCount": number,
    "estimatedHumanHeadcountEquivalent": number,
    "burnSavingsMonthlyUSD": number
  },
  "recommendedImmediateActions": ["string", "string", "string"]
}
`;

    const response = await aiProviderService.complete(
      [
        {
          role: 'system',
          content: 'You are the FounderOS Autonomous Resolver & Chief of Staff. Respond ONLY in valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
      {
        agentKey: 'autonomous-resolver',
        provider: provider || 'simulation',
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    let parsed: any;
    try {
      parsed = JSON.parse(response.text);
    } catch {
      throw new Error(`Failed to parse Resolver response: ${response.text}`);
    }

    const resolutionId = `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    return {
      resolutionId,
      founderGoal: request.founderGoal,
      resolvedAt: new Date().toISOString(),
      primaryStrategicObjective: parsed.primaryStrategicObjective ?? 'Execute comprehensive startup validation and capital allocation plan.',
      taskDecompositionPlan: parsed.taskDecompositionPlan ?? [],
      executiveBriefing: parsed.executiveBriefing ?? 'Your Workforce Made of Markdown has resolved your high-level objective across all operational domains.',
      sovereignWorkforceSummary: parsed.sovereignWorkforceSummary ?? {
        skillsInvokedCount: parsed.taskDecompositionPlan?.length || 4,
        estimatedHumanHeadcountEquivalent: (parsed.taskDecompositionPlan?.length || 4) * 2,
        burnSavingsMonthlyUSD: (parsed.taskDecompositionPlan?.length || 4) * 8000,
      },
      recommendedImmediateActions: parsed.recommendedImmediateActions ?? [
        'Review customer discovery falsification criteria.',
        'Verify corporate Delaware legal documentation.',
        'Track burn multiple and cash runway buffer.',
      ],
    };
  }
}

export const autonomousResolverAgent = new AutonomousResolverAgent();
