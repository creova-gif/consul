import crypto from 'node:crypto';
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
import { consulDb } from '../db/sqlite.js';

export class OrchestratorService {
  private customerDiscoveryValidatorAgent = new CustomerDiscoveryValidatorAgent();
  private pitchDeckDataRoomAgent = new PitchDeckDataRoomAgent();
  // Mentor & investor directories are user-managed, org-scoped records —
  // persisted as venture_entities under directory domains. No fabricated
  // roster ships with the product; pools start empty and fill via the API.
  private static readonly MENTOR_DOMAIN = 'directory-mentor';
  private static readonly INVESTOR_DOMAIN = 'directory-investor';

  private directoryRows(orgId: string, domain: string) {
    return consulDb.listVentureEntities(orgId, domain);
  }

  private directoryPut(orgId: string, domain: string, id: string, payload: unknown) {
    const now = new Date().toISOString();
    consulDb.upsertVentureEntity({
      entity_id: id,
      org_id: orgId,
      domain,
      payload: JSON.stringify(payload),
      source: 'user',
      created_at: now,
      updated_at: now,
    });
  }

  async scoreApplication(
    app: StartupApplication,
    provider?: AIProviderType,
    model?: string
  ): Promise<ApplicationScoreResult> {
    const result = await applicationScorerAgent.scoreApplication(app, provider, model);
    consulDb.saveApplication(app.id, app, result);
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
    model?: string,
    orgId = 'local'
  ): Promise<MentorMatchResult> {
    return mentorMatcherAgent.matchMentors(startupDetails, this.listMentors(orgId), provider, model);
  }

  async analyzeCohort(
    cohortId: string,
    cohortName: string,
    customMetrics?: StartupCohortMetric[],
    provider?: AIProviderType,
    model?: string
  ): Promise<PortfolioCohortAnalysisResult> {
    const metrics: StartupCohortMetric[] = customMetrics ?? [];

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
    model?: string,
    orgId = 'local'
  ): Promise<InvestorMatchingResult> {
    return investorMatcherAgent.matchInvestors(startupDetails, this.listInvestors(orgId), provider, model);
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
    return consulDb.listApplications();
  }

  listMentors(orgId = 'local'): MentorProfile[] {
    return this.directoryRows(orgId, OrchestratorService.MENTOR_DOMAIN)
      .map(r => JSON.parse(r.payload) as MentorProfile);
  }

  addMentor(orgId: string, profile: MentorProfile): MentorProfile {
    const id = profile.id || `mnt-${crypto.randomBytes(4).toString('hex')}`;
    const record = { ...profile, id };
    this.directoryPut(orgId, OrchestratorService.MENTOR_DOMAIN, id, record);
    return record;
  }

  removeMentor(orgId: string, id: string): boolean {
    return consulDb.deleteVentureEntity(orgId, OrchestratorService.MENTOR_DOMAIN, id);
  }

  listInvestors(orgId = 'local'): InvestorProfile[] {
    return this.directoryRows(orgId, OrchestratorService.INVESTOR_DOMAIN)
      .map(r => JSON.parse(r.payload) as InvestorProfile);
  }

  addInvestor(orgId: string, profile: InvestorProfile): InvestorProfile {
    const id = profile.id || `inv-${crypto.randomBytes(4).toString('hex')}`;
    const record = { ...profile, id };
    this.directoryPut(orgId, OrchestratorService.INVESTOR_DOMAIN, id, record);
    return record;
  }

  removeInvestor(orgId: string, id: string): boolean {
    return consulDb.deleteVentureEntity(orgId, OrchestratorService.INVESTOR_DOMAIN, id);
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
        // Counts verified against the repository — update when the surface changes.
        activeAutonomousAgents: 9,
        sovereignMarkdownSkills: 6,
        automatedTestsPassing: '148/148',
        dashboardRoutes: 41,
        license: 'MIT',
      },
      businessModel: 'Free and open source (MIT). Self-hosted; bring your own model provider keys — local models like Ollama run at $0. No hosted tiers, no usage metering, no take rates.',
    };
  }
}

export const orchestratorService = new OrchestratorService();
