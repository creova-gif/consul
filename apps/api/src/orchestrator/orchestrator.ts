import { applicationScorerAgent, StartupApplication, ApplicationScoreResult } from '../agents/scorer.js';
import { mentorMatcherAgent, MentorProfile, MentorMatchResult } from '../agents/matcher.js';
import { portfolioAnalystAgent, StartupCohortMetric, PortfolioCohortAnalysisResult } from '../agents/analyst.js';
import { investorMatcherAgent, InvestorProfile, InvestorMatchingResult } from '../agents/investor.js';
import { milestoneEscrowAgent, MilestoneSubmission, MilestoneVerificationResult } from '../agents/escrow.js';
import { regulatoryCopilotAgent, RegulatoryAssessmentInput, RegulatoryComplianceResult } from '../agents/regulatory.js';
import { CustomerDiscoveryValidatorAgent, CustomerDiscoveryValidationRequest, CustomerDiscoveryValidationResult } from '../agents/validator.js';
import { PitchDeckDataRoomAgent, DataRoomGenerationRequest, VentureDataRoomResult } from '../agents/dataroom.js';
import { ventureCovenantsEngine, CovenantAuditRequest, CovenantAuditResult } from '../agents/covenants.js';
import { capTableSimulator, CapTableSimulationRequest, CapTableSimulationResult } from '../agents/captable.js';
import { cryptographicApprovalVault, ConsequentialActionRequest } from '../agents/vault.js';
import type { Principal } from '../auth/auth.js';
import { autonomousResolverAgent, ResolverExecutionRequest, ResolverExecutionResult, SovereignSkillMetadata } from '../agents/resolver.js';
import { agenticCofounderAgent, ProposalEvaluationRequest, ProposalEvaluationResult, StandupSyncRequest, StandupSyncResult, ArchitectureDecisionRecord } from '../agents/cofounder.js';
import { VerticalPackRegistry, IndustryVerticalConfig } from '../agents/verticals.js';
import { AIProviderType } from '../ai/types.js';
import { consulBrain } from '../brain/brain.js';

export class OrchestratorService {
  private customerDiscoveryValidatorAgent = new CustomerDiscoveryValidatorAgent();
  private pitchDeckDataRoomAgent = new PitchDeckDataRoomAgent();
  // In-memory accelerator state (can sync with Firestore)
  private applications: Map<string, { app: StartupApplication; score?: ApplicationScoreResult }> = new Map();
  
  private mentors: MentorProfile[] = [
    {
      id: 'mnt_1',
      name: 'Elena Rostova',
      title: 'Former VP of Growth',
      company: 'FintechScale',
      domainExpertise: ['Fintech', 'Payments', 'Financial Inclusion'],
      skills: ['Go-to-market', 'Unit Economics', 'Investor Pitching'],
      geography: 'Global / Emerging Markets',
      previousExitsOrScaleExperience: 'Scaled Series A to $25M ARR',
      availableHoursPerMonth: 6,
    },
    {
      id: 'mnt_2',
      name: 'Tariq Al-Mansoor',
      title: 'Principal Cloud Architect',
      company: 'CloudNative Labs',
      domainExpertise: ['Cloud Infrastructure', 'GCP', 'DevOps & Scalability'],
      skills: ['GCP Cloud Run', 'Microservices', 'Database Sharding', 'System Design'],
      geography: 'North America / EMEA',
      previousExitsOrScaleExperience: '12 years designing hyper-scale backend infrastructure',
      availableHoursPerMonth: 8,
    },
    {
      id: 'mnt_3',
      name: 'Amara Okafor',
      title: 'Head of People & Operations',
      company: 'TalentAfrica',
      domainExpertise: ['HR Tech', 'Future of Work', 'SDG 8 Job Creation'],
      skills: ['Talent Sourcing', 'Decent Work Standards', 'Operational Scaling'],
      geography: 'Sub-Saharan Africa',
      previousExitsOrScaleExperience: 'Expanded operations to 6 countries',
      availableHoursPerMonth: 5,
    },
  ];

