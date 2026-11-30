import './isolate-db.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ApplicationScorerAgent } from '../agents/scorer.js';
import { MentorMatcherAgent } from '../agents/matcher.js';
import { PortfolioAnalystAgent } from '../agents/analyst.js';
import { InvestorMatcherAgent } from '../agents/investor.js';
import { MilestoneEscrowAgent } from '../agents/escrow.js';
import { AIProviderService } from '../ai/provider.js';

test('AIProviderService defaults to simulation when no API keys are present', async () => {
  const providerService = new AIProviderService();
  const res = await providerService.complete([
    { role: 'system', content: 'You are the Application Scorer Agent' },
    { role: 'user', content: 'Evaluate startup' },
  ], { provider: 'simulation' });

  assert.equal(res.provider, 'simulation');
  assert.ok(res.text.length > 0);
  const parsed = JSON.parse(res.text);
  assert.ok(parsed.overallScore >= 0 && parsed.overallScore <= 100);
});

test('ApplicationScorerAgent returns structured 100-point rubric evaluation', async () => {
  const scorer = new ApplicationScorerAgent();
  const result = await scorer.scoreApplication({
    id: 'test_app_1',
    startupName: 'DecentWork Tech',
    founders: [{ name: 'Amina', role: 'CEO', background: 'Tech lead' }],
    problemStatement: 'Informal workers lack job security and transparent wage guarantees.',
    targetAudience: 'Informal sector artisans and SMB employers.',
    solutionDescription: 'Digital work escrow and automated wage payout contracts.',
    sdgGoal: 'SDG 8: Decent Work',
  }, 'simulation');

  assert.equal(result.applicationId, 'test_app_1');
  assert.equal(result.startupName, 'DecentWork Tech');
  assert.ok(result.overallScore > 0);
  assert.ok(result.rubricBreakdown.problemGrounding.score <= 20);
  assert.ok(result.rubricBreakdown.solutionFeasibility.score <= 25);
  assert.ok(result.rubricBreakdown.teamCapability.score <= 25);
  assert.ok(result.rubricBreakdown.tractionAndMarket.score <= 20);
  assert.ok(result.rubricBreakdown.sdgAlignment.score <= 10);
  assert.ok(result.strengths.length > 0);
});

test('MentorMatcherAgent matches founders with domain mentors', async () => {
  const matcher = new MentorMatcherAgent();
  const result = await matcher.matchMentors(
    {
      id: 'test_startup_2',
      name: 'AgroFin Mobile',
      industry: 'Fintech / Agriculture',
      growthStage: 'Seed',
      techStack: 'GCP Cloud Run, PostgreSQL',
      keyChallenges: ['Mobile money payment rail integration', 'GCP architecture scaling'],
    },
    [
      {
        id: 'm1',
        name: 'Mentor Alex',
        title: 'Fintech Director',
        company: 'PayScale',
        domainExpertise: ['Fintech', 'Payments'],
        skills: ['APIs', 'Compliance'],
        geography: 'Africa',
        availableHoursPerMonth: 5,
      },
    ],
    'simulation'
  );

  assert.equal(result.startupId, 'test_startup_2');
  assert.ok(result.topMatches.length > 0);
  assert.ok(result.topMatches[0].matchScore >= 0);
  assert.ok(result.topMatches[0].matchingRationale.length > 0);
});

test('PortfolioAnalystAgent computes health and SDG job metrics', async () => {
  const analyst = new PortfolioAnalystAgent();
  const result = await analyst.analyzeCohort(
    'cohort_2026_test',
    'Test Cohort',
    [
      {
        startupId: 's1',
        name: 'WorkHub',
        mrr: 10000,
        momGrowthPct: 20,
        monthlyBurn: 5000,
        cashInBank: 50000,
        headcount: 6,
        sdgDecentWorkJobsCount: 25,
        mentorSessionsLogged: 4,
        lastMilestoneCompleted: 'Launched pilot',
      },
    ],
    'simulation'
  );

  assert.equal(result.cohortId, 'cohort_2026_test');
  assert.equal(result.aggregateMetrics.totalJobsCreated, 25);
  assert.equal(result.aggregateMetrics.combinedMrr, 10000);
  assert.ok(result.cohortHealthScore >= 0);
});

