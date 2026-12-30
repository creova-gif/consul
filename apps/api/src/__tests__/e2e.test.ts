import './isolate-db.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { orchestratorService } from '../orchestrator/orchestrator.js';

test('FounderOS End-to-End 5-Agent Accelerator Flywheel', async () => {
  // Step 1: Ingest Application (Simulating Founder applying via Web or WhatsApp)
  const application = {
    id: `app_e2e_${Date.now()}`,
    startupName: 'SolarCold Logistics',
    founders: [
      { name: 'Dr. Tariq Hassan', role: 'CEO', background: 'Thermal energy engineer, 8 years cold-chain research' },
      { name: 'Amina Mwangi', role: 'COO', background: 'Former agricultural logistics manager' },
    ],
    problemStatement: '45% of horticultural produce in East Africa spoils before reaching urban markets due to lack of off-grid cold storage.',
    targetAudience: 'Smallholder farmer cooperatives and fresh produce aggregators.',
    solutionDescription: 'Solar-powered cold storage micro-hubs with pay-as-you-store mobile money contracts, directly aligned with SDG 8.',
    sdgGoal: 'SDG 8: Decent Work & Economic Growth',
    tractionMetrics: {
      mrr: 6400,
      usersCount: 320,
      pilotPartners: ['Rift Valley Growers Association'],
    },
    marketSizeSummary: '$850M African post-harvest cold storage market',
    techStackSummary: 'IoT Sensors, GCP Cloud Run, FastAPI, Mobile Money APIs',
  };

  // Step 2: Agent 1 - Application Scorer
  const scoreResult = await orchestratorService.scoreApplication(application, 'simulation');
  assert.equal(scoreResult.applicationId, application.id);
  assert.ok(scoreResult.overallScore >= 70, 'Application score should be >= 70');
  assert.ok(scoreResult.rubricBreakdown.problemGrounding.score > 0);
  assert.ok(scoreResult.rubricBreakdown.sdgAlignment.score > 0);
  console.log(`[E2E] Step 1 & 2: ${application.startupName} scored ${scoreResult.overallScore}/100 (${scoreResult.recommendation})`);

  // Mentor & investor directories are user-managed — register real entries
  // for the 'local' org before matching (pools ship empty, no fixtures).
  orchestratorService.addMentor('local', {
    id: 'mnt_e2e_1',
    name: 'Test Mentor',
    title: 'Cold-Chain Advisor',
    company: 'Test Advisory',
    domainExpertise: ['AgriTech', 'Cold-Chain'],
    skills: ['Distribution', 'Cooperative Sales'],
    geography: 'East Africa',
    availableHoursPerMonth: 4,
  });
  orchestratorService.addInvestor('local', {
    id: 'inv_e2e_1',
    name: 'Test Partner',
    firmName: 'Test Climate Fund',
    thesis: 'Climate and agri-food infrastructure in emerging markets',
    typicalCheckSizeMinUSD: 100000,
    typicalCheckSizeMaxUSD: 500000,
    sectors: ['AgriTech', 'Clean Energy'],
    geographies: ['East Africa'],
    sdgImpactFocus: true,
  });

  // Step 3: Agent 2 - Mentor Matcher
  const matchResult = await orchestratorService.matchMentorsForStartup(
    {
      id: application.id,
      name: application.startupName,
      industry: 'AgriTech Cold-Chain & Clean Energy',
      techStack: application.techStackSummary,
      keyChallenges: ['Hardware IoT sensor deployment in rural areas', 'Cooperative payment collection'],
      growthStage: 'Seed',
    },
    'simulation'
  );
  assert.ok(matchResult.topMatches.length > 0, 'Should match at least one mentor');
  assert.ok(matchResult.topMatches[0].matchScore >= 80);
  console.log(`[E2E] Step 3: Paired with ${matchResult.topMatches[0].mentorName} (${matchResult.topMatches[0].matchScore}% match)`);

  // Step 4: Agent 3 - Portfolio Cohort Analyst
  const portfolioResult = await orchestratorService.analyzeCohort(
    'cohort_e2e_2026',
    'Batch 2026-A CleanTech & Decent Work',
    [
      {
        startupId: application.id,
        name: application.startupName,
        mrr: 6400,
        momGrowthPct: 20.5,
        monthlyBurn: 3200,
        cashInBank: 45000,
        headcount: 8,
        sdgDecentWorkJobsCount: 18,
        mentorSessionsLogged: 5,
        lastMilestoneCompleted: 'Installed 3 Solar Hubs in Naivasha',
      },
    ],
    'simulation'
  );
  assert.ok(portfolioResult.cohortHealthScore > 0);
  assert.equal(portfolioResult.aggregateMetrics.totalJobsCreated, 18);
  console.log(`[E2E] Step 4: Cohort Health ${portfolioResult.cohortHealthScore}/100, Total Jobs: ${portfolioResult.aggregateMetrics.totalJobsCreated}`);

  // Step 5: Agent 4 - Investor Matcher & Deal Capsule
  const investorResult = await orchestratorService.matchInvestorsForStartup(
    {
      id: application.id,
      name: application.startupName,
      tagline: 'Solar-powered cold storage micro-hubs for smallholder farmers',
      sector: 'AgriTech & Clean Energy',
      geography: 'East Africa',
      mrrUSD: 6400,
      momGrowthPct: 20.5,
      sdg8JobsCreated: 18,
      cashRunwayMonths: 14.0,
      targetRaiseUSD: 350000,
    },
    'simulation'
  );
  assert.ok(investorResult.dealCapsule);
  assert.equal(investorResult.dealCapsule.askUSD, 350000);
  assert.ok(investorResult.topInvestorMatches.length > 0);
  console.log(`[E2E] Step 5: Generated Deal Capsule ($${investorResult.dealCapsule.askUSD.toLocaleString()} ask) -> Matched with ${investorResult.topInvestorMatches[0].firmName}`);

  // Step 6: Agent 5 - Grant/Milestone Escrow & Mobile Money Disbursal
  const escrowResult = await orchestratorService.verifyAndDisburseMilestone(
    {
      milestoneId: 'ms_e2e_pilot_10_hubs',
      startupId: application.id,
      startupName: application.startupName,
      milestoneTitle: 'Commissioned 3 Solar Hubs & Employed 8 Rural Cold-Storage Technicians',
      milestoneTargetDescription: 'Documented placement of technicians with fair wages and contract agreements (SDG 8).',
      submittedProofDetails: 'Signed technician contracts, Naivasha facility commissioning certs, and mobile wage payout records.',
      sdg8JobsCreatedReported: 8,
      requestedDisbursementUSD: 2000,
      recipientMobileMoney: {
        phoneNumber: '+254722123456',
        carrierOrNetwork: 'MPESA',
        currency: 'USD',
      },
    },
    'simulation'
  );
  assert.equal(escrowResult.status, 'APPROVED');
  assert.ok(escrowResult.disbursement);
  // An approved agent verdict files a vault action; the payout is held
  // PENDING until the vault is signed off — no one-click disbursement.
  assert.equal(escrowResult.disbursement.status, 'PENDING');
  assert.ok(escrowResult.vaultActionId);
  assert.equal(escrowResult.disbursement.disbursedAmount, 2000);
  assert.ok(escrowResult.disbursement.transactionId.startsWith('MPESA-SIM'));
  console.log(`[E2E] Step 6: Milestone Approved! Disbursed $${escrowResult.disbursement.disbursedAmount} via ${escrowResult.disbursement.carrierOrNetwork} (Txn: ${escrowResult.disbursement.transactionId})`);
});