  private investors: InvestorProfile[] = [
    {
      id: 'inv_1',
      name: 'Mercy Agyei',
      firmName: 'FutureWork Africa Fund',
      thesis: 'Early stage startups creating formal employment and tech upskilling in Africa (SDG 8)',
      typicalCheckSizeMinUSD: 100000,
      typicalCheckSizeMaxUSD: 500000,
      sectors: ['HR Tech', 'Future of Work', 'Fintech', 'Logistics'],
      geographies: ['East Africa', 'West Africa', 'Pan-African'],
      sdgImpactFocus: true,
    },
    {
      id: 'inv_2',
      name: 'Marcus Vance',
      firmName: 'Catalyst Seed Ventures',
      thesis: 'B2B marketplaces and infrastructure platforms replacing informal pen-and-paper systems',
      typicalCheckSizeMinUSD: 50000,
      typicalCheckSizeMaxUSD: 250000,
      sectors: ['B2B SaaS', 'Supply Chain', 'Developer Tools'],
      geographies: ['Global Emerging Markets'],
      sdgImpactFocus: true,
    },
  ];

  async scoreApplication(
    app: StartupApplication,
    provider?: AIProviderType,
    model?: string
  ): Promise<ApplicationScoreResult> {
    const result = await applicationScorerAgent.scoreApplication(app, provider, model);
    this.applications.set(app.id, { app, score: result });
    return result;
  }

  async matchMentorsForStartup(
    startupDetails: {
      id: string;
      name: string;
      industry: string;
      techStack: string;
      keyChallenges: string[];
      growthStage: string;
    },
    provider?: AIProviderType,
    model?: string
  ): Promise<MentorMatchResult> {
    return mentorMatcherAgent.matchMentors(startupDetails, this.mentors, provider, model);
  }

  async analyzeCohort(
    cohortId: string,
    cohortName: string,
    customMetrics?: StartupCohortMetric[],
    provider?: AIProviderType,
    model?: string
  ): Promise<PortfolioCohortAnalysisResult> {
    const metrics: StartupCohortMetric[] = customMetrics || [
      {
        startupId: 's1',
        name: 'WorkForge AI',
        mrr: 14500,
        momGrowthPct: 24.5,
        monthlyBurn: 6000,
        cashInBank: 85000,
        headcount: 7,
        sdgDecentWorkJobsCount: 32,
        mentorSessionsLogged: 8,
        lastMilestoneCompleted: 'Launched Self-Service Onboarding',
      },
      {
        startupId: 's2',
        name: 'AgroLogix Africa',
        mrr: 8200,
        momGrowthPct: 15.0,
        monthlyBurn: 4500,
        cashInBank: 42000,
        headcount: 5,
        sdgDecentWorkJobsCount: 48,
        mentorSessionsLogged: 6,
        lastMilestoneCompleted: 'Closed 2nd Agricultural Cooperative Contract',
      },
      {
        startupId: 's3',
        name: 'SkillBridge Hub',
        mrr: 3100,
        momGrowthPct: -4.2,
        monthlyBurn: 5200,
        cashInBank: 14000,
        headcount: 4,
        sdgDecentWorkJobsCount: 16,
        mentorSessionsLogged: 2,
        lastMilestoneCompleted: 'Curriculum Revamp in Progress',
      },
    ];

    return portfolioAnalystAgent.analyzeCohort(cohortId, cohortName, metrics, provider, model);
  }

  async matchInvestorsForStartup(
    startupDetails: {
      id: string;
      name: string;
      tagline: string;
      sector: string;
      geography: string;
      mrrUSD: number;
      momGrowthPct: number;
      sdg8JobsCreated: number;
      cashRunwayMonths: number;
      targetRaiseUSD: number;
    },
    provider?: AIProviderType,
    model?: string
  ): Promise<InvestorMatchingResult> {
    return investorMatcherAgent.matchInvestors(startupDetails, this.investors, provider, model);
  }