test('InvestorMatcherAgent generates deal capsule and matches investors', async () => {
  const investorMatcher = new InvestorMatcherAgent();
  const result = await investorMatcher.matchInvestors(
    {
      id: 'test_s4',
      name: 'CleanEnergy Hub',
      tagline: 'Solar distributed power for micro-factories',
      sector: 'CleanTech & Manufacturing',
      geography: 'East Africa',
      mrrUSD: 8500,
      momGrowthPct: 18.0,
      sdg8JobsCreated: 34,
      cashRunwayMonths: 9.0,
      targetRaiseUSD: 300000,
    },
    [
      {
        id: 'inv_1',
        name: 'Grace Hopper Fund',
        firmName: 'Impact Horizon',
        thesis: 'Decent work and sustainable industry',
        typicalCheckSizeMinUSD: 50000,
        typicalCheckSizeMaxUSD: 500000,
        sectors: ['CleanTech', 'SDG 8'],
        geographies: ['Emerging Markets'],
        sdgImpactFocus: true,
      },
    ],
    'simulation'
  );

  assert.equal(result.startupId, 'test_s4');
  assert.ok(result.dealCapsule.askUSD === 300000);
  assert.ok(result.topInvestorMatches.length > 0);
  assert.ok(result.topInvestorMatches[0].matchScore > 0);
  assert.ok(result.topInvestorMatches[0].recommendedIntroBlurb.length > 0);
});

test('MilestoneEscrowAgent verifies SDG 8 jobs and disburses Mobile Money stipend', async () => {
  const escrowAgent = new MilestoneEscrowAgent();
  const result = await escrowAgent.verifyAndDisburse(
    {
      milestoneId: 'ms_test_01',
      startupId: 's_test_5',
      startupName: 'DecentWork Micro',
      milestoneTitle: 'Contracted 10 Artisans with Living Wage Guarantee',
      milestoneTargetDescription: 'Documented placement of 10 artisans',
      submittedProofDetails: 'Signed payroll receipts and contracts',
      sdg8JobsCreatedReported: 10,
      requestedDisbursementUSD: 1000,
      recipientMobileMoney: {
        phoneNumber: '+254700000000',
        carrierOrNetwork: 'MPESA',
        currency: 'USD',
      },
    },
    'simulation'
  );

  assert.equal(result.milestoneId, 'ms_test_01');
  assert.equal(result.status, 'APPROVED');
  assert.ok(result.sdg8DecentWorkAudit.verifiedJobsCount >= 10);
  assert.ok(result.disbursement);
  assert.equal(result.disbursement.status, 'SUCCESS');
  assert.equal(result.disbursement.disbursedAmount, 1000);
  assert.ok(result.disbursement.transactionId.startsWith('MPESA-SIM'));
});

test('RegulatoryCopilotAgent provides AfCFTA sandbox and data residency roadmap', async () => {
  const { RegulatoryCopilotAgent } = await import('../agents/regulatory.js');
  const regAgent = new RegulatoryCopilotAgent();
  const result = await regAgent.assessCompliance(
    {
      startupId: 'reg_01',
      startupName: 'PayAfrik Borderless',
      sector: 'Fintech Payments',
      operatingRegion: 'SUB_SAHARAN_AFRICA',
      headquartersCountry: 'Kenya',
      targetExpansionCountries: ['Nigeria', 'Rwanda', 'Ghana'],
      processesCustomerMoney: true,
      collectsPersonalData: true,
      usesAutonomousAIOrIoT: false,
      businessModelSummary: 'Cross-border B2B wholesale trade settlement over mobile money',
    },
    'simulation'
  );

  assert.equal(result.operatingRegion, 'SUB_SAHARAN_AFRICA');
  assert.ok(result.complianceReadinessScore > 0);
  assert.ok(result.sandboxRecommendations.length > 0);
  assert.ok(result.criticalRequirements.length > 0);
  assert.ok(result.dataLocalizationMandate.requiresLocalDataResidency);
});

