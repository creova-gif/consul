export type CovenantType = 'AFFIRMATIVE' | 'NEGATIVE' | 'FINANCIAL' | 'SDG_IMPACT';
export type CovenantStatus = 'COMPLIANT' | 'WARNING' | 'BREACHED';

export interface CovenantRule {
  id: string;
  name: string;
  type: CovenantType;
  description: string;
  thresholdOrRequirement: string;
  status: CovenantStatus;
  currentValueDisplay: string;
  remedyAction: string;
}

export type TrancheStage = 'TRANCHE_1_ONBOARDING' | 'TRANCHE_2_VALIDATION' | 'TRANCHE_3_SCALING';

export interface TrancheDisbursementGate {
  stage: TrancheStage;
  percentageOfTotalGrant: number; // e.g. 30%, 40%, 30%
  targetMilestoneTitle: string;
  mandatoryConditions: {
    condition: string;
    verified: boolean;
    verificationSource: string;
  }[];
  allConditionsMet: boolean;
  blockerReasons: string[];
}

export interface CovenantAuditRequest {
  startupId: string;
  startupName: string;
  currentStage: TrancheStage;
  financialTelemetry: {
    monthlyBurnUSD: number;
    cashInBankUSD: number;
    mrrUSD: number;
    netNewArrUSD: number;
    salesAndMarketingSpendUSD: number;
    arrChurnUSD: number;
    arrExpansionUSD: number;
  };
  governanceChecks: {
    isEntityInGoodStanding: boolean;
    founderSalariesUSDPerMonth: number;
    hasUnapprovedDebt: boolean;
    ipAssignedToCompany: boolean;
    hasFourYearVestingWithOneYearCliff: boolean;
    monthlyInvestorReportSubmittedOnTime: boolean;
    minimumWageCompliancePercent: number; // 100% = compliant with living wage
  };
}

export interface CovenantAuditResult {
  startupId: string;
  startupName: string;
  auditedAt: string;
  overallComplianceStatus: CovenantStatus;
  capitalEfficiencyScorecard: {
    burnMultiple: number; // Net Burn / Net New ARR (<1.0x exceptional, 1.0-1.5x healthy, >2.0x suspect)
    burnMultipleTier: 'EXCEPTIONAL' | 'HEALTHY' | 'ACCEPTABLE' | 'SUSPECT' | 'CRITICAL';
    magicNumber: number; // (Net New ARR * 4) / S&M (>1.0 high efficiency)
    magicNumberTier: 'HIGH_EFFICIENCY' | 'HEALTHY' | 'INEFFICIENT';
    quickRatio: number; // (New + Expansion) / Churn (>4.0 exceptional, 2.0-4.0 healthy)
    quickRatioTier: 'EXCEPTIONAL' | 'HEALTHY' | 'LEAKY';
    bessemerCashConversionScore: number; // Net New ARR / Net Burn (reciprocal of burn multiple)
  };
  activeCovenants: CovenantRule[];
  trancheGate: TrancheDisbursementGate;
  disbursementAuthorized: boolean;
  authorizedAmountUSD?: number;
}

