import { orchestratorService } from './orchestrator/orchestrator.js';

async function runCliDemo() {
  console.log('\n===============================================================');
  console.log(' 🚀 FounderOS: Autonomous 5-Agent Accelerator Flywheel Demo   ');
  console.log(' UN SDG 8: Decent Work & Economic Growth · GCP Cloud Run Ready ');
  console.log('===============================================================\n');

  // 1. Ingest Sample Application
  const sampleApp = {
    id: `app_cli_${Date.now()}`,
    startupName: 'TalentGrid East Africa',
    founders: [
      { name: 'Kato Mukasa', role: 'CEO', background: 'Ex-Andela Operations' },
      { name: 'Grace Njeri', role: 'CTO', background: 'Senior ML Engineer' },
    ],
    problemStatement: 'Youth unemployment in East Africa exceeds 35%, while tech companies struggle to source vetted junior engineers.',
    targetAudience: 'Accelerators, tech scale-ups, and STEM graduates across East Africa.',
    solutionDescription: 'Automated skill verification and apprenticeship marketplace with micro-stipends, directly aligned with SDG 8.',
    sdgGoal: 'SDG 8: Decent Work & Economic Growth',
    tractionMetrics: {
      mrr: 4800,
      usersCount: 1200,
      pilotPartners: ['Nairobi Tech Hub', 'Kampala Innovation Village'],
    },
    techStackSummary: 'Next.js, FastAPI, PostgreSQL on Cloud SQL, GCP Cloud Run',
  };

  console.log(`[1/5] Ingesting & Scoring Application: ${sampleApp.startupName}...`);
  const score = await orchestratorService.scoreApplication(sampleApp, 'simulation');
  console.log(`      Score: ${score.overallScore}/100 | Recommendation: ${score.recommendation}`);
  console.log(`      Summary: ${score.executiveSummary}`);
  console.log(`      SDG 8 Alignment Score: ${score.rubricBreakdown.sdgAlignment.score}/10`);

  // 2. Mentor Matching
  console.log(`\n[2/5] Running Mentor Matcher Agent for ${sampleApp.startupName}...`);
  const match = await orchestratorService.matchMentorsForStartup(
    {
      id: sampleApp.id,
      name: sampleApp.startupName,
      industry: 'HR Tech / EdTech',
      techStack: sampleApp.techStackSummary,
      keyChallenges: ['Enterprise sales cycles', 'Cross-border worker stipends'],
      growthStage: 'Seed',
    },
    'simulation'
  );
  console.log(`      Top Match: ${match.topMatches[0]?.mentorName} (${match.topMatches[0]?.matchScore}% compatibility)`);
  console.log(`      Rationale: ${match.topMatches[0]?.matchingRationale}`);
  console.log(`      Kickoff Agenda: ${match.topMatches[0]?.suggestedDiscussionTopics.join(' · ')}`);

  // 3. Portfolio Cohort Analytics
  console.log(`\n[3/5] Portfolio Analyst Agent: Evaluating Batch 2026-A Telemetry...`);
  const cohort = await orchestratorService.analyzeCohort('cohort_2026_a', 'Batch 2026-A Decent Work', undefined, 'simulation');
  console.log(`      Cohort Health Score: ${cohort.cohortHealthScore}/100`);
  console.log(`      Total Startups: ${cohort.aggregateMetrics.totalStartups} | Combined MRR: $${cohort.aggregateMetrics.combinedMrr.toLocaleString()}`);
  console.log(`      Average Cash Runway: ${cohort.aggregateMetrics.avgRunwayMonths} months`);
  console.log(`      Total SDG 8 Verified Jobs: +${cohort.aggregateMetrics.totalJobsCreated}`);

  // 4. Investor Matching
  console.log(`\n[4/5] Investor Matcher Agent: Generating Deal Capsule & Fund Pairing...`);
  const investor = await orchestratorService.matchInvestorsForStartup(
    {
      id: sampleApp.id,
      name: sampleApp.startupName,
      tagline: 'Automated skill verification and apprenticeship marketplace for decent work',
      sector: 'HR Tech & Future of Work',
      geography: 'East Africa',
      mrrUSD: 4800,
      momGrowthPct: 22.5,
      sdg8JobsCreated: 42,
      cashRunwayMonths: 8.5,
      targetRaiseUSD: 250000,
    },
    'simulation'
  );
  console.log(`      Target Ask: $${investor.dealCapsule.askUSD.toLocaleString()}`);
  console.log(`      Matched Fund: ${investor.topInvestorMatches[0]?.firmName} (${investor.topInvestorMatches[0]?.matchScore}%)`);
  console.log(`      Intro Blurb: "${investor.topInvestorMatches[0]?.recommendedIntroBlurb}"`);

  // 5. Grant Escrow & Mobile Money Disbursal
  console.log(`\n[5/5] Grant Escrow Agent: Verifying Milestone & Executing Mobile Money Payout...`);
  const escrow = await orchestratorService.verifyAndDisburseMilestone(
    {
      milestoneId: 'ms_cli_pilot_12',
      startupId: sampleApp.id,
      startupName: sampleApp.startupName,
      milestoneTitle: 'Placed 12 Junior Software Engineers in Fair-Wage Apprenticeships',
      milestoneTargetDescription: 'Documented formal placement of 10+ engineers with verified minimum wages (SDG 8).',
      submittedProofDetails: 'Signed apprenticeship contracts and payroll records.',
      sdg8JobsCreatedReported: 12,
      requestedDisbursementUSD: 1500,
      recipientMobileMoney: {
        phoneNumber: '+254712345678',
        carrierOrNetwork: 'MPESA',
        currency: 'USD',
      },
    },
    'simulation'
  );
  console.log(`      Verification Status: ${escrow.status} (Confidence: ${escrow.confidenceScore}%)`);
  console.log(`      Decent Work Audit: +${escrow.sdg8DecentWorkAudit.verifiedJobsCount} jobs verified (${escrow.sdg8DecentWorkAudit.wageStandardCompliance})`);
  console.log(`      Mobile Money Payout: Disbursed $${escrow.disbursement?.disbursedAmount} via ${escrow.disbursement?.carrierOrNetwork}`);
  console.log(`      Transaction ID: ${escrow.disbursement?.transactionId}`);

  console.log('\n===============================================================');
  console.log(' ✅ All 5 Agents Executed Successfully with Zero Spreadsheet Churn!');
  console.log('===============================================================\n');
}

runCliDemo().catch(err => {
  console.error('CLI Demo failed:', err);
  process.exit(1);
});