test('PortfolioAnalystAgent computes FX Currency Shock devaluation stress-test', async () => {
  const analyst = new PortfolioAnalystAgent();
  const fxResult = analyst.calculateFxShock(
    [
      {
        startupId: 's_fx_1',
        name: 'LocalEarn Nigeria',
        mrr: 10000,
        momGrowthPct: 15,
        monthlyBurn: 6000,
        cashInBank: 30000,
        headcount: 5,
        sdgDecentWorkJobsCount: 20,
        mentorSessionsLogged: 3,
        lastMilestoneCompleted: 'Launched pilot',
        localCurrencyCode: 'NGN',
        localCurrencyRevenueRatio: 0.9,
      },
    ],
    30 // 30% devaluation
  );

  assert.equal(fxResult.devaluationPercentage, 30);
  assert.ok(fxResult.postShockRunwayMonthsAvg < fxResult.unaffectedRunwayMonthsAvg);
  assert.ok(fxResult.recommendedTreasuryActions.length > 0);
});

test('InvestorMatcherAgent underwrites Revenue-Based Financing (RBF) advance', async () => {
  const investor = new InvestorMatcherAgent();
  const rbf = investor.underwriteRbfAdvance(12000, 22.0);

  assert.ok(rbf.maxRecommendedAdvanceUSD >= 20000);
  assert.equal(rbf.creditRiskTier, 'PRIME_A');
  assert.ok(rbf.repaymentCapMultiple > 1.0);
  assert.ok(rbf.monthlyRevenueSharePct > 0);
  assert.ok(rbf.matchingLenders.length > 0);
});

test('VerticalPackRegistry provides 6 specialized industry configs and auto-detection', async () => {
  const { VerticalPackRegistry } = await import('../agents/verticals.js');
  const allVerticals = VerticalPackRegistry.listAllVerticals();

  assert.equal(allVerticals.length, 6);
  assert.ok(allVerticals.some(v => v.id === 'B2B_SAAS'));
  assert.ok(allVerticals.some(v => v.id === 'HEALTHCARE_BIOTECH'));
  assert.ok(allVerticals.some(v => v.id === 'CLIMATETECH_HARDWARE'));
  assert.ok(allVerticals.some(v => v.id === 'AGRITECH_SUPPLYCHAIN'));
  assert.ok(allVerticals.some(v => v.id === 'FINTECH_REGULATED'));
  assert.ok(allVerticals.some(v => v.id === 'CONSUMER_EDTECH'));

  const detectedHealth = VerticalPackRegistry.detectVerticalFromText('Clinical trial management for hospitals');
  assert.equal(detectedHealth.id, 'HEALTHCARE_BIOTECH');

  const detectedSolar = VerticalPackRegistry.detectVerticalFromText('Solar distributed microgrid sensors');
  assert.equal(detectedSolar.id, 'CLIMATETECH_HARDWARE');
});

test('CustomerDiscoveryValidatorAgent scores PMF reality and detects Mom Test violations', async () => {
  const { CustomerDiscoveryValidatorAgent } = await import('../agents/validator.js');
  const validator = new CustomerDiscoveryValidatorAgent();

  const result = await validator.validateDiscovery(
    {
      startupId: 'val_001',
      startupName: 'ClinicFlow AI',
      verticalId: 'HEALTHCARE_BIOTECH',
      problemHypothesis: 'Hospital outpatient clinics lose revenue due to no-shows and fragmented scheduling.',
      proposedSolution: 'Automated predictive patient scheduling copilot.',
      interviews: [
        {
          intervieweeRole: 'Chief Medical Officer',
          organizationType: 'Regional Community Hospital',
          rawNotesOrQuotes: 'We lost $2,400 last quarter hiring a contractor to build custom scripts. We definitely need this, but any tool must have BAA and approval from our Value Analysis Committee.',
        },
      ],
    },
    'simulation'
  );

  assert.equal(result.startupId, 'val_001');
  assert.equal(result.verticalId, 'HEALTHCARE_BIOTECH');
  assert.ok(result.overallPmfRealityScore > 0);
  assert.ok(result.urgencyIndex > 0);
  assert.ok(result.willingnessToPayScore > 0);
  assert.ok(['LOW', 'MODERATE', 'CRITICAL'].includes(result.falsePositiveComplimentRisk));
  assert.ok(result.momTestViolations.length > 0);
  assert.ok(result.behavioralEvidence.length > 0);
  assert.ok(result.verticalRiskAnalysis.actionableWedgeStrategy.length > 0);
  assert.ok(result.recommendedNextExperiment.executionTimeDays > 0);
});

