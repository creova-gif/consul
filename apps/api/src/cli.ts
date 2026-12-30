import crypto from 'node:crypto';
import { orchestratorService } from './orchestrator/orchestrator.js';
import { aiProviderService } from './ai/provider.js';
import { consulDb } from './db/sqlite.js';
import { cryptographicApprovalVault } from './agents/vault.js';

/** `node dist/cli.js vault keygen|sign` — Ed25519 signer tooling. */
function runVaultCommand(args: string[]) {
  const [action, role, name, privHex] = args;
  if (action === 'keygen' && role && name) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    const pubHex = (publicKey.export({ format: 'der', type: 'spki' }) as Buffer).toString('hex');
    const privPkcs8 = (privateKey.export({ format: 'der', type: 'pkcs8' }) as Buffer).toString('hex');
    consulDb.registerSignerKey({
      signer_role: role,
      signer_name: name,
      public_key: pubHex,
      registered_by: 'cli',
      registered_at: new Date().toISOString(),
    });
    consulDb.appendAuditEvent('vault.signer_key_registered', { signerRole: role, signerName: name, registeredBy: 'cli' });
    console.log(`Registered ${role} (${name}) public key:`);
    console.log(`  publicKey:  ${pubHex}`);
    console.log(`  privateKey: ${privPkcs8}`);
    console.log('\nStore the private key securely — it is shown ONCE and is required to sign.');
    return;
  }
  if (action === 'sign' && role && name && privHex) {
    // Produce the signature for POST /orchestrator/vault/sign.
    const pending = cryptographicApprovalVault.getAction(args[4] ?? '');
    if (!pending) {
      console.log('Usage: cli.js vault sign <role> <name> <pkcs8-privkey-hex> <actionId>');
      process.exitCode = 1;
      return;
    }
    const payload = cryptographicApprovalVault.signaturePayloadFor(pending, role, name);
    const priv = crypto.createPrivateKey({ key: Buffer.from(privHex, 'hex'), format: 'der', type: 'pkcs8' });
    const sig = crypto.sign(null, Buffer.from(payload), priv).toString('base64');
    console.log(JSON.stringify({ actionId: pending.actionId, signer: { signerRole: role, signerName: name, signature: sig } }));
    return;
  }
  console.log('Usage: cli.js vault keygen <role> <name> | vault sign <role> <name> <pkcs8-privkey-hex> <actionId>');
  process.exitCode = 1;
}

/** `node dist/cli.js keys list|set|remove` — manage BYOK provider keys. */
function runKeysCommand(args: string[]) {
  const [action, provider, ...rest] = args;
  if (action === 'list') {
    const status = aiProviderService.getByokStatus();
    for (const [p, s] of Object.entries(status)) {
      console.log(`${p.padEnd(10)} ${s.configured ? `configured ${s.masked}` : 'not configured'}`);
    }
    return;
  }
  if (action === 'set' && provider && rest[0]) {
    aiProviderService.setRuntimeKey(provider, rest[0]);
    console.log(`Stored encrypted key for ${provider}: ${aiProviderService.getByokStatus()[provider]?.masked}`);
    return;
  }
  if (action === 'remove' && provider) {
    const removed = aiProviderService.removeRuntimeKey(provider);
    console.log(removed ? `Removed key for ${provider}.` : `No key stored for ${provider}.`);
    return;
  }
  console.log('Usage: cli.js keys list | keys set <provider> <apiKey> | keys remove <provider>');
  process.exitCode = 1;
}

