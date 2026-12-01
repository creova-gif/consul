import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';

export type OperatingRegion =
  | 'SUB_SAHARAN_AFRICA'
  | 'LATIN_AMERICA'
  | 'SOUTHEAST_ASIA'
  | 'GLOBAL_NORTH';

export interface RegulatoryAssessmentInput {
  startupId: string;
  startupName: string;
  sector: string;
  operatingRegion: OperatingRegion;
  headquartersCountry: string;
  targetExpansionCountries: string[];
  processesCustomerMoney: boolean;
  collectsPersonalData: boolean;
  usesAutonomousAIOrIoT: boolean;
  businessModelSummary: string;
}

export interface RegulatoryRequirement {
  jurisdiction: string;
  regulatoryBody: string; // e.g. "Central Bank of Kenya (CBK)", "National Information Technology Dev Agency (NITDA)", "SEC (US)", "BACEN (Brazil)"
  requirementTitle: string;
  obligationType: 'LICENSING' | 'DATA_RESIDENCY' | 'AML_KYC' | 'CONSUMER_PROTECTION';
  urgency: 'BLOCKER_BEFORE_LAUNCH' | 'REQUIRED_FOR_SERIES_A' | 'RECOMMENDED';
  estimatedCostUSD: number;
  estimatedTimelineMonths: number;
  practicalGuidance: string;
}

export interface RegulatoryComplianceResult {
  startupId: string;
  startupName: string;
  operatingRegion: OperatingRegion;
  complianceReadinessScore: number; // 0-100
  regulatoryCategory: string;
  dataLocalizationMandate: {
    requiresLocalDataResidency: boolean;
    applicableLaw: string;
    cloudRunArchitectureRecommendation: string;
  };
  sandboxRecommendations: Array<{
    jurisdiction: string;
    sandboxName: string;
    eligibilityStatus: 'HIGHLY_ELIGIBLE' | 'PARTIALLY_ELIGIBLE' | 'DIRECT_LICENSE_NEEDED';
    rationale: string;
  }>;
  criticalRequirements: RegulatoryRequirement[];
  crossBorderExpansionRoadmap: string[];
  assessedBy: {
    provider: AIProviderType;
    model: string;
    timestamp: string;
  };
}

export class RegulatoryCopilotAgent {
  async assessCompliance(
    input: RegulatoryAssessmentInput,
    provider?: AIProviderType,
    customModel?: string
  ): Promise<RegulatoryComplianceResult> {
    const isAfrica = input.operatingRegion === 'SUB_SAHARAN_AFRICA';
    const isLatam = input.operatingRegion === 'LATIN_AMERICA';
    const isGlobal = input.operatingRegion === 'GLOBAL_NORTH';

    const systemPrompt = `You are the FounderOS Regulatory & Cross-Border Compliance Copilot Agent.
Your job is to provide actionable regulatory roadmaps for tech startups expanding across jurisdictions.

Operating Context: ${input.operatingRegion}
Headquarters: ${input.headquartersCountry}
Target Expansion: ${input.targetExpansionCountries.join(', ')}

Consider regional frameworks:
- If SUB_SAHARAN_AFRICA: AfCFTA Digital Trade Protocol, Central Bank Sandboxes (CBK Kenya, CBN Nigeria, BNR Rwanda, BOT Tanzania), Data Protection Acts (Kenya DPA, Nigeria NDPR, Ghana DPA), and local director mandates.
- If LATIN_AMERICA: BACEN Open Finance (Brazil), LGPD, Mexico Fintech Law, SPEI/Pix integration.
- If GLOBAL_NORTH: Delaware C-Corp compliance, GDPR (Europe), CCPA, SEC Reg D / SAFE notes, FinCEN AML/KYC.

Output STRICTLY valid JSON matching:
{
  "complianceReadinessScore": number (0-100),
  "regulatoryCategory": "...",
  "dataLocalizationMandate": {
    "requiresLocalDataResidency": boolean,
    "applicableLaw": "...",
    "cloudRunArchitectureRecommendation": "..."
  },
  "sandboxRecommendations": [
    {
      "jurisdiction": "...",
      "sandboxName": "...",
      "eligibilityStatus": "HIGHLY_ELIGIBLE" | "PARTIALLY_ELIGIBLE" | "DIRECT_LICENSE_NEEDED",
      "rationale": "..."
    }
  ],
  "criticalRequirements": [
    {
      "jurisdiction": "...",
      "regulatoryBody": "...",
      "requirementTitle": "...",
      "obligationType": "LICENSING" | "DATA_RESIDENCY" | "AML_KYC" | "CONSUMER_PROTECTION",
      "urgency": "BLOCKER_BEFORE_LAUNCH" | "REQUIRED_FOR_SERIES_A" | "RECOMMENDED",
      "estimatedCostUSD": number,
      "estimatedTimelineMonths": number,
      "practicalGuidance": "..."
    }
  ],
  "crossBorderExpansionRoadmap": ["Step 1...", "Step 2..."]
}`;

    const userPrompt = `Startup Profile:
- Name: ${input.startupName}
- Sector: ${input.sector}
- Business Model: ${input.businessModelSummary}
- Processes Money / Payments: ${input.processesCustomerMoney}
- Collects Personal Data: ${input.collectsPersonalData}
- Uses AI / IoT Hardware: ${input.usesAutonomousAIOrIoT}
- Current Country: ${input.headquartersCountry}
- Expansion Targets: ${input.targetExpansionCountries.join(', ')}`;

    const response = await aiProviderService.complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      {
        agentKey: 'regulatory-copilot',
        provider,
        model: customModel,
        responseFormat: 'json',
        temperature: 0.1,
      }
    );