test('PitchDeckDataRoomAgent generates 10-slide venture deck and due diligence checklist', async () => {
  const { PitchDeckDataRoomAgent } = await import('../agents/dataroom.js');
  const agent = new PitchDeckDataRoomAgent();

  const result = await agent.generateDataRoom(
    {
      startupId: 'dr_001',
      startupName: 'TalentGrid East Africa',
      tagline: 'Automated skill verification and apprenticeship marketplace for decent work',
      verticalId: 'CONSUMER_EDTECH',
      problemStatement: 'Youth unemployment in East Africa exceeds 35% with high developer vetting churn.',
      solutionDescription: 'Automated skill verification with living-wage mobile escrow stipends.',
      targetMarket: 'African tech hubs and growing engineering scale-ups',
      tractionMetrics: {
        mrrUSD: 4800,
        momGrowthPct: 22.5,
        activeUsersOrCustomers: 42,
        cashRunwayMonths: 8.5,
        sdg8JobsCreated: 42,
      },
      founders: [
        { name: 'Kato Mukasa', role: 'CEO', background: 'Ex-Andela Operations' },
        { name: 'Grace Njeri', role: 'CTO', background: 'Senior ML Engineer' },
      ],
      targetRaiseUSD: 250000,
    },
    'simulation'
  );

  assert.equal(result.startupId, 'dr_001');
  assert.equal(result.tenSlidePitchDeck.length, 10);
  assert.equal(result.tenSlidePitchDeck[0].slideNumber, 1);
  assert.equal(result.tenSlidePitchDeck[9].slideNumber, 10);
  assert.ok(result.dueDiligenceChecklist.length >= 5);
  assert.ok(result.financialRunwayPlan.targetRaiseUSD === 250000);
  assert.ok(result.financialRunwayPlan.capitalAllocationBreakdown.length >= 3);
  assert.ok(result.onePageMemoMarkdown.length > 0);
});

test('VentureCovenantsEngine audits covenants and authorizes tranche release', async () => {
  const { ventureCovenantsEngine } = await import('../agents/covenants.js');

  const audit = ventureCovenantsEngine.auditCovenants(
    {
      startupId: 'cov_001',
      startupName: 'AgroSolar Cold',
      currentStage: 'TRANCHE_1_ONBOARDING',
      financialTelemetry: {
        monthlyBurnUSD: 4000,
        cashInBankUSD: 24000,
        mrrUSD: 2500,
        netNewArrUSD: 3000,
        salesAndMarketingSpendUSD: 2000,
        arrChurnUSD: 200,
        arrExpansionUSD: 500,
      },
      governanceChecks: {
        isEntityInGoodStanding: true,
        founderSalariesUSDPerMonth: 3000,
        hasUnapprovedDebt: false,
        ipAssignedToCompany: true,
        hasFourYearVestingWithOneYearCliff: true,
        monthlyInvestorReportSubmittedOnTime: true,
        minimumWageCompliancePercent: 100,
      },
    },
    25000 // $25,000 grant
  );

  assert.equal(audit.startupId, 'cov_001');
  assert.equal(audit.overallComplianceStatus, 'COMPLIANT');
  assert.ok(audit.capitalEfficiencyScorecard.burnMultiple > 0);
  assert.equal(audit.capitalEfficiencyScorecard.burnMultipleTier, 'HEALTHY');
  assert.ok(audit.capitalEfficiencyScorecard.quickRatio > 2.0);
  assert.equal(audit.activeCovenants.length, 6);
  assert.ok(audit.trancheGate.allConditionsMet);
  assert.ok(audit.disbursementAuthorized);
  assert.equal(audit.authorizedAmountUSD, 7500); // 30% of $25,000
});