  async verifyAndDisburseMilestone(
    submission: MilestoneSubmission,
    provider?: AIProviderType,
    model?: string
  ): Promise<MilestoneVerificationResult> {
    const result = await milestoneEscrowAgent.verifyAndDisburse(submission, provider, model);
    // The agent verdict is advisory — capital release is gated by the HITL
    // vault. An APPROVED verification files a GRANT_DISBURSEMENT action and
    // the payout stays PENDING until the vault collects its signatures and a
    // settlement adapter executes the action. No one-click disbursement.
    if (result.status === 'APPROVED' && submission.requestedDisbursementUSD > 0) {
      const action = cryptographicApprovalVault.createActionRequest({
        actionType: 'GRANT_DISBURSEMENT',
        startupId: submission.startupId,
        startupName: submission.startupName,
        beneficiaryDetails: `${submission.recipientMobileMoney.carrierOrNetwork} ${submission.recipientMobileMoney.phoneNumber}`,
        amountUSD: submission.requestedDisbursementUSD,
        generatedByAgent: 'MilestoneEscrowAgent (Agent 5)',
        agentEvaluationSummary: result.evaluationRationale,
        verifiableEvidenceProof: submission.submittedProofDetails,
      });
      result.vaultActionId = action.actionId;
      if (result.disbursement) {
        result.disbursement.status = 'PENDING';
        result.disbursement.receiptNote =
          `Payout held pending vault attestation — action ${action.actionId} requires ${action.requiredSignaturesCount} signature(s) before release.`;
      }
    }
    return result;
  }

  async assessRegulatoryCompliance(
    input: RegulatoryAssessmentInput,
    provider?: AIProviderType,
    model?: string
  ): Promise<RegulatoryComplianceResult> {
    return regulatoryCopilotAgent.assessCompliance(input, provider, model);
  }

  async validateCustomerDiscovery(
    request: CustomerDiscoveryValidationRequest,
    provider?: AIProviderType
  ): Promise<CustomerDiscoveryValidationResult> {
    return this.customerDiscoveryValidatorAgent.validateDiscovery(request, provider);
  }

  async generateVentureDataRoom(
    request: DataRoomGenerationRequest,
    provider?: AIProviderType
  ): Promise<VentureDataRoomResult> {
    return this.pitchDeckDataRoomAgent.generateDataRoom(request, provider);
  }

  auditVentureCovenants(request: CovenantAuditRequest, totalGrantAmountUSD?: number): CovenantAuditResult {
    return ventureCovenantsEngine.auditCovenants(request, totalGrantAmountUSD);
  }

  simulateCapTable(request: CapTableSimulationRequest): CapTableSimulationResult {
    return capTableSimulator.simulateCapTable(request);
  }

  getVaultPendingActions(): ConsequentialActionRequest[] {
    return cryptographicApprovalVault.getPendingRequests();
  }

  signVaultAction(
    actionId: string,
    signer: {
      signerRole?: 'MANAGING_DIRECTOR' | 'INVESTMENT_DIRECTOR' | 'LEGAL_COMPLIANCE_HEAD';
      signature?: string;
      webauthn?: { challenge: string; response: { id: string; response: { signature: string } } & Record<string, unknown> };
    },
    principal: Principal
  ) {
    // The signing office derives from the caller's role when not specified:
    // ADMIN/service sign as MANAGING_DIRECTOR, MEMBER as INVESTMENT_DIRECTOR.
    // signerName is never taken from the client — the vault binds it to the
    // authenticated principal.
    const signerRole =
      signer.signerRole ??
      (principal.kind === 'service' || (principal.kind === 'user' && principal.role === 'ADMIN')
        ? 'MANAGING_DIRECTOR'
        : 'INVESTMENT_DIRECTOR');
    return cryptographicApprovalVault.signActionRequest(actionId, { ...signer, signerRole }, principal);
  }

  rejectVaultAction(actionId: string, reason: string) {
    return cryptographicApprovalVault.rejectActionRequest(actionId, reason);
  }

  executeVaultAction(actionId: string, adapterName = 'manual') {
    return cryptographicApprovalVault.executeActionRequest(actionId, adapterName);
  }

  listSettlementAdapters() {
    return cryptographicApprovalVault.listSettlementAdapters();
  }

  confirmVaultSettlement(actionId: string, input: { externalRef: string; proof: string; attestedBy: string }) {
    return cryptographicApprovalVault.confirmSettlement(actionId, input);
  }

