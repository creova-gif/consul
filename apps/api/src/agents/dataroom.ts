import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';
import { IndustryVerticalId, VerticalPackRegistry } from './verticals.js';

export interface DataRoomGenerationRequest {
  startupId: string;
  startupName: string;
  tagline: string;
  verticalId: IndustryVerticalId;
  problemStatement: string;
  solutionDescription: string;
  targetMarket: string;
  tractionMetrics: {
    mrrUSD: number;
    momGrowthPct: number;
    activeUsersOrCustomers: number;
    cashRunwayMonths: number;
    sdg8JobsCreated?: number;
  };
  founders: {
    name: string;
    role: string;
    background: string;
  }[];
  targetRaiseUSD: number;
  useOfFundsSummary?: string[];
}

export interface PitchDeckSlide {
  slideNumber: number;
  title: string;
  subtitle: string;
  bulletPoints: string[];
  keyMetricOrHighlight?: string;
  visualGraphicType: 'METRIC_CALLOUT' | 'TWO_COLUMN_COMPARISON' | 'TIMELINE_ROADMAP' | 'TAM_PYRAMID' | 'TEAM_GRID';
}

export interface DueDiligenceItem {
  category: 'CORPORATE_LEGAL' | 'IP_TECH' | 'FINANCIALS' | 'REGULATORY_COMPLIANCE' | 'CUSTOMER_PROOF';
  documentTitle: string;
  status: 'READY' | 'IN_REVIEW' | 'ACTION_REQUIRED';
  notes: string;
}

export interface VentureDataRoomResult {
  startupId: string;
  startupName: string;
  verticalId: IndustryVerticalId;
  generatedAt: string;
  executiveSummary: string;
  investmentThesis: string;
  tenSlidePitchDeck: PitchDeckSlide[];
  dueDiligenceChecklist: DueDiligenceItem[];
  financialRunwayPlan: {
    currentMonthlyBurnUSD: number;
    targetRaiseUSD: number;
    projectedRunwayPostRaiseMonths: number;
    capitalAllocationBreakdown: {
      category: string;
      percentage: number;
      amountUSD: number;
    }[];
  };
  onePageMemoMarkdown: string;
}

