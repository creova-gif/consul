export type IndustryVerticalId =
  | 'B2B_SAAS'
  | 'HEALTHCARE_BIOTECH'
  | 'CLIMATETECH_HARDWARE'
  | 'AGRITECH_SUPPLYCHAIN'
  | 'FINTECH_REGULATED'
  | 'CONSUMER_EDTECH';

export interface IndustryVerticalConfig {
  id: IndustryVerticalId;
  name: string;
  baselineFailureRatePct: number; // Empirical YC / HBS failure rate
  primaryKillerTrap: string; // The #1 reason startups fail in this vertical
  rubricWeightings: {
    problemGrounding: number;
    solutionFeasibility: number;
    teamCapability: number;
    tractionAndMarket: number;
    sdgAlignment: number;
    verticalSpecialization: number;
  };
  criticalChecklist: string[];
  recommendedMentorSpecialties: string[];
  typicalSalesOrRegulatoryCycleMonths: number;
  antiPatternWarning: string;
}

export const INDUSTRY_VERTICALS: Record<IndustryVerticalId, IndustryVerticalConfig> = {
  B2B_SAAS: {
    id: 'B2B_SAAS',
    name: 'B2B Software & Enterprise SaaS',
    baselineFailureRatePct: 14.9, // YC lowest failure rate
    primaryKillerTrap: 'Building "nice-to-have" features that fail enterprise procurement or get axed during budget consolidation.',
    rubricWeightings: {
      problemGrounding: 25,
      solutionFeasibility: 20,
      teamCapability: 20,
      tractionAndMarket: 20,
      sdgAlignment: 5,
      verticalSpecialization: 10,
    },
    criticalChecklist: [
      'Identified executive buyer with budget approval authority (not just an enthusiastic end user)',
      'Quantified ROI formula (e.g. saves $10k/month or eliminates 20 engineering hours)',
      'SOC2 / ISO 27001 readiness or clear security questionnaire playbook',
      'Net Revenue Retention (NRR) expansion path beyond initial champion user',
    ],
    recommendedMentorSpecialties: [
      'Enterprise Procurement & Security Reviews',
      'Annual Contract Value (ACV) Pricing & Packaging',
      'Product-Led Sales & CS Expansion',
    ],
    typicalSalesOrRegulatoryCycleMonths: 6,
    antiPatternWarning: 'Beware of pilot purgatory: free pilots that never convert into paid annual commitments because no legal/security signoff was planned upfront.',
  },

  HEALTHCARE_BIOTECH: {
    id: 'HEALTHCARE_BIOTECH',
    name: 'HealthTech, BioTech & Life Sciences',
    baselineFailureRatePct: 21.8, // High failure due to compliance & clinical trials
    primaryKillerTrap: 'Running out of capital before clearing IRB/clinical trials, FDA/CE mark clearances, or hospital procurement committees.',
    rubricWeightings: {
      problemGrounding: 20,
      solutionFeasibility: 25,
      teamCapability: 25,
      tractionAndMarket: 10,
      sdgAlignment: 10,
      verticalSpecialization: 10,
    },
    criticalChecklist: [
      'Regulatory pathway mapped (FDA 510(k), De Novo, PMA, CE Mark, or SaMD exemption)',
      'Clinical evidence generation plan (IRB approved trial or retrospective validation study)',
      'Reimbursement code identification (CPT/HCPCS codes or direct employer self-funded coverage)',
      'HIPAA, GDPR Health Data, and BAA (Business Associate Agreement) compliance infrastructure',
    ],
    recommendedMentorSpecialties: [
      'FDA & Medical Device Regulatory Strategy',
      'Hospital System Value Analysis Committees (VAC)',
      'CPT Reimbursement & Health Economics and Outcomes Research (HEOR)',
    ],
    typicalSalesOrRegulatoryCycleMonths: 18,
    antiPatternWarning: 'Do not assume doctors or hospital staff can buy your software with a corporate credit card; all clinical software requires committee approval.',
  },

  CLIMATETECH_HARDWARE: {
    id: 'CLIMATETECH_HARDWARE',
    name: 'ClimateTech, CleanTech & Physical Hardware',
    baselineFailureRatePct: 13.6, // Low early failure, but extreme mid-stage capital intensity
    primaryKillerTrap: 'Negative gross margins at volume and failure to achieve Bill-of-Materials (BOM) cost parity with incumbent fossil/mechanical solutions.',
    rubricWeightings: {
      problemGrounding: 20,
      solutionFeasibility: 25,
      teamCapability: 20,
      tractionAndMarket: 15,
      sdgAlignment: 10,
      verticalSpecialization: 10,
    },
    criticalChecklist: [
      'Bill-of-Materials (BOM) unit cost model at 1k, 10k, and 100k production scale',
      'Digital twin physics validation (e.g. NVIDIA Isaac Sim or CAD finite element analysis) prior to retooling',
      'Third-party Measurement, Reporting & Verification (MRV) methodology for carbon/emissions claims',
      'CapEx financing or non-dilutive equipment leasing strategy (avoiding pure equity burn for tooling)',
    ],
    recommendedMentorSpecialties: [
      'Hardware Manufacturing & Contract Manufacturer (CM) Selection',
      'Supply Chain Sourcing & Component Lead-Time De-risking',
      'Project Finance & Climate Infrastructure Subsidies',
    ],
    typicalSalesOrRegulatoryCycleMonths: 14,
    antiPatternWarning: 'Building bespoke physical prototypes without locking down component availability leads to 9-month tooling delays and catastrophic cash drain.',
  },

  AGRITECH_SUPPLYCHAIN: {
    id: 'AGRITECH_SUPPLYCHAIN',
    name: 'AgriTech, Food Security & Rural Supply Chain',
    baselineFailureRatePct: 19.5,
    primaryKillerTrap: 'Seasonality cash flow starvation and relying on smartphone apps where farmers lack stable 4G or device literacy.',
    rubricWeightings: {
      problemGrounding: 25,
      solutionFeasibility: 20,
      teamCapability: 20,
      tractionAndMarket: 15,
      sdgAlignment: 10,
      verticalSpecialization: 10,
    },
    criticalChecklist: [
      'Distribution aggregated via farmer producer organizations (FPOs) or agricultural cooperatives',
      'Offline-first and low-bandwidth interface (USSD, SMS, WhatsApp voice, or offline sync)',
      'Treasury cash buffer to survive 6-to-9 month harvest and planting liquidity cycles',
      'Post-harvest cold chain or storage loss mitigation metrics (aligned with SDG 2 & 8)',
    ],
    recommendedMentorSpecialties: [
      'Cooperative Distribution & Rural Field Agent Networks',
      'Commodity Offtake & Agricultural Trade Finance',
      'Low-Bandwidth Mobile Telecom Protocols (USSD/SMS)',
    ],
    typicalSalesOrRegulatoryCycleMonths: 9,
    antiPatternWarning: 'Never sell directly to individual smallholders with annual upfront subscriptions; bundle payments with crop harvest settlement.',
  },

  FINTECH_REGULATED: {
    id: 'FINTECH_REGULATED',
    name: 'Fintech, Neobanking & Payments Infrastructure',
    baselineFailureRatePct: 18.0,
    primaryKillerTrap: 'Sponsor bank shutdowns, sudden regulatory compliance crackdowns, or fraud losses outstripping net take rate.',
    rubricWeightings: {
      problemGrounding: 20,
      solutionFeasibility: 25,
      teamCapability: 20,
      tractionAndMarket: 20,
      sdgAlignment: 5,
      verticalSpecialization: 10,
    },
    criticalChecklist: [
      'Backup sponsor bank or payment rail redundancy (preventing single-point-of-failure de-risking)',
      'Real-time transaction fraud monitoring and automated AML/CFT sanctions screening',
      'Regulatory sandbox admission or licensed operating entity (CBK, CBN, FCA, SEC, or BaFin)',
      'Net interchange or spread take-rate positive after partner processing fees',
    ],
    recommendedMentorSpecialties: [
      'Banking-as-a-Service (BaaS) & Sponsor Bank SLAs',
      'Financial Crime Compliance & Regulatory Sandbox Licensing',
      'Treasury Settlement & Foreign Exchange Hedging',
    ],
    typicalSalesOrRegulatoryCycleMonths: 12,
    antiPatternWarning: 'Relying on a single sponsor bank without an explicit contractual SLA leaves your venture vulnerable to overnight cessation.',
  },

  CONSUMER_EDTECH: {
    id: 'CONSUMER_EDTECH',
    name: 'EdTech, Future of Learning & Consumer Applications',
    baselineFailureRatePct: 22.1,
    primaryKillerTrap: 'Fickle consumer churn, high Customer Acquisition Costs (CAC), or selling to bureaucratic school districts with frozen budgets.',
    rubricWeightings: {
      problemGrounding: 25,
      solutionFeasibility: 15,
      teamCapability: 20,
      tractionAndMarket: 25,
      sdgAlignment: 5,
      verticalSpecialization: 10,
    },
    criticalChecklist: [
      'Day-30 retention curve flattening above 25% (proof of genuine habit formation)',
      'Organic referral loop (K-factor > 0.8) reducing reliance on paid Meta/Google ad spend',
      'B2B2C or employer-sponsored upskilling model to overcome individual learner payment friction',
      'Skill accreditation or verifiable credential pathway recognized by regional employers',
    ],
    recommendedMentorSpecialties: [
      'Viral Growth Mechanics & Organic Referral Loops',
      'Learner Retention & Gamified Learning Science',
      'Institutional Education Procurement & District Sales',
    ],
    typicalSalesOrRegulatoryCycleMonths: 8,
    antiPatternWarning: 'High sign-up spikes without a flat 30-day retention curve indicate a leaky bucket; do not spend paid ad dollars until retention stabilizes.',
  },
};