export class VentureCovenantsEngine {
  auditCovenants(req: CovenantAuditRequest, totalGrantAmountUSD = 25000): CovenantAuditResult {
    const fin = req.financialTelemetry;
    const gov = req.governanceChecks;

    // 1. Calculate Capital Efficiency Metrics
    const netNewArrAnnualized = Math.max(fin.netNewArrUSD * 12, 1);
    const annualizedBurn = fin.monthlyBurnUSD * 12;
    const burnMultiple = parseFloat((annualizedBurn / netNewArrAnnualized).toFixed(2));
    const bessemerEfficiencyScore = parseFloat((netNewArrAnnualized / annualizedBurn).toFixed(2));

    let burnMultipleTier: 'EXCEPTIONAL' | 'HEALTHY' | 'ACCEPTABLE' | 'SUSPECT' | 'CRITICAL' = 'HEALTHY';
    if (burnMultiple < 1.0) burnMultipleTier = 'EXCEPTIONAL';
    else if (burnMultiple <= 1.5) burnMultipleTier = 'HEALTHY';
    else if (burnMultiple <= 2.0) burnMultipleTier = 'ACCEPTABLE';
    else if (burnMultiple <= 3.0) burnMultipleTier = 'SUSPECT';
    else burnMultipleTier = 'CRITICAL';

    const smSpend = Math.max(fin.salesAndMarketingSpendUSD * 4, 1);
    const magicNumber = parseFloat(((fin.netNewArrUSD * 4) / smSpend).toFixed(2));
    const magicNumberTier: 'HIGH_EFFICIENCY' | 'HEALTHY' | 'INEFFICIENT' =
      magicNumber >= 1.0 ? 'HIGH_EFFICIENCY' : magicNumber >= 0.75 ? 'HEALTHY' : 'INEFFICIENT';

    const churn = Math.max(fin.arrChurnUSD, 1);
    const quickRatio = parseFloat(((fin.netNewArrUSD + fin.arrExpansionUSD) / churn).toFixed(2));
    const quickRatioTier: 'EXCEPTIONAL' | 'HEALTHY' | 'LEAKY' =
      quickRatio >= 4.0 ? 'EXCEPTIONAL' : quickRatio >= 2.0 ? 'HEALTHY' : 'LEAKY';

    // 2. Audit Affirmative & Negative Covenants
    const activeCovenants: CovenantRule[] = [];

    // Financial Covenant 1: Minimum Cash Reserve Buffer
    const runwayMonths = fin.cashInBankUSD / Math.max(fin.monthlyBurnUSD, 1);
    const minCashCompliant = runwayMonths >= 3.0;
    activeCovenants.push({
      id: 'COV_MIN_CASH_BUFFER',
      name: 'Minimum Cash Reserve Covenant',
      type: 'FINANCIAL',
      description: 'Must maintain minimum 3.0 months of net cash runway in bank prior to next tranche.',
      thresholdOrRequirement: '>= 3.0 Months Runway',
      status: minCashCompliant ? 'COMPLIANT' : runwayMonths >= 2.0 ? 'WARNING' : 'BREACHED',
      currentValueDisplay: `${runwayMonths.toFixed(1)} months ($${fin.cashInBankUSD.toLocaleString()})`,
      remedyAction: minCashCompliant ? 'None needed' : 'Implement immediate discretionary spend freeze or raise bridge financing.',
    });

    // Governance Covenant 2: Corporate Good Standing
    activeCovenants.push({
      id: 'COV_CORP_GOOD_STANDING',
      name: 'Corporate Good Standing & Tax Filing',
      type: 'AFFIRMATIVE',
      description: 'Entity must be actively registered in Delaware / regional jurisdiction with annual franchise tax paid.',
      thresholdOrRequirement: 'Active & Verified',
      status: gov.isEntityInGoodStanding ? 'COMPLIANT' : 'BREACHED',
      currentValueDisplay: gov.isEntityInGoodStanding ? 'In Good Standing' : 'Lapsed / Action Required',
      remedyAction: gov.isEntityInGoodStanding ? 'None needed' : 'File Certificate of Good Standing with Delaware Division of Corporations.',
    });

    // Governance Covenant 3: Founder Vesting
    activeCovenants.push({
      id: 'COV_FOUNDER_VESTING',
      name: 'Standard Founder Equity Vesting',
      type: 'AFFIRMATIVE',
      description: 'All founders must have 4-year equity vesting with a 1-year cliff and filed 83(b) tax elections.',
      thresholdOrRequirement: '4-Year Vesting / 1-Yr Cliff',
      status: gov.hasFourYearVestingWithOneYearCliff ? 'COMPLIANT' : 'BREACHED',
      currentValueDisplay: gov.hasFourYearVestingWithOneYearCliff ? 'Compliant 4-Yr Vesting' : 'Unvested / Single Trigger Risk',
      remedyAction: gov.hasFourYearVestingWithOneYearCliff ? 'None' : 'Execute founder stock restriction agreement with standard acceleration clauses.',
    });

    // Negative Covenant 4: Unapproved Senior Debt
    activeCovenants.push({
      id: 'COV_SENIOR_DEBT_RESTRICTION',
      name: 'Senior Debt Restriction Covenant',
      type: 'NEGATIVE',
      description: 'May not incur senior debt, equipment liens, or factoring lines > $25k without investor/accelerator consent.',
      thresholdOrRequirement: 'No Unapproved Debt',
      status: !gov.hasUnapprovedDebt ? 'COMPLIANT' : 'BREACHED',
      currentValueDisplay: gov.hasUnapprovedDebt ? 'Unapproved Debt Incurred' : 'Zero Senior Encumbrances',
      remedyAction: gov.hasUnapprovedDebt ? 'Submit formal debt subordination agreement to accelerator board.' : 'None',
    });

    // Governance Covenant 5: Founder Salary Cap
    const salaryCap = 4000;
    const salaryCompliant = gov.founderSalariesUSDPerMonth <= salaryCap;
    activeCovenants.push({
      id: 'COV_FOUNDER_SALARY_CAP',
      name: 'Seed-Stage Founder Compensation Cap',
      type: 'NEGATIVE',
      description: `Founder cash compensation capped at $${salaryCap.toLocaleString()}/month until priced Series A closing.`,
      thresholdOrRequirement: `<= $${salaryCap.toLocaleString()} / mo`,
      status: salaryCompliant ? 'COMPLIANT' : 'WARNING',
      currentValueDisplay: `$${gov.founderSalariesUSDPerMonth.toLocaleString()} / mo`,
      remedyAction: salaryCompliant ? 'None' : `Reduce cash draw to $${salaryCap}/mo and issue equity compensation grants.`,
    });

    // Impact Covenant 6: SDG 8 Living Wage Guarantee
    const wageCompliant = gov.minimumWageCompliancePercent >= 100;
    activeCovenants.push({
      id: 'COV_SDG8_LIVING_WAGE',
      name: 'UN SDG 8 Decent Work Wage Guarantee',
      type: 'SDG_IMPACT',
      description: 'All contracted employees and apprentices must be paid at or above regional living-wage standards.',
      thresholdOrRequirement: '100% Living Wage Compliance',
      status: wageCompliant ? 'COMPLIANT' : 'BREACHED',
      currentValueDisplay: `${gov.minimumWageCompliancePercent}% Compliant`,
      remedyAction: wageCompliant ? 'None' : 'Adjust lower-tier wage rates prior to milestone grant disbursal.',
    });

    // 3. Evaluate Tranche Disbursement Gate
    const trancheGates: Record<TrancheStage, TrancheDisbursementGate> = {
      TRANCHE_1_ONBOARDING: {
        stage: 'TRANCHE_1_ONBOARDING',
        percentageOfTotalGrant: 30, // $7,500 of $25,000
        targetMilestoneTitle: 'Legal Formation & Founder Vesting Execution',
        mandatoryConditions: [
          { condition: 'Delaware C-Corp or verified regional entity good standing', verified: gov.isEntityInGoodStanding, verificationSource: 'Corporate Registry Filing' },
          { condition: 'Founder stock restriction agreements (4-yr vesting, 1-yr cliff)', verified: gov.hasFourYearVestingWithOneYearCliff, verificationSource: 'Signed Bylaws' },
          { condition: 'Full IP assignment (PIIA) executed by all founders', verified: gov.ipAssignedToCompany, verificationSource: 'IP Agreement' },
        ],
        allConditionsMet: false,
        blockerReasons: [],
      },
      TRANCHE_2_VALIDATION: {
        stage: 'TRANCHE_2_VALIDATION',
        percentageOfTotalGrant: 40, // $10,000 of $25,000
        targetMilestoneTitle: 'Customer Discovery & Capital Efficiency Gate',
        mandatoryConditions: [
          { condition: 'Capital efficiency burn multiple <= 2.0x', verified: burnMultiple <= 2.0, verificationSource: 'Financial Telemetry' },
          { condition: 'Minimum cash buffer >= 3.0 months runway', verified: minCashCompliant, verificationSource: 'Bank Statement Reconciliation' },
          { condition: 'On-time monthly investor and KPI updates submitted', verified: gov.monthlyInvestorReportSubmittedOnTime, verificationSource: 'Reporting Log' },
        ],
        allConditionsMet: false,
        blockerReasons: [],
      },
      TRANCHE_3_SCALING: {
        stage: 'TRANCHE_3_SCALING',
        percentageOfTotalGrant: 30, // $7,500 of $25,000
        targetMilestoneTitle: 'GTM Acceleration & Living Wage Audit',
        mandatoryConditions: [
          { condition: 'Sales efficiency Magic Number >= 0.75 or Quick Ratio >= 2.0', verified: magicNumber >= 0.75 || quickRatio >= 2.0, verificationSource: 'Stripe/QuickBooks API' },
          { condition: '100% UN SDG 8 living wage compliance verified for all team members', verified: wageCompliant, verificationSource: 'Payroll & Escrow Ledger' },
          { condition: 'Zero unapproved senior debt or third-party IP pledges', verified: !gov.hasUnapprovedDebt, verificationSource: 'Legal Audit' },
        ],
        allConditionsMet: false,
        blockerReasons: [],
      },
    };

    const currentGate = trancheGates[req.currentStage];
    currentGate.mandatoryConditions.forEach(cond => {
      if (!cond.verified) {
        currentGate.blockerReasons.push(`Failed condition: ${cond.condition}`);
      }
    });
    currentGate.allConditionsMet = currentGate.mandatoryConditions.every(c => c.verified);

    const hasBreachedCovenant = activeCovenants.some(c => c.status === 'BREACHED');
    const overallComplianceStatus: CovenantStatus = hasBreachedCovenant
      ? 'BREACHED'
      : activeCovenants.some(c => c.status === 'WARNING')
      ? 'WARNING'
      : 'COMPLIANT';

    const disbursementAuthorized = currentGate.allConditionsMet && !hasBreachedCovenant;
    const authorizedAmountUSD = disbursementAuthorized
      ? Math.round(totalGrantAmountUSD * (currentGate.percentageOfTotalGrant / 100))
      : 0;

    return {
      startupId: req.startupId,
      startupName: req.startupName,
      auditedAt: new Date().toISOString(),
      overallComplianceStatus,
      capitalEfficiencyScorecard: {
        burnMultiple,
        burnMultipleTier,
        magicNumber,
        magicNumberTier,
        quickRatio,
        quickRatioTier,
        bessemerCashConversionScore: bessemerEfficiencyScore,
      },
      activeCovenants,
      trancheGate: currentGate,
      disbursementAuthorized,
      authorizedAmountUSD,
    };
  }
}

export const ventureCovenantsEngine = new VentureCovenantsEngine();