async function runCliDemo() {
  console.log('\n========================================================================');
  console.log(' 🚀 Consul: Complete Autonomous Operating System Demo                 ');
  console.log(' YC "Own Your Intelligence" · Workforce Made of Markdown · GCP Cloud Run');
  console.log('========================================================================\n');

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

  console.log(`[1/6] Ingesting & Scoring Application: ${sampleApp.startupName}...`);
  const score = await orchestratorService.scoreApplication(sampleApp, 'simulation');
  console.log(`      Score: ${score.overallScore}/100 | Recommendation: ${score.recommendation}`);
  console.log(`      Summary: ${score.executiveSummary}`);
  console.log(`      SDG 8 Alignment Score: ${score.rubricBreakdown.sdgAlignment.score}/10`);

  // 2. Mentor Matching — directories are user-managed per org, so the demo
  // registers its own sample roster under an isolated 'demo-org' tenant
  // rather than touching the operator's real 'local' directory.
  const DEMO_ORG = 'demo-org';
  console.log(`\n[2/6] Running Mentor Matcher Agent for ${sampleApp.startupName}...`);
  orchestratorService.addMentor(DEMO_ORG, {
    id: 'mnt-demo-1',
    name: 'Demo Mentor',
    title: 'Operator',
    company: 'Demo Org',
    domainExpertise: ['HR Tech', 'EdTech', 'Future of Work'],
    skills: ['GTM', 'Hiring', 'Fundraising'],
    geography: 'East Africa',
    availableHoursPerMonth: 4,
  });
  const match = await orchestratorService.matchMentorsForStartup(
    {
      id: sampleApp.id,
      name: sampleApp.startupName,
      industry: 'HR Tech / EdTech',
      techStack: sampleApp.techStackSummary,
      keyChallenges: ['Enterprise sales cycles', 'Cross-border worker stipends'],
      growthStage: 'Seed',
    },
    'simulation',
    undefined,
    DEMO_ORG
  );
  console.log(`      Top Match: ${match.topMatches[0]?.mentorName} (${match.topMatches[0]?.matchScore}% compatibility)`);
  console.log(`      Rationale: ${match.topMatches[0]?.matchingRationale}`);
  console.log(`      Kickoff Agenda: ${match.topMatches[0]?.suggestedDiscussionTopics.join(' · ')}`);

  // 3. Portfolio Cohort Analytics & FX Devaluation Stress-Test
  console.log(`\n[3/6] Portfolio Analyst Agent: Evaluating Batch 2026-A Telemetry & FX Stress...`);
  const cohort = await orchestratorService.analyzeCohort('cohort_2026_a', 'Batch 2026-A Decent Work', [
    {
      startupId: sampleApp.id,
      name: sampleApp.startupName,
      mrr: sampleApp.tractionMetrics.mrr,
      momGrowthPct: 22.5,
      monthlyBurn: 6000,
      cashInBank: 48000,
      headcount: 4,
      sdgDecentWorkJobsCount: 42,
      mentorSessionsLogged: 6,
      lastMilestoneCompleted: 'Pilot placement of 12 junior engineers',
      localCurrencyCode: 'KES',
      localCurrencyRevenueRatio: 0.6,
    },
  ], 'simulation');
  console.log(`      Cohort Health Score: ${cohort.cohortHealthScore}/100`);
  console.log(`      Total Startups: ${cohort.aggregateMetrics.totalStartups} | Combined MRR: $${cohort.aggregateMetrics.combinedMrr.toLocaleString()}`);
  console.log(`      Average Cash Runway: ${cohort.aggregateMetrics.avgRunwayMonths} months`);
  console.log(`      Total SDG 8 Verified Jobs: +${cohort.aggregateMetrics.totalJobsCreated}`);
  if (cohort.fxStressTest) {
    console.log(`      📉 FX Stress Test (-${cohort.fxStressTest.devaluationPercentage}% shock): Runway drops from ${cohort.fxStressTest.unaffectedRunwayMonthsAvg} to ${cohort.fxStressTest.postShockRunwayMonthsAvg} months (Vulnerability: ${cohort.fxStressTest.vulnerabilityIndex})`);
    console.log(`      Defensive Treasury Action: ${cohort.fxStressTest.recommendedTreasuryActions[0]}`);
  }

  // 4. Investor Matching & RBF Underwriting
  console.log(`\n[4/6] Investor Matcher & Revenue-Based Financing (RBF) Underwriter...`);
  orchestratorService.addInvestor(DEMO_ORG, {
    id: 'inv-demo-1',
    name: 'Demo GP',
    firmName: 'Demo Ventures',
    thesis: 'Future of work and decent-work fintech across Africa',
    typicalCheckSizeMinUSD: 100000,
    typicalCheckSizeMaxUSD: 500000,
    sectors: ['HR Tech', 'Future of Work'],
    geographies: ['East Africa'],
    sdgImpactFocus: true,
  });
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
    'simulation',
    undefined,
    DEMO_ORG
  );
  console.log(`      Target Ask: $${investor.dealCapsule.askUSD.toLocaleString()}`);
  console.log(`      Matched Fund: ${investor.topInvestorMatches[0]?.firmName} (${investor.topInvestorMatches[0]?.matchScore}%)`);
  if (investor.rbfUnderwriting) {
    console.log(`      💰 Non-Dilutive RBF Underwriting: Qualified for up to $${investor.rbfUnderwriting.maxRecommendedAdvanceUSD.toLocaleString()} advance (Tier: ${investor.rbfUnderwriting.creditRiskTier})`);
    console.log(`      Repayment Cap: ${investor.rbfUnderwriting.repaymentCapMultiple}x · Monthly Rev Share: ${investor.rbfUnderwriting.monthlyRevenueSharePct}%`);
  }

  // 5. Grant Escrow & Mobile Money Disbursal
  console.log(`\n[5/6] Grant Escrow Agent: Verifying Milestone & Executing Mobile Money Payout...`);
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

  // 6. Regulatory Copilot (AfCFTA & Cross-Border Expansion)
  console.log(`\n[6/6] Regulatory & Cross-Border Compliance Copilot (AfCFTA)...`);
  const reg = await orchestratorService.assessRegulatoryCompliance(
    {
      startupId: sampleApp.id,
      startupName: sampleApp.startupName,
      sector: 'Fintech & Workforce Platform',
      operatingRegion: 'SUB_SAHARAN_AFRICA',
      headquartersCountry: 'Kenya',
      targetExpansionCountries: ['Nigeria', 'Rwanda', 'Ghana'],
      processesCustomerMoney: true,
      collectsPersonalData: true,
      usesAutonomousAIOrIoT: false,
      businessModelSummary: 'Cross-border worker stipends and skill verification marketplace',
    },
    'simulation'
  );
  console.log(`      Compliance Readiness: ${reg.complianceReadinessScore}/100 (${reg.regulatoryCategory})`);
  console.log(`      Data Localization: ${reg.dataLocalizationMandate.applicableLaw}`);
  console.log(`      Central Bank Sandbox: ${reg.sandboxRecommendations[0]?.sandboxName} (${reg.sandboxRecommendations[0]?.eligibilityStatus})`);
  console.log(`      Key Blocker: ${reg.criticalRequirements[0]?.requirementTitle} (${reg.criticalRequirements[0]?.urgency})`);

  // 7. Customer Discovery & PMF Reality Check Copilot (HBS False-Start Prevention)
  console.log(`\n[7/7] Customer Discovery & PMF Reality Copilot (The Mom Test Audit)...`);
  const validation = await orchestratorService.validateCustomerDiscovery(
    {
      startupId: sampleApp.id,
      startupName: sampleApp.startupName,
      verticalId: 'CONSUMER_EDTECH',
      problemHypothesis: 'Regional tech firms spend 4+ months screening entry-level software talent with high attrition.',
      proposedSolution: 'Automated skill verification marketplace with real-world project evaluations.',
      interviews: [
        {
          intervieweeRole: 'Head of Engineering Talent',
          organizationType: 'Fintech Scale-Up (250 staff)',
          rawNotesOrQuotes: 'We spent $2,400 last quarter hiring a freelance recruiter to pre-screen candidates, but they still lacked Git and testing skills. If you have vetted junior devs ready to work, I have hiring budget authority up to $5,000.',
        },
      ],
    },
    'simulation'
  );
  console.log(`      PMF Reality Score: ${validation.overallPmfRealityScore}/100 | Urgency Index: ${validation.urgencyIndex}%`);
  console.log(`      Willingness to Pay Score: ${validation.willingnessToPayScore}% | False Compliment Risk: ${validation.falsePositiveComplimentRisk}`);
  console.log(`      Verified Workaround: "${validation.behavioralEvidence[0]?.existingWorkaroundsObserved?.[0] || 'Manual screening'}"`);
  console.log(`      Actionable Wedge: ${validation.verticalRiskAnalysis.actionableWedgeStrategy}`);
  console.log(`      10-Day Falsification Test: ${validation.recommendedNextExperiment.experimentName}`);

  // 8. Venture Pitch Deck & Data Room Generator
  console.log(`\n[8/8] Venture Pitch Deck & Data Room Generator Agent...`);
  const dataRoom = await orchestratorService.generateVentureDataRoom(
    {
      startupId: sampleApp.id,
      startupName: sampleApp.startupName,
      tagline: 'Automated skill verification and apprenticeship marketplace for decent work',
      verticalId: 'CONSUMER_EDTECH',
      problemStatement: sampleApp.problemStatement,
      solutionDescription: sampleApp.solutionDescription,
      targetMarket: sampleApp.targetAudience,
      tractionMetrics: {
        mrrUSD: 4800,
        momGrowthPct: 22.5,
        activeUsersOrCustomers: 42,
        cashRunwayMonths: 8.5,
        sdg8JobsCreated: 42,
      },
      founders: sampleApp.founders,
      targetRaiseUSD: 250000,
    },
    'simulation'
  );
  console.log(`      10-Slide Deck Generated: Slide 1 ("${dataRoom.tenSlidePitchDeck[0].title}") to Slide 10 ("${dataRoom.tenSlidePitchDeck[9].title}")`);
  console.log(`      Due Diligence Room: ${dataRoom.dueDiligenceChecklist.length}/5 documents audited (${dataRoom.dueDiligenceChecklist.every(d => d.status === 'READY') ? 'ALL READY' : 'IN REVIEW'})`);
  console.log(`      Capital Allocation ($250k Seed): ${dataRoom.financialRunwayPlan.capitalAllocationBreakdown.map(c => `${c.category} (${c.percentage}%)`).join(' · ')}`);
  console.log(`      Projected Runway Post-Raise: ${dataRoom.financialRunwayPlan.projectedRunwayPostRaiseMonths} months`);

  // 9. Autonomous Resolver (Workforce Made of Markdown - Garry Tan YC Keynote)
  console.log(`\n[9/10] Autonomous Resolver: "Workforce Made of Markdown" (Chief of Staff)...`);
  const resolution = await orchestratorService.resolveFounderGoal(
    {
      founderGoal: 'Scale TalentGrid to 100 enterprise engineering contracts, maintain Burn Multiple < 1.3x, and prepare for Series A.',
      startupContext: {
        name: sampleApp.startupName,
        stage: 'Seed',
        region: 'East Africa',
        vertical: 'CONSUMER_EDTECH',
      },
    },
    'simulation'
  );
  console.log(`      Resolution ID: ${resolution.resolutionId}`);
  console.log(`      Strategic Objective: ${resolution.primaryStrategicObjective}`);
  console.log(`      Workforce Delegation (${resolution.taskDecompositionPlan.length} Skills Invoked):`);
  resolution.taskDecompositionPlan.forEach(t => {
    console.log(`        • [${t.assignedRole}] ${t.skillName} -> Status: ${t.status}`);
  });
  console.log(`      Sovereign Leverage: Equivalent to ${resolution.sovereignWorkforceSummary.estimatedHumanHeadcountEquivalent} FTEs (Saving $${resolution.sovereignWorkforceSummary.burnSavingsMonthlyUSD.toLocaleString()}/mo burn)`);
  console.log(`      Top 24-Hr Action: ${resolution.recommendedImmediateActions[0]}`);

  // 10. Agentic Co-Founder: Adversarial Red-Teaming & Asynchronous Standup
  console.log(`\n[10/10] Agentic Co-Founder: Adversarial Red-Teaming & Asynchronous Standup...`);
  const cofounderEval = await orchestratorService.evaluateCofounderProposal(
    {
      persona: 'ADVERSARIAL_CHALLENGER',
      proposalTitle: 'Build custom AI-based matching engine before validating 50 paid client placements',
      proposalDescription: 'Invest 2 months refactoring matching heuristics into custom embedding vector stores.',
      companyContext: {
        name: sampleApp.startupName,
        stage: 'Seed',
        vertical: 'CONSUMER_EDTECH',
        mrrUSD: sampleApp.tractionMetrics.mrr,
        runwayMonths: 8.5,
        northStarMetric: 'Verified Paid Placements / Month',
        currentNorthStarValue: '12 placements',
      },
    },
    'simulation'
  );
  console.log(`      Persona: ${cofounderEval.personaTitle} | Verdict: ${cofounderEval.verdict}`);
  console.log(`      Strategic Alignment: ${cofounderEval.strategicAlignmentScore}/100 | Feasibility Risk: ${cofounderEval.feasibilityRiskScore}/100`);
  console.log(`      Adversarial Red Flag: ${cofounderEval.adversarialRedFlags[0]}`);
  console.log(`      48-Hour Falsification Test: ${cofounderEval.recommended48HourFalsificationTest}`);
  console.log(`      Benchmark Standards: ${cofounderEval.benchmarkStandardsCited.join(' · ')}`);

  console.log('\n========================================================================');
  console.log(' ✅ All Agents, Sovereign Markdown Workforce & Agentic Co-Founder Ready!');
  console.log('========================================================================\n');
}

if (process.argv[2] === 'keys') {
  runKeysCommand(process.argv.slice(3));
} else if (process.argv[2] === 'vault') {
  runVaultCommand(process.argv.slice(3));
} else {
  runCliDemo().catch(err => {
    console.error('CLI Demo failed:', err);
    process.exit(1);
  });
}