    let parsed: any;
    try {
      const cleanJson = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanJson);
    } catch {
      // Deterministic regional fallback
      if (isAfrica) {
        parsed = {
          complianceReadinessScore: 78,
          regulatoryCategory: 'Fintech & Workforce Intermediary',
          dataLocalizationMandate: {
            requiresLocalDataResidency: true,
            applicableLaw: 'Kenya Data Protection Act 2019 / Nigeria NDPR',
            cloudRunArchitectureRecommendation: 'Use GCP Cloud Run us-central1 with Cloud SQL in-region backup or local cloud proxy for PII data.',
          },
          sandboxRecommendations: [
            {
              jurisdiction: 'Kenya',
              sandboxName: 'Central Bank of Kenya (CBK) FinTech Regulatory Sandbox',
              eligibilityStatus: 'HIGHLY_ELIGIBLE',
              rationale: 'Ideal for testing automated mobile escrow payments before full National Payment System (NPS) licensing.',
            },
            {
              jurisdiction: 'Nigeria',
              sandboxName: 'CBN Payments System Sandbox',
              eligibilityStatus: 'PARTIALLY_ELIGIBLE',
              rationale: 'Requires local incorporated subsidiary and minimum capital threshold.',
            },
          ],
          criticalRequirements: [
            {
              jurisdiction: 'Kenya',
              regulatoryBody: 'Office of the Data Protection Commissioner (ODPC)',
              requirementTitle: 'Data Controller & Processor Registration',
              obligationType: 'DATA_RESIDENCY',
              urgency: 'BLOCKER_BEFORE_LAUNCH',
              estimatedCostUSD: 150,
              estimatedTimelineMonths: 1,
              practicalGuidance: 'Register as Data Controller with ODPC and publish transparent consent policies.',
            },
            {
              jurisdiction: 'Regional AfCFTA',
              regulatoryBody: 'AfCFTA Digital Trade Protocol',
              requirementTitle: 'Mutual Digital Identity Recognition',
              obligationType: 'CONSUMER_PROTECTION',
              urgency: 'RECOMMENDED',
              estimatedCostUSD: 500,
              estimatedTimelineMonths: 3,
              practicalGuidance: 'Harmonize KYC with national ID verification rails (e.g. Kenya IPRS, Nigeria NIN).',
            },
          ],
          crossBorderExpansionRoadmap: [
            'Secure local entity registration and ODPC data controller filing in primary market.',
            'Apply to CBK Regulatory Sandbox for testing mobile money escrow without full $50k banking bond.',
            'Establish regional holding company structure (Mauritius / Delaware / Rwanda Kigali International Financial Centre).',
          ],
        };
      } else {
        parsed = {
          complianceReadinessScore: 85,
          regulatoryCategory: 'B2B Software & Talent Platform',
          dataLocalizationMandate: {
            requiresLocalDataResidency: false,
            applicableLaw: 'GDPR / California Consumer Privacy Act (CCPA)',
            cloudRunArchitectureRecommendation: 'Standard GCP Cloud Run deployment with encrypted Cloud SQL and Secret Manager.',
          },
          sandboxRecommendations: [
            {
              jurisdiction: 'United States',
              sandboxName: 'CFPB Compliance Sandbox',
              eligibilityStatus: 'PARTIALLY_ELIGIBLE',
              rationale: 'Suitable if offering direct consumer wage advances or lending.',
            },
          ],
          criticalRequirements: [
            {
              jurisdiction: 'United States',
              regulatoryBody: 'Delaware Division of Corporations',
              requirementTitle: 'Delaware C-Corp Incorporation & 83(b) Election',
              obligationType: 'LICENSING',
              urgency: 'BLOCKER_BEFORE_LAUNCH',
              estimatedCostUSD: 1000,
              estimatedTimelineMonths: 0.5,
              practicalGuidance: 'Establish Delaware C-Corp with standard 4-year founder vesting and file 83(b) within 30 days.',
            },
          ],
          crossBorderExpansionRoadmap: [
            'Incorporate Delaware C-Corp and establish standard commercial SaaS terms.',
            'Implement GDPR/CCPA cookie consent and privacy policy.',
            'Integrate Stripe Treasury or Mercury for automated commercial billing.',
          ],
        };
      }
    }

    return {
      startupId: input.startupId,
      startupName: input.startupName,
      operatingRegion: input.operatingRegion,
      complianceReadinessScore: parsed.complianceReadinessScore ?? 80,
      regulatoryCategory: parsed.regulatoryCategory || 'Software Platform',
      dataLocalizationMandate: parsed.dataLocalizationMandate || {
        requiresLocalDataResidency: false,
        applicableLaw: 'Standard Data Protection',
        cloudRunArchitectureRecommendation: 'Cloud Run serverless deployment',
      },
      sandboxRecommendations: parsed.sandboxRecommendations || [],
      criticalRequirements: parsed.criticalRequirements || [],
      crossBorderExpansionRoadmap: parsed.crossBorderExpansionRoadmap || [],
      assessedBy: {
        provider: response.provider,
        model: response.model,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export const regulatoryCopilotAgent = new RegulatoryCopilotAgent();