export class VerticalPackRegistry {
  static getVertical(id: IndustryVerticalId): IndustryVerticalConfig {
    const config = INDUSTRY_VERTICALS[id];
    if (!config) {
      throw new Error(`Unknown industry vertical: ${id}`);
    }
    return config;
  }

  static listAllVerticals(): IndustryVerticalConfig[] {
    return Object.values(INDUSTRY_VERTICALS);
  }

  static detectVerticalFromText(text: string): IndustryVerticalConfig {
    const lower = text.toLowerCase();
    if (lower.includes('health') || lower.includes('med') || lower.includes('clinic') || lower.includes('bio') || lower.includes('patient')) {
      return INDUSTRY_VERTICALS.HEALTHCARE_BIOTECH;
    }
    if (lower.includes('climate') || lower.includes('energy') || lower.includes('hardware') || lower.includes('solar') || lower.includes('sensor') || lower.includes('carbon')) {
      return INDUSTRY_VERTICALS.CLIMATETECH_HARDWARE;
    }
    if (lower.includes('farm') || lower.includes('agri') || lower.includes('crop') || lower.includes('harvest') || lower.includes('food')) {
      return INDUSTRY_VERTICALS.AGRITECH_SUPPLYCHAIN;
    }
    if (lower.includes('pay') || lower.includes('bank') || lower.includes('fintech') || lower.includes('escrow') || lower.includes('lending') || lower.includes('wallet')) {
      return INDUSTRY_VERTICALS.FINTECH_REGULATED;
    }
    if (lower.includes('learn') || lower.includes('school') || lower.includes('edtech') || lower.includes('student') || lower.includes('teacher') || lower.includes('consumer')) {
      return INDUSTRY_VERTICALS.CONSUMER_EDTECH;
    }
    return INDUSTRY_VERTICALS.B2B_SAAS;
  }
}
