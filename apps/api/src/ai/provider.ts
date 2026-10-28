import { AICompletionOptions, AICompletionResult, AIMessage, AIProviderType } from './types.js';

export class AIProviderService {
  private defaultProvider: AIProviderType;

  constructor() {
    const configured = (process.env.AI_PROVIDER || 'simulation').toLowerCase() as AIProviderType;
    this.defaultProvider = ['nvidia', 'gemini', 'claude', 'simulation'].includes(configured)
      ? configured
      : 'simulation';
  }

  async complete(messages: AIMessage[], options: AICompletionOptions = {}): Promise<AICompletionResult> {
    const provider = options.provider || this.defaultProvider;

    switch (provider) {
      case 'nvidia':
        return this.callNvidiaNIM(messages, options);
      case 'gemini':
        return this.callGemini(messages, options);
      case 'claude':
        return this.callClaude(messages, options);
      case 'simulation':
      default:
        return this.callSimulation(messages, options);
    }
  }

  private async callNvidiaNIM(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) {
      console.warn('[AIProvider] NVIDIA_API_KEY not set. Falling back to simulation mode.');
      return this.callSimulation(messages, { ...options, provider: 'simulation' });
    }

    const baseUrl = process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1';
    const model = options.model || process.env.NVIDIA_MODEL || 'meta/llama-3.1-70b-instruct';

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 2048,
        response_format: options.responseFormat === 'json' ? { type: 'json_object' } : undefined,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`NVIDIA NIM API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      provider: 'nvidia',
      model,
      tokensUsed: data.usage?.total_tokens,
    };
  }

  private async callGemini(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('[AIProvider] GEMINI_API_KEY not set. Falling back to simulation mode.');
      return this.callSimulation(messages, { ...options, provider: 'simulation' });
    }

    const model = options.model || process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    const systemMessage = messages.find(m => m.role === 'system');
    const userAndAssistantMessages = messages.filter(m => m.role !== 'system');

    const contents = userAndAssistantMessages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: systemMessage ? { parts: [{ text: systemMessage.content }] } : undefined,
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          maxOutputTokens: options.maxTokens ?? 2048,
          responseMimeType: options.responseFormat === 'json' ? 'application/json' : 'text/plain',
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return {
      text,
      provider: 'gemini',
      model,
      tokensUsed: data.usageMetadata?.totalTokenCount,
    };
  }

  private async callClaude(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.warn('[AIProvider] ANTHROPIC_API_KEY not set. Falling back to simulation mode.');
      return this.callSimulation(messages, { ...options, provider: 'simulation' });
    }

    const model = options.model || process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
    const systemMessage = messages.find(m => m.role === 'system');
    const conversationMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        system: systemMessage?.content,
        messages: conversationMessages,
        max_tokens: options.maxTokens ?? 2048,
        temperature: options.temperature ?? 0.2,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Claude API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    const text = data.content?.[0]?.text || '';
    return {
      text,
      provider: 'claude',
      model,
      tokensUsed: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
    };
  }

  private async callSimulation(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const userPrompt = messages.find(m => m.role === 'user')?.content || '';
    const systemPrompt = messages.find(m => m.role === 'system')?.content || '';

    // Smart heuristic simulation based on task context
    if (systemPrompt.includes('Application Scorer') || userPrompt.includes('application')) {
      const simulatedScore = {
        overallScore: 84,
        recommendation: 'ACCEPT_TO_INTERVIEW',
        executiveSummary: 'Strong founder-market fit with clear SDG 8 alignment. Proven initial traction in emerging markets with solvable distribution bottlenecks.',
        rubricBreakdown: {
          problemGrounding: { score: 18, max: 20, rationale: 'Problem is directly anchored in informal workflow chaos (WhatsApp/Excel) in Sub-Saharan Africa and LatAm.' },
          solutionFeasibility: { score: 22, max: 25, rationale: 'Feasible cloud-native architecture combining GCP Cloud Run with lightweight agentic orchestration.' },
          teamCapability: { score: 21, max: 25, rationale: 'Domain-experienced founders with complementary tech and accelerator operations backgrounds.' },
          tractionAndMarket: { score: 14, max: 20, rationale: 'Early pilot partners confirmed, monetization model requires refinement during cohort.' },
          sdgAlignment: { score: 9, max: 10, rationale: 'High contribution to SDG 8 (Decent Work & Economic Growth) by unlocking startup employment potential.' },
        },
        strengths: [
          'High pain-point validation among existing accelerator managers',
          'Modular multi-agent architecture reduces operational headcount',
          'Direct alignment with SDG 8 decent work criteria',
        ],
        risksAndMitigations: [
          { risk: 'Accelerator customer churn between batches', mitigation: 'Offer annual retention tooling and alumni portfolio tracking.' },
          { risk: 'Resistance to replacing WhatsApp workflows', mitigation: 'Deliver WhatsApp bot interface so founders and mentors stay in-chat.' },
        ],
        suggestedInterviewQuestions: [
          'What is your acquisition strategy for mid-tier accelerators outside capital cities?',
          'How do you plan to handle mentor incentive alignment and feedback loops?',
        ],
      };

      return {
        text: JSON.stringify(simulatedScore, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 420,
      };
    }

    if (systemPrompt.includes('Mentor Matcher') || userPrompt.includes('mentor')) {
      const simulatedMatches = {
        founderId: 'fnd_001',
        startupName: 'AgroPay DecentWork',
        topMatches: [
          {
            mentorId: 'mnt_101',
            name: 'Dr. Sarah K.',
            mentorName: 'Dr. Sarah K.',
            domain: 'Fintech & Agricultural Supply Chain',
            matchScore: 94,
            matchingRationale: 'Sarah scaled mobile money solutions across 3 East African countries and matches AgroPay\'s expansion plan.',
            suggestedDiscussionTopics: ['Regulatory compliance for mobile money rails', 'Agent network commission structures'],
          },
          {
            mentorId: 'mnt_102',
            name: 'David Chen',
            mentorName: 'David Chen',
            domain: 'Cloud Infrastructure & GCP Architecture',
            matchScore: 88,
            matchingRationale: 'David was a Principal Architect on GCP and can optimize their Cloud Run deployment for low-latency scoring.',
            suggestedDiscussionTopics: ['Cost optimization on GCP Cloud Run', 'Multi-tenant Firestore data segregation'],
          },
        ],
      };

      return {
        text: JSON.stringify(simulatedMatches, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 380,
      };
    }

    if (systemPrompt.includes('Investor Matcher') || userPrompt.includes('Investor Pool')) {
      const targetRaiseMatch = userPrompt.match(/Target Raise:\s*\$?([0-9]+)/i);
      const targetRaise = targetRaiseMatch ? parseInt(targetRaiseMatch[1], 10) : 250000;

      const simulatedInvestorMatches = {
        dealCapsule: {
          startupName: 'TalentGrid East Africa',
          tagline: 'Automated skill verification and apprenticeship marketplace for decent work',
          keyMetrics: {
            mrrUSD: 4800,
            momGrowthPct: 22.5,
            sdg8JobsCreated: 42,
            cashRunwayMonths: 8.5,
          },
          askUSD: targetRaise,
          useOfFunds: ['Scale regional tech employer network', 'Expand mobile escrow contracts'],
          executivePitchSummary: 'TalentGrid East Africa solves youth unemployment by verifying tech talent and placing junior developers into living-wage remote jobs.',
        },
        topInvestorMatches: [
          {
            investorId: 'inv_201',
            investorName: 'Mercy Agyei',
            firmName: 'FutureWork Africa Fund',
            matchScore: 95,
            thesisAlignmentRationale: 'Actively investing in SDG 8 future-of-work platforms with checks between $100k-$500k across East and West Africa.',
            recommendedIntroBlurb: 'I wanted to introduce you to TalentGrid East Africa, our top-performing batch startup with $4.8k MRR and 42 verified jobs created.',
          },
          {
            investorId: 'inv_202',
            investorName: 'Marcus Vance',
            firmName: 'Catalyst Seed Ventures',
            matchScore: 89,
            thesisAlignmentRationale: 'Sector focus on B2B marketplace infrastructure and fintech payment rails in emerging markets.',
            recommendedIntroBlurb: 'TalentGrid has demonstrated 22.5% MoM growth with strong unit economics and fits your seed stage thesis.',
          },
        ],
      };

      return {
        text: JSON.stringify(simulatedInvestorMatches, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 395,
      };
    }

    if (systemPrompt.includes('Milestone & Grant Escrow') || userPrompt.includes('Milestone Title')) {
      const simulatedMilestoneAudit = {
        status: 'APPROVED',
        confidenceScore: 92,
        evaluationRationale: 'The startup submitted verifiable proof of 12 newly employed junior software engineers with compliant living-wage employment contracts.',
        sdg8DecentWorkAudit: {
          verifiedJobsCount: 12,
          wageStandardCompliance: 'COMPLIANT',
          impactNotes: 'All 12 jobs pay 35% above regional minimum wage with signed contracts, fully qualifying for SDG 8 grant release.',
        },
      };

      return {
        text: JSON.stringify(simulatedMilestoneAudit, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 360,
      };
    }

    if (systemPrompt.includes('Regulatory') || userPrompt.includes('Expansion Targets')) {
      const isAfrica = userPrompt.includes('Kenya') || userPrompt.includes('Nigeria') || userPrompt.includes('SUB_SAHARAN_AFRICA');

      const simulatedRegResult = {
        complianceReadinessScore: 78,
        regulatoryCategory: 'Fintech & Workforce Intermediary',
        dataLocalizationMandate: {
          requiresLocalDataResidency: isAfrica,
          applicableLaw: isAfrica ? 'Kenya Data Protection Act 2019 / Nigeria NDPR' : 'GDPR / CCPA',
          cloudRunArchitectureRecommendation: 'Use GCP Cloud Run us-central1 with localized in-region Cloud SQL backups and Secret Manager.',
        },
        sandboxRecommendations: [
          {
            jurisdiction: isAfrica ? 'Kenya' : 'United States',
            sandboxName: isAfrica ? 'Central Bank of Kenya (CBK) FinTech Regulatory Sandbox' : 'CFPB FinTech Sandbox',
            eligibilityStatus: 'HIGHLY_ELIGIBLE',
            rationale: 'Permits testing automated payment contracts and cross-border settlement with regulatory oversight.',
          },
        ],
        criticalRequirements: [
          {
            jurisdiction: isAfrica ? 'Kenya' : 'Delaware',
            regulatoryBody: isAfrica ? 'Office of the Data Protection Commissioner (ODPC)' : 'Delaware Division of Corporations',
            requirementTitle: isAfrica ? 'Data Controller & Processor Registration' : 'Delaware C-Corp & 83(b) Filing',
            obligationType: isAfrica ? 'DATA_RESIDENCY' : 'LICENSING',
            urgency: 'BLOCKER_BEFORE_LAUNCH',
            estimatedCostUSD: isAfrica ? 150 : 800,
            estimatedTimelineMonths: 1,
            practicalGuidance: 'File initial registration before public onboarding of customer payment credentials.',
          },
        ],
        crossBorderExpansionRoadmap: [
          'Incorporate local operating entity and file data controller registration.',
          'Apply to Central Bank Sandbox to operate mobile escrow rails.',
          'Harmonize KYC with national digital ID rails (AfCFTA mutual recognition).',
        ],
      };

      return {
        text: JSON.stringify(simulatedRegResult, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 440,
      };
    }

    if (systemPrompt.includes('Validator') || userPrompt.includes('CUSTOMER INTERVIEWS') || userPrompt.includes('Customer Discovery')) {
      const simulatedValidationResult = {
        overallPmfRealityScore: 76,
        urgencyIndex: 82,
        willingnessToPayScore: 71,
        falsePositiveComplimentRisk: 'MODERATE',
        momTestViolations: [
          'Founder asked "Would you use an automated system if we built it?" — hypothetical question yielding polite false positive.',
          'Did not ask how much money was lost during the last system outage/manual error incident.',
        ],
        behavioralEvidence: [
          {
            existingWorkaroundsObserved: [
              'Currently employing 2 full-time clerks managing 14 disparate Excel workbooks',
              'Subscribed to Zapier and manual WhatsApp groups costing $180/month in fragmented tools',
            ],
            currentBudgetSpentUSD: 2400,
            quoteEvidence: 'We spent $2,400 last quarter trying to hire a freelance developer to automate this, but it crashed on weekends.',
          },
        ],
        verticalRiskAnalysis: {
          killerTrapStatus: 'MITIGATED',
          verticalTrapSummary: 'Prospect possesses direct signing authority under $5,000 without requiring procurement committee review.',
          actionableWedgeStrategy: 'Position as a plug-and-play workflow bridge starting with a single high-error process, bypassing 6-month enterprise RFP gates.',
        },
        recommendedNextExperiment: {
          experimentName: 'Paid Pilot Letter of Intent (LOI) with $500 Setup Deposit',
          falsificationCriteria: 'If fewer than 2 of the 4 interviewed operations managers agree to sign a refundable pilot agreement within 10 days, pivot positioning.',
          executionTimeDays: 10,
        },
      };

      return {
        text: JSON.stringify(simulatedValidationResult, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 460,
      };
    }

    // Default portfolio analyst
    const simulatedPortfolio = {
      cohortHealthScore: 82,
      summary: 'Batch 2026-A is performing above median benchmark. 7/10 startups have achieved positive unit economics.',
      metrics: {
        totalStartups: 10,
        averageMonthlyGrowthPct: 18.4,
        averageRunwayMonths: 9.2,
        activeMentorshipHours: 142,
        sdgJobsCreated: 87,
      },
      flaggedAlerts: [
        { startup: 'DevTalentHub', level: 'WARNING', issue: 'Runway below 3.5 months; bridge financing discussion needed.' },
        { startup: 'SolarLogistics', level: 'CELEBRATION', issue: 'Crossed $10k MRR milestone 4 weeks ahead of schedule.' },
      ],
      recommendedActions: [
        'Schedule bridge investor demo day for 3 startups approaching 6-month runway.',
        'Organize mentor roundtable on cross-border payment integration.',
      ],
    };

    return {
      text: JSON.stringify(simulatedPortfolio, null, 2),
      provider: 'simulation',
      model: 'founderos-expert-simulator-v1',
      tokensUsed: 410,
    };
  }
}

export const aiProviderService = new AIProviderService();
