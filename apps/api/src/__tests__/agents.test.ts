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