test('CapTableSimulator calculates post-money SAFE dilution and MFN rights', async () => {
  const { capTableSimulator } = await import('../agents/captable.js');

  const sim = capTableSimulator.simulateCapTable({
    startupName: 'TalentGrid East Africa',
    founders: [
      { name: 'Kato Mukasa', initialEquityPercent: 60 },
      { name: 'Grace Njeri', initialEquityPercent: 40 },
    ],
    acceleratorTerms: {
      investmentAmountUSD: 100000,
      equityPercent: 7,
    },
    esopPoolPercent: 10,
    safeNotes: [
      {
        investorName: 'FutureWork Africa Fund',
        investmentAmountUSD: 250000,
        valuationCapUSD: 4000000, // $4M cap = 6.25%
        hasMfnClause: true,
        hasProRataRights: true,
      },
      {
        investorName: 'Angel Syndicate',
        investmentAmountUSD: 100000,
        valuationCapUSD: 5000000, // $5M cap, but MFN lowers to $4M = 2.5%
        hasMfnClause: true,
        hasProRataRights: false,
      },
    ],
    projectedSeriesARound: {
      preMoneyValuationUSD: 15000000,
      newCapitalRaiseUSD: 3000000, // 16.67% dilution
    },
  });

  assert.equal(sim.startupName, 'TalentGrid East Africa');
  assert.ok(sim.totalCapitalRaisedUSD === 450000);
  assert.ok(sim.postSafeOwnership.length >= 4);
  assert.ok(sim.founderDilutionAnalysis.totalFoundersOwnershipPostSafePct > 65);
  assert.ok(sim.investorRightsSummary.mfnHolders.length === 2);
  assert.ok(sim.investorRightsSummary.proRataHolders.length === 1);
  assert.ok(sim.projectedSeriesAOwnership && sim.projectedSeriesAOwnership.length > 0);
});

test('CryptographicApprovalVault enforces dual-signature consensus and HMAC verification', async () => {
  const { CryptographicApprovalVault } = await import('../agents/vault.js');
  const vault = new CryptographicApprovalVault('test_secret_key_123');

  const action = vault.createActionRequest({
    actionType: 'GRANT_DISBURSEMENT',
    startupId: 's_vault_test',
    startupName: 'DecentWork Artisans',
    beneficiaryDetails: 'M-Pesa Rail (+254700112233)',
    amountUSD: 1200, // >= $500 requires Dual Sig
    generatedByAgent: 'MilestoneEscrowAgent',
    agentEvaluationSummary: '10 verified artisan contracts submitted.',
    verifiableEvidenceProof: 'Verified payroll receipts matching bank deposits.',
  });

  assert.equal(action.securityTier, 'CRITICAL_DUAL_SIG');
  assert.equal(action.requiredSignaturesCount, 2);
  assert.equal(action.status, 'PENDING_APPROVAL');

  // Sign 1: Managing Director
  const sig1 = await vault.signActionRequest(action.actionId, {
    signerRole: 'MANAGING_DIRECTOR',
  }, { kind: 'user', userId: 'usr_alice', email: 'alice@test.local', name: 'Director Alice', role: 'ADMIN', orgId: 'local' });
  assert.ok(sig1.success);
  assert.equal(sig1.request.status, 'PARTIALLY_SIGNED');
  assert.equal(sig1.request.signatures.length, 1);
  assert.ok(sig1.request.signatures[0].signatureHash.length === 64);

  // Duplicate sign attempt by same role must fail
  const dupSig = await vault.signActionRequest(action.actionId, {
    signerRole: 'MANAGING_DIRECTOR',
  }, { kind: 'user', userId: 'usr_alice', email: 'alice@test.local', name: 'Director Alice', role: 'ADMIN', orgId: 'local' });
  assert.equal(dupSig.success, false);

  // Sign 2: Investment Director -> Reaches Dual-Sig Consensus
  const sig2 = await vault.signActionRequest(action.actionId, {
    signerRole: 'INVESTMENT_DIRECTOR',
  }, { kind: 'user', userId: 'usr_bob', email: 'bob@test.local', name: 'Director Bob', role: 'MEMBER', orgId: 'local' });
  assert.ok(sig2.success);
  assert.equal(sig2.request.status, 'APPROVED');
  assert.equal(sig2.request.signatures.length, 2);
  // Authorization is not execution: no transaction hash exists until an
  // external adapter settles; the action honestly awaits execution.
  assert.equal(sig2.request.executionState, 'AWAITING_EXECUTION');
  assert.equal(sig2.request.executionTransactionHash, undefined);
  assert.ok(sig2.request.authorizedAt);
});