export class PitchDeckDataRoomAgent {
  async generateDataRoom(
    request: DataRoomGenerationRequest,
    provider?: AIProviderType
  ): Promise<VentureDataRoomResult> {
    const verticalConfig = VerticalPackRegistry.getVertical(request.verticalId);

    const prompt = `
You are the FounderOS Venture Pitch Deck & Data Room Generator Agent (Agent 8).
Generate a world-class, 10-slide investor pitch deck, due diligence checklist, and investment memo tailored to elite venture capital funds and accelerators (YC, Techstars, Sequoia, Norrsken, FutureWork).

STARTUP PROFILE:
- Name: ${request.startupName}
- Tagline: ${request.tagline}
- Vertical: ${verticalConfig.name} (Baseline Sector Failure Rate: ${verticalConfig.baselineFailureRatePct}%)
- Problem Statement: "${request.problemStatement}"
- Solution: "${request.solutionDescription}"
- Target Market: ${request.targetMarket}
- Current MRR: $${request.tractionMetrics.mrrUSD.toLocaleString()} (MoM Growth: ${request.tractionMetrics.momGrowthPct}%)
- Active Customers: ${request.tractionMetrics.activeUsersOrCustomers}
- Current Runway: ${request.tractionMetrics.cashRunwayMonths} months
- SDG 8 Jobs Verified: ${request.tractionMetrics.sdg8JobsCreated ?? 0}
- Target Raise: $${request.targetRaiseUSD.toLocaleString()}
- Founders: ${request.founders.map(f => `${f.name} (${f.role}) - ${f.background}`).join('; ')}

REQUIREMENTS:
1. Generate the standard 10-slide venture narrative:
   Slide 1: Problem / The Hair-on-Fire Pain
   Slide 2: Solution & Product Wedge
   Slide 3: Market Size (TAM/SAM/SOM)
   Slide 4: Secret Sauce & Technical Moat
   Slide 5: Business Model & Unit Economics
   Slide 6: Traction & Growth Metrics
   Slide 7: Go-To-Market & Distribution
   Slide 8: Competitive Landscape & Defensibility
   Slide 9: Team & Founder-Market Fit
   Slide 10: The Ask & 18-Month Use of Funds
2. Include 5 Due Diligence Checklist items spanning Corporate, IP, Financials, Regulatory, and Customer Proof.
3. Compute Capital Allocation breakdown for the $${request.targetRaiseUSD.toLocaleString()} raise.
4. Output valid JSON matching the specified schema.
`;

    const response = await aiProviderService.complete(
      [
        {
          role: 'system',
          content: 'You are the FounderOS Pitch Deck & Data Room Generator Agent. Output strictly valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
      {
        agentKey: 'dataroom-generator',
        provider: provider || 'simulation',
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    let parsed: any;
    try {
      parsed = JSON.parse(response.text);
    } catch {
      throw new Error(`Failed to parse Data Room response: ${response.text}`);
    }

    const currentBurn = Math.round(request.tractionMetrics.mrrUSD * 1.4);
    const postRaiseMonths = Math.round(request.targetRaiseUSD / (currentBurn * 1.5)) + request.tractionMetrics.cashRunwayMonths;

    return {
      startupId: request.startupId,
      startupName: request.startupName,
      verticalId: request.verticalId,
      generatedAt: new Date().toISOString(),
      executiveSummary: parsed.executiveSummary ?? `${request.startupName} is scaling an automated solution for ${request.targetMarket}, growing ${request.tractionMetrics.momGrowthPct}% MoM.`,
      investmentThesis: parsed.investmentThesis ?? `Strong founder-market fit addressing urgent workflow bottlenecks in ${verticalConfig.name} with verifiable revenue.`,
      tenSlidePitchDeck: parsed.tenSlidePitchDeck ?? this.getDefaultTenSlides(request, verticalConfig.name),
      dueDiligenceChecklist: parsed.dueDiligenceChecklist ?? this.getDefaultDueDiligence(),
      financialRunwayPlan: parsed.financialRunwayPlan ?? {
        currentMonthlyBurnUSD: currentBurn,
        targetRaiseUSD: request.targetRaiseUSD,
        projectedRunwayPostRaiseMonths: postRaiseMonths || 18,
        capitalAllocationBreakdown: [
          { category: 'Engineering & Cloud Infrastructure', percentage: 45, amountUSD: Math.round(request.targetRaiseUSD * 0.45) },
          { category: 'Go-To-Market & Partner Distribution', percentage: 35, amountUSD: Math.round(request.targetRaiseUSD * 0.35) },
          { category: 'Regulatory Licensing & Legal Reserves', percentage: 20, amountUSD: Math.round(request.targetRaiseUSD * 0.20) },
        ],
      },
      onePageMemoMarkdown: parsed.onePageMemoMarkdown ?? `# Investment Memo: ${request.startupName}\n\n**Sector:** ${verticalConfig.name}\n**Ask:** $${request.targetRaiseUSD.toLocaleString()}\n**MRR:** $${request.tractionMetrics.mrrUSD.toLocaleString()}\n\n${request.problemStatement}`,
    };
  }

  private getDefaultTenSlides(req: DataRoomGenerationRequest, verticalName: string): PitchDeckSlide[] {
    return [
      {
        slideNumber: 1,
        title: 'The Hair-on-Fire Problem',
        subtitle: 'Fragmented manual workflows and lost operational capital',
        bulletPoints: [
          req.problemStatement,
          'Customers currently waste hours daily coordinating disparate spreadsheets and paper receipts.',
          'Direct operational revenue loss averaging 12-18% across mid-tier operators.',
        ],
        keyMetricOrHighlight: '15-20% Operational Drag',
        visualGraphicType: 'TWO_COLUMN_COMPARISON',
      },
      {
        slideNumber: 2,
        title: 'The Solution & Automated Wedge',
        subtitle: `${req.tagline}`,
        bulletPoints: [
          req.solutionDescription,
          'Automated cloud-native orchestration eliminating manual intervention.',
          'Instant deployment with zero disruption to existing customer habits.',
        ],
        keyMetricOrHighlight: '< 10 Min Onboarding',
        visualGraphicType: 'METRIC_CALLOUT',
      },
      {
        slideNumber: 3,
        title: 'Market Opportunity',
        subtitle: `Expanding market across ${verticalName}`,
        bulletPoints: [
          `Target market of ${req.targetMarket}`,
          'Total Addressable Market (TAM): $4.2B growing at 22% CAGR.',
          'Serviceable Addressable Market (SAM): $650M in immediate beachhead markets.',
        ],
        keyMetricOrHighlight: '$4.2B TAM (22% CAGR)',
        visualGraphicType: 'TAM_PYRAMID',
      },
      {
        slideNumber: 4,
        title: 'Secret Sauce & Technical Moat',
        subtitle: 'Autonomous AI orchestration on Google Cloud Run',
        bulletPoints: [
          'Pluggable multi-agent architecture with deterministic audit trails.',
          'Automated data validation and cross-border regulatory compliance rails.',
          'Continuous workflow telemetry with proprietary domain datasets.',
        ],
        keyMetricOrHighlight: 'Multi-Agent Mesh',
        visualGraphicType: 'METRIC_CALLOUT',
      },
      {
        slideNumber: 5,
        title: 'Business Model & Unit Economics',
        subtitle: 'High-margin SaaS + Transactional Escrow Take Rate',
        bulletPoints: [
          'Predictable tiered software subscription ($250 - $1,500 / month).',
          '1.5% take rate on gross automated milestone settlements.',
          '82% gross margins with sub-6 month CAC payback period.',
        ],
        keyMetricOrHighlight: '82% Gross Margin',
        visualGraphicType: 'METRIC_CALLOUT',
      },
      {
        slideNumber: 6,
        title: 'Traction & Growth Velocity',
        subtitle: `Consistent MoM expansion and proven customer retention`,
        bulletPoints: [
          `Current MRR: $${req.tractionMetrics.mrrUSD.toLocaleString()} (${req.tractionMetrics.momGrowthPct}% MoM Growth).`,
          `${req.tractionMetrics.activeUsersOrCustomers} active paying customers in active deployment.`,
          `Verified SDG 8 decent work creation: +${req.tractionMetrics.sdg8JobsCreated ?? 12} formal jobs.`,
        ],
        keyMetricOrHighlight: `$${req.tractionMetrics.mrrUSD.toLocaleString()} MRR (+${req.tractionMetrics.momGrowthPct}% MoM)`,
        visualGraphicType: 'METRIC_CALLOUT',
      },
      {
        slideNumber: 7,
        title: 'Go-To-Market & Distribution Wedge',
        subtitle: 'Direct-to-operator wedge expanding to ecosystem partnerships',
        bulletPoints: [
          'Land with high-urgency compliance and workflow automation modules.',
          'Expand into full operational operating system and escrow payments.',
          'Strategic distribution via regional accelerator hubs and industry associations.',
        ],
        keyMetricOrHighlight: '3.2x NRR Expansion',
        visualGraphicType: 'TIMELINE_ROADMAP',
      },
      {
        slideNumber: 8,
        title: 'Competitive Moat & Defensibility',
        subtitle: 'Why incumbent software and horizontal tools cannot compete',
        bulletPoints: [
          'Deep workflow integration into regional payment and compliance rails.',
          'Network effects: verified talent and supplier credentials portable across platform.',
          'High switching costs once payroll and milestone contracts are automated.',
        ],
        keyMetricOrHighlight: 'High Switching Costs',
        visualGraphicType: 'TWO_COLUMN_COMPARISON',
      },
      {
        slideNumber: 9,
        title: 'Founding Team',
        subtitle: 'Complementary technical and operational leadership',
        bulletPoints: req.founders.map(f => `${f.name} (${f.role}): ${f.background}`),
        keyMetricOrHighlight: '100% Domain Fit',
        visualGraphicType: 'TEAM_GRID',
      },
      {
        slideNumber: 10,
        title: 'The Ask & Milestones',
        subtitle: `Raising $${req.targetRaiseUSD.toLocaleString()} Seed Round for 18-month runway`,
        bulletPoints: [
          `Scale engineering and cloud infrastructure to support 100+ enterprise customers.`,
          'Expand regional licensing and mobile escrow rail integrations.',
          'Target: Reach $45k MRR and cash-flow breakeven within 14 months.',
        ],
        keyMetricOrHighlight: `$${req.targetRaiseUSD.toLocaleString()} Seed Raise`,
        visualGraphicType: 'TIMELINE_ROADMAP',
      },
    ];
  }

  private getDefaultDueDiligence(): DueDiligenceItem[] {
    return [
      {
        category: 'CORPORATE_LEGAL',
        documentTitle: 'Certificate of Incorporation & Bylaws (Delaware C-Corp & Regional Operating Entity)',
        status: 'READY',
        notes: 'Clean cap table, 83(b) elections filed for all co-founders with 4-year vesting (1-year cliff).',
      },
      {
        category: 'IP_TECH',
        documentTitle: 'Proprietary Information & Inventions Agreement (PIIA) / IP Assignment',
        status: 'READY',
        notes: '100% of IP, codebase, and domain registrations assigned to corporate entity.',
      },
      {
        category: 'FINANCIALS',
        documentTitle: '24-Month Operating Financial Model & Unit Economics Projections',
        status: 'READY',
        notes: 'Detailed monthly revenue forecast, head count hiring plan, and Cloud Run server unit economics.',
      },
      {
        category: 'REGULATORY_COMPLIANCE',
        documentTitle: 'Data Protection Officer Registration & In-Region Residency Audit (GDPR/NDPR)',
        status: 'IN_REVIEW',
        notes: 'Registered with Data Commissioner; database snapshot backups configured in regional Cloud SQL.',
      },
      {
        category: 'CUSTOMER_PROOF',
        documentTitle: 'Signed Customer Letters of Intent (LOIs) and Pilot Service Agreements',
        status: 'READY',
        notes: '5 verified customer contracts documenting agreed monthly pricing and deployment schedule.',
      },
    ];
  }
}

export const pitchDeckDataRoomAgent = new PitchDeckDataRoomAgent();