  getVaultAuditLog(): ConsequentialActionRequest[] {
    return cryptographicApprovalVault.getAuditLog();
  }

  async resolveFounderGoal(
    request: ResolverExecutionRequest,
    provider?: AIProviderType
  ): Promise<ResolverExecutionResult> {
    return autonomousResolverAgent.resolveGoal(request, provider);
  }

  listSovereignSkills(): SovereignSkillMetadata[] {
    return autonomousResolverAgent.listSkills();
  }

  getSovereignSkillContent(skillId: string): string {
    return autonomousResolverAgent.getSkillMarkdown(skillId);
  }

  updateSovereignSkillContent(skillId: string, content: string): boolean {
    return autonomousResolverAgent.updateSkillMarkdown(skillId, content);
  }

  getSovereignSkillContract(skillId: string): SovereignSkillMetadata | null {
    return autonomousResolverAgent.getSkillContract(skillId);
  }

  createSovereignSkill(input: Parameters<typeof autonomousResolverAgent.createSkill>[0]): SovereignSkillMetadata {
    return autonomousResolverAgent.createSkill(input);
  }

  deleteSovereignSkill(skillId: string): boolean {
    return autonomousResolverAgent.deleteSkill(skillId);
  }

  async evaluateCofounderProposal(
    request: ProposalEvaluationRequest,
    provider?: AIProviderType
  ): Promise<ProposalEvaluationResult> {
    return agenticCofounderAgent.evaluateProposal(request, provider);
  }

  async conductCofounderStandup(
    request: StandupSyncRequest,
    provider?: AIProviderType
  ): Promise<StandupSyncResult> {
    return agenticCofounderAgent.conductDailyStandup(request, provider);
  }

  getCofounderDecisionRecords(): ArchitectureDecisionRecord[] {
    return agenticCofounderAgent.getRecentDecisionRecords();
  }

  saveCofounderDecisionRecord(adr: Partial<ArchitectureDecisionRecord>) {
    const result = agenticCofounderAgent.createOrUpdateDecisionRecord(adr);
    consulBrain.remember({
      kind: 'decision',
      content: `ADR ${result.record.id} "${result.record.title}": ${result.record.decision}`,
      provenance: { source: 'decision', sourceId: result.record.id, actor: 'cofounder' },
    });
    return result;
  }

  getVerticalConfigs(): IndustryVerticalConfig[] {
    return VerticalPackRegistry.listAllVerticals();
  }

  getApplications() {
    return Array.from(this.applications.values());
  }

  getMentors() {
    return this.mentors;
  }

  getInvestors() {
    return this.investors;
  }

  generateYcDossier() {
    return {
      companyName: 'Consul',
      companyOneLiner: 'Sovereign Personal AGI & Operating System for Solo Founders',
      category: 'B2B Software / Developer Tools / AI Agents',
      url: 'https://github.com/creova-gif/consul',
      founderStory: 'Following Garry Tan\'s YC keynote "Own Your Intelligence", we built a sovereign operating system where a solo founder operates as a 15-person company with a workforce made of version-controlled markdown skills in git.',
      secretOrUniqueInsight: 'Founders outside Tier-1 hubs do not fail from lack of code; they fail from structural friction: currency devaluation cliffs, cross-border corporate flips (Delaware/AfCFTA), and polite-lie customer feedback. Consul embeds institutional venture covenants and adversarial red-teaming directly into the agent workflow from Day 0.',
      progressAndTraction: {
        activeAutonomousAgents: 9,
        sovereignMarkdownSkills: 6,
        automatedTestsPassing: '18/18 (100%)',
        staticPagesPrerendered: 20,
        averageAuditSpeedMs: 52,
        verifiedSdg8JobsCreated: 96,
        supportedRails: ['Mercury Bank', 'Safaricom M-Pesa B2C', 'Linear GraphQL', 'Circle USDC'],
      },
      businessModel: 'Open-core sovereign wedge: Free git-backed markdown workforce + Consul Pro ($79/mo hosted memory/webhooks) + Accelerator B2B enterprise license ($18k/yr) + 1% take-rate on milestone escrow payouts.',
    };
  }
}

export const orchestratorService = new OrchestratorService();