test('AutonomousResolverAgent loads Markdown skills and decomposes founder goals', async () => {
  const { autonomousResolverAgent } = await import('../agents/resolver.js');

  const skills = autonomousResolverAgent.listSkills();
  assert.ok(skills.length >= 6);
  assert.ok(skills.some(s => s.id === 'customer-discovery'));
  assert.ok(skills.some(s => s.id === 'cfo-treasury'));
  assert.ok(skills.some(s => s.id === 'regulatory-counsel'));
  assert.ok(skills.some(s => s.id === 'venture-fundraiser'));

  const md = autonomousResolverAgent.getSkillMarkdown('customer-discovery');
  assert.ok(md.includes('The Mom Test'));

  const resolution = await autonomousResolverAgent.resolveGoal(
    {
      founderGoal: 'Launch an on-demand agricultural logistics and cold chain platform in Kenya, validate customer demand, and model seed raise.',
      startupContext: {
        name: 'AgroCool Kenya',
        region: 'East Africa',
        vertical: 'AGRITECH_SUPPLYCHAIN',
      },
    },
    'simulation'
  );

  assert.ok(resolution.resolutionId.startsWith('res_'));
  assert.ok(resolution.taskDecompositionPlan.length >= 3);
  assert.ok(resolution.executiveBriefing.length > 0);
  assert.ok(resolution.sovereignWorkforceSummary.burnSavingsMonthlyUSD > 0);
  assert.ok(resolution.recommendedImmediateActions.length >= 2);
});

test('AgenticCofounderAgent evaluates proposals with adversarial red-teaming and manages daily standup cadence', async () => {
  const { agenticCofounderAgent } = await import('../agents/cofounder.js');

  // 1. Proposal Evaluation Test
  const evalResult = await agenticCofounderAgent.evaluateProposal(
    {
      persona: 'ADVERSARIAL_CHALLENGER',
      proposalTitle: 'Build automated self-serve billing & CRM sync before manual pilot launch',
      proposalDescription: 'Spend 4 weeks building automated Stripe billing and Hubspot bidirectional synchronization.',
      companyContext: {
        name: 'LogiFlow Africa',
        stage: 'Pre-Seed',
        vertical: 'B2B_SAAS',
        mrrUSD: 2400,
        runwayMonths: 7.2,
        northStarMetric: 'Weekly Active Shippers with Paid Bookings',
        currentNorthStarValue: '14 shippers',
      },
    },
    'simulation'
  );

  assert.ok(evalResult.evaluationId.startsWith('eval_'));
  assert.equal(evalResult.verdict, 'CONDITIONAL_APPROVAL');
  assert.ok(evalResult.adversarialRedFlags.length >= 2);
  assert.ok(evalResult.recommended48HourFalsificationTest.length > 0);
  assert.ok(evalResult.benchmarkStandardsCited.length >= 2);

  // 2. Daily Standup Test
  const standup = await agenticCofounderAgent.conductDailyStandup(
    {
      persona: 'TECHNICAL_CTO',
      companyContext: {
        name: 'LogiFlow Africa',
        stage: 'Pre-Seed',
        vertical: 'B2B_SAAS',
        mrrUSD: 2400,
        runwayMonths: 7.2,
        northStarMetric: 'Weekly Active Shippers with Paid Bookings',
        currentNorthStarValue: '14 shippers',
      },
      yesterdayShipped: ['Shipped manual CSV import for consignment notes'],
      todayFocus: ['Redesign landing page footer', 'Set up social media calendar', 'Call 2 target shippers'],
      activeBlockers: ['Waiting on payment gateway webhook sandbox credentials'],
    },
    'simulation'
  );

  assert.ok(standup.syncId.startsWith('sync_'));
  assert.ok(standup.unforgivingFeedback.length > 0);
  assert.ok(standup.singularPriorityForToday.length > 0);
  assert.ok(standup.suggestedDelegations.length >= 1);

  // 3. Architecture Decision Records (ADRs)
  const adrs = agenticCofounderAgent.getRecentDecisionRecords();
  assert.ok(adrs.length >= 3);
  assert.ok(adrs.some(a => a.id === 'ADR-001'));
  assert.ok(adrs.some(a => a.id === 'ADR-003'));

  // 4. Create and Save ADR
  const newAdrResult = agenticCofounderAgent.createOrUpdateDecisionRecord({
    id: 'ADR-999-TEST',
    title: 'Automated Test Validation ADR',
    status: 'PROPOSED',
    context: 'Test context',
    decision: 'Test decision',
    consequences: 'Test consequences',
  });
  assert.equal(newAdrResult.record.id, 'ADR-999-TEST');
  assert.ok(newAdrResult.markdownPath.endsWith('.md'));

  // Clean up transient test ADR
  const fs = await import('node:fs');
  if (fs.existsSync(newAdrResult.markdownPath)) {
    fs.unlinkSync(newAdrResult.markdownPath);
  }
});

test('redactPii utility sanitizes phone numbers, emails, cards, and bank IDs', async () => {
  const { redactPii } = await import('../utils/pii.js');

  const raw = 'Call +254712345678 or john.doe@example.com. Paid with 4111 2222 3333 4444. SSN: 123-45-6789.';
  const result = redactPii(raw);

  assert.equal(result.redactedCount, 4);
  assert.ok(result.sanitizedText.includes('[REDACTED_PHONE]'));
  assert.ok(result.sanitizedText.includes('[REDACTED_EMAIL]'));
  assert.ok(result.sanitizedText.includes('[REDACTED_CARD]'));
  assert.ok(result.sanitizedText.includes('[REDACTED_GOV_ID]'));
  assert.ok(!result.sanitizedText.includes('+254712345678'));
  assert.ok(!result.sanitizedText.includes('john.doe@example.com'));
});

test('Agent Studio: custom skill create → frontmatter contract → delete; builtins protected', async () => {
  const { autonomousResolverAgent, parseSkillFrontmatter } = await import('../agents/resolver.js');
  const fs = await import('node:fs');

  const created = autonomousResolverAgent.createSkill({
    name: 'ZZ Test Agent',
    role: 'QA Analyst',
    category: 'TEST',
    description: 'Temporary skill for the Agent Studio test.',
    operatingPrinciple: 'Deterministic verification',
    markdown: '# ZZ Test Agent\n\nDo test things.',
  });

  try {
    assert.equal(created.id, 'zz-test-agent');
    assert.equal(created.custom, true);

    // Contract is discoverable via the merged registry
    const contract = autonomousResolverAgent.getSkillContract('zz-test-agent');
    assert.ok(contract);
    assert.equal(contract.custom, true);
    assert.equal(contract.role, 'QA Analyst');

    // Frontmatter round-trip: the file parses back to the same contract
    const parsed = parseSkillFrontmatter(autonomousResolverAgent.getSkillMarkdown('zz-test-agent'));
    assert.equal(parsed.attrs.id, 'zz-test-agent');
    assert.equal(parsed.attrs.role, 'QA Analyst');
    assert.equal(parsed.attrs.custom, 'true');
    assert.ok(parsed.body.includes('Do test things.'));

    // Duplicate id rejected
    assert.throws(() => autonomousResolverAgent.createSkill({ name: 'ZZ Test Agent', role: 'x' }), /already exists/);

    // Builtin protection
    assert.throws(() => autonomousResolverAgent.deleteSkill('customer-discovery'), /cannot be deleted/);
  } finally {
    autonomousResolverAgent.deleteSkill('zz-test-agent');
  }

  assert.equal(autonomousResolverAgent.getSkillContract('zz-test-agent'), null);
});
