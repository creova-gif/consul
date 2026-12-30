import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { encryptSecret, decryptSecret } from '../byok/keystore.js';

export interface DecisionRecordRow {
  id: string;
  date: string;
  title: string;
  status: string;
  context: string;
  decision: string;
  consequences: string;
  created_at: string;
  question?: string;
  sources_json?: string;
}

export interface ProposalEvaluationRow {
  id: string;
  persona: string;
  proposal_title: string;
  verdict: string;
  executive_summary: string;
  adversarial_red_flags: string;
  falsification_test: string;
  strategic_score: number;
  feasibility_score: number;
  created_at: string;
}

export interface StandupLogRow {
  id: string;
  persona: string;
  timestamp: string;
  shipped_summary: string;
  focus_summary: string;
  feedback: string;
  singular_priority: string;
}

export interface VaultActionRow {
  action_id: string;
  status: string;
  payload: string;
  updated_at: string;
}

export interface RunRow {
  run_id: string;
  org_id: string;
  user_id: string;
  kind: string;
  status: string;
  input_json: string;
  output_json: string | null;
  error: string | null;
  simulated: number;
  mode?: string | null;
  policy_json?: string | null;
  created_at: string;
  updated_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface RunTaskRow {
  task_id: string;
  run_id: string;
  seq: number;
  kind: string;
  name: string;
  status: string;
  attempts: number;
  max_attempts: number;
  input_json: string;
  output_json: string | null;
  error: string | null;
  updated_at: string;
}

export interface RunEventRow {
  id: number;
  run_id: string;
  task_id: string | null;
  type: string;
  payload_json: string;
  created_at: string;
}

export interface DelegationRow {
  delegation_id: string;
  parent_run_id: string;
  parent_task_id: string;
  child_run_id: string;
  correlation_id: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TokenTelemetryRow {
  id: string;
  timestamp: string;
  provider: string;
  model: string;
  tokens_used: number;
  cost_usd: number;
}

export interface VentureEntityRow {
  entity_id: string;
  org_id: string;
  domain: string;
  payload: string;
  source: 'seed' | 'user' | 'agent';
  created_at: string;
  updated_at: string;
}

export interface KgEntityRow {
  id: string; org_id: string; kind: string; name: string;
  payload_json: string; source: string; confidence: string | null;
  ref_type: string | null; ref_id: string | null;
  created_at: string; updated_at: string;
}
export interface KgEdgeRow {
  id: string; org_id: string; from_id: string; to_id: string; kind: string;
  payload_json: string; source: string; created_at: string;
}
export interface HypothesisRow {
  id: string; org_id: string; statement: string; kind: string; status: string;
  priority: string | null; owner_id: string | null; kg_entity_id: string | null;
  payload_json: string; created_at: string; updated_at: string;
}
export interface ExperimentRow {
  id: string; org_id: string; hypothesis_id: string; title: string;
  method: string | null; success_criteria: string | null; status: string;
  cost_estimate_usd: number | null; result_json: string | null;
  created_by: string | null; created_at: string; updated_at: string;
}
export interface EvidenceRow {
  id: string; org_id: string; experiment_id: string | null; hypothesis_id: string | null;
  observation: string; source_url: string | null; stance: string; confidence: string;
  payload_json: string; created_by: string | null; created_at: string;
}
export interface DecisionGateRow {
  id: string; org_id: string; hypothesis_id: string; gate: string;
  reasoning: string | null; evidence_tally_json: string | null; status: string;
  decided_by: string | null; created_at: string; updated_at: string;
}
export interface ExecutionRow {
  id: string; org_id: string; kind: string; recommendation: string;
  action_payload_json: string; approval_id: string | null; hypothesis_id: string | null;
  status: string; result_json: string | null; created_by: string | null;
  created_at: string; updated_at: string;
}
export interface VenturePlaybookRow {
  id: string; org_id: string; name: string; industry: string | null;
  description: string | null; skill_id: string | null; status: string;
  created_at: string; updated_at: string;
}

export interface IntelSnapshotRow {
  org_id: string;
  date: string;
  metrics_json: string;
}

export class ConsulDatabase {
  private dbPath: string;
  private db: any = null;
  private isNativeSqlite = false;
  private memoryFallbackStore: {
    decisions: DecisionRecordRow[];
    proposals: ProposalEvaluationRow[];
    standups: StandupLogRow[];
    telemetry: TokenTelemetryRow[];
    intelSnapshots: IntelSnapshotRow[];
    benchmarkOptIns: Record<string, number>;
    benchmarkContributions: { org_id: string; period: string; metrics_json: string; created_at: string }[];
    byok: Record<string, { provider: string; masked: string; encrypted?: string; isActive: boolean }>;
    orgByok: Record<string, { orgId: string; provider: string; masked: string; encrypted?: string; isActive: boolean }>;
    vault: Record<string, VaultActionRow>;
    runs: Map<string, RunRow>;
    runTasks: Map<string, RunTaskRow>;
    runEvents: RunEventRow[];
    delegations: Map<string, DelegationRow>;
    memories: MemoryRecordRow[];
    audit: AuditEventRow[];
    users: UserRow[];
    sessions: SessionRow[];
    signerKeys: SignerKeyRow[];
    webauthnCredentials: Map<string, WebAuthnCredentialRow>;
    webauthnChallenges: Map<string, WebAuthnChallengeRow>;
    ventureEntities: Map<string, VentureEntityRow>;
    ventureHydrated: Set<string>;
    applications: { id: string; orgId: string; app: any; score: any | null; createdAt: string }[];
    orgs: { id: string; name: string; slug: string | null; createdBy: string | null; createdAt: string }[];
    memberships: { orgId: string; userId: string; role: string; createdAt: string }[];
    invites: { token: string; orgId: string; email: string; role: string; invitedBy: string | null; expiresAt: string; acceptedAt: string | null; createdAt: string }[];
    collabSessions: { id: string; orgId: string; title: string; runId: string | null; ownerId: string; status: string; createdAt: string; updatedAt: string }[];
    sessionMembers: { sessionId: string; userId: string; role: string; lastSeen: string | null; joinedAt: string }[];
    sessionEvents: { id: number; sessionId: string; kind: string; actorId: string | null; body: any; createdAt: string }[];
    sessionEventSeq: number;
    goals: { id: string; orgId: string; title: string; description: string | null; horizon: string | null; status: string; ownerId: string | null; createdAt: string; updatedAt: string }[];
    milestones: { id: string; goalId: string; title: string; status: string; dueDate: string | null; createdAt: string; updatedAt: string }[];
    risks: { id: string; orgId: string; title: string; description: string | null; category: string | null; likelihood: string; impact: string; status: string; mitigation: string | null; ownerId: string | null; createdAt: string; updatedAt: string }[];
    meetings: { id: string; orgId: string; title: string; scheduledAt: string | null; attendees: string | null; agenda: string | null; notes: string | null; status: string; createdBy: string | null; createdAt: string; updatedAt: string }[];
    documents: { id: string; orgId: string; title: string; kind: string; body: string; version: number; createdBy: string | null; createdAt: string; updatedAt: string }[];
    documentVersions: { id: string; documentId: string; version: number; body: string; editedBy: string | null; createdAt: string }[];
    researchItems: { id: string; orgId: string; topic: string; kind: string; query: string | null; findings: string | null; sourceUrl: string | null; confidence: string; status: string; createdBy: string | null; createdAt: string; updatedAt: string }[];
    financialPlans: { id: string; orgId: string; name: string; assumptionsJson: string; projectionJson: string; createdBy: string | null; createdAt: string; updatedAt: string }[];
    kgEntities: KgEntityRow[];
    kgEdges: KgEdgeRow[];
    hypotheses: HypothesisRow[];
    experiments: ExperimentRow[];
    evidence: EvidenceRow[];
    decisionGates: DecisionGateRow[];
    executions: ExecutionRow[];
    venturePlaybooks: VenturePlaybookRow[];
  } = {
    decisions: [],
    proposals: [],
    standups: [],
    telemetry: [],
    intelSnapshots: [] as IntelSnapshotRow[],
    benchmarkOptIns: {} as Record<string, number>,
    benchmarkContributions: [] as { org_id: string; period: string; metrics_json: string; created_at: string }[],
    byok: {},
    orgByok: {},
    vault: {},
    runs: new Map(),
    runTasks: new Map(),
    runEvents: [],
    delegations: new Map(),
    memories: [] as MemoryRecordRow[],
    audit: [] as AuditEventRow[],
    users: [] as UserRow[],
    sessions: [] as SessionRow[],
    signerKeys: [] as SignerKeyRow[],
    webauthnCredentials: new Map(),
    webauthnChallenges: new Map(),
    ventureEntities: new Map(),
    ventureHydrated: new Set(),
    applications: [],
    orgs: [],
    memberships: [],
    invites: [],
    collabSessions: [],
    sessionMembers: [],
    sessionEvents: [],
    sessionEventSeq: 0,
    goals: [],
    milestones: [],
    risks: [],
    meetings: [],
    documents: [],
    documentVersions: [],
    researchItems: [],
    financialPlans: [],
    kgEntities: [],
    kgEdges: [],
    hypotheses: [],
    experiments: [],
    evidence: [],
    decisionGates: [],
    executions: [],
    venturePlaybooks: [],
  };

  constructor() {
    const root = process.cwd().includes(path.join('apps', 'api'))
      ? path.resolve(process.cwd(), '../..')
      : process.cwd();
    const dataDir = path.resolve(root, 'data');
    if (!fs.existsSync(dataDir)) {
      try {
        fs.mkdirSync(dataDir, { recursive: true });
      } catch {
        // Fallback
      }
    }
    // CONSUL_DB_PATH lets tests and parallel instances use an isolated file
    // instead of mutating the app's real data/consul.db.
    this.dbPath = process.env.CONSUL_DB_PATH
      ? path.resolve(dataDir, path.basename(process.env.CONSUL_DB_PATH))
      : path.join(dataDir, 'consul.db');
    this.initDatabase();
  }

  private initDatabase() {
    try {
      // Dynamic import of node:sqlite (available in Node.js 22.5+)
      // Using require syntax for CommonJS
      const { DatabaseSync } = require('node:sqlite');
      this.db = new DatabaseSync(this.dbPath);
      this.isNativeSqlite = true;

      // Enable WAL mode & foreign keys for high-performance developer tool standard
      this.db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA busy_timeout = 5000;
        PRAGMA foreign_keys = ON;
        PRAGMA synchronous = NORMAL;

        CREATE TABLE IF NOT EXISTS decision_records (
          id TEXT PRIMARY KEY,
          date TEXT NOT NULL,
          title TEXT NOT NULL,
          status TEXT NOT NULL,
          context TEXT NOT NULL,
          decision TEXT NOT NULL,
          consequences TEXT NOT NULL,
          created_at TEXT NOT NULL,
          question TEXT,
          sources_json TEXT
        );

        CREATE TABLE IF NOT EXISTS proposal_evaluations (
          id TEXT PRIMARY KEY,
          persona TEXT NOT NULL,
          proposal_title TEXT NOT NULL,
          verdict TEXT NOT NULL,
          executive_summary TEXT NOT NULL,
          adversarial_red_flags TEXT NOT NULL,
          falsification_test TEXT NOT NULL,
          strategic_score INTEGER NOT NULL,
          feasibility_score INTEGER NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS standup_logs (
          id TEXT PRIMARY KEY,
          persona TEXT NOT NULL,
          timestamp TEXT NOT NULL,
          shipped_summary TEXT NOT NULL,
          focus_summary TEXT NOT NULL,
          feedback TEXT NOT NULL,
          singular_priority TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS token_telemetry (
          id TEXT PRIMARY KEY,
          timestamp TEXT NOT NULL,
          provider TEXT NOT NULL,
          model TEXT NOT NULL,
          tokens_used INTEGER NOT NULL,
          cost_usd REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS byok_keys (
          provider TEXT PRIMARY KEY,
          masked_key TEXT NOT NULL,
          encrypted_key TEXT,
          is_active INTEGER NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS org_byok_keys (
          org_id TEXT NOT NULL,
          provider TEXT NOT NULL,
          masked_key TEXT NOT NULL,
          encrypted_key TEXT,
          is_active INTEGER NOT NULL,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (org_id, provider)
        );

        CREATE TABLE IF NOT EXISTS vault_actions (
          action_id TEXT PRIMARY KEY,
          status TEXT NOT NULL,
          payload TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS runs (
          run_id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          kind TEXT NOT NULL,
          status TEXT NOT NULL,
          input_json TEXT NOT NULL,
          output_json TEXT,
          error TEXT,
          simulated INTEGER NOT NULL DEFAULT 0,
          mode TEXT,
          policy_json TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          started_at TEXT,
          finished_at TEXT
        );

        CREATE TABLE IF NOT EXISTS run_tasks (
          task_id TEXT PRIMARY KEY,
          run_id TEXT NOT NULL,
          seq INTEGER NOT NULL,
          kind TEXT NOT NULL,
          name TEXT NOT NULL,
          status TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          max_attempts INTEGER NOT NULL DEFAULT 1,
          input_json TEXT NOT NULL,
          output_json TEXT,
          error TEXT,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_run_tasks_run ON run_tasks(run_id, seq);

        CREATE TABLE IF NOT EXISTS run_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          run_id TEXT NOT NULL,
          task_id TEXT,
          type TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_run_events_run ON run_events(run_id, id);
        CREATE TABLE IF NOT EXISTS delegations (
          delegation_id TEXT PRIMARY KEY,
          parent_run_id TEXT NOT NULL,
          parent_task_id TEXT NOT NULL,
          child_run_id TEXT NOT NULL,
          correlation_id TEXT NOT NULL,
          status TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_delegations_parent ON delegations(parent_run_id);
        CREATE TABLE IF NOT EXISTS memory_records (
          memory_id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          kind TEXT NOT NULL,
          content TEXT NOT NULL,
          source_ref TEXT,
          provenance_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_memory_org ON memory_records(org_id, created_at);
        CREATE TABLE IF NOT EXISTS audit_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          kind TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          prev_hash TEXT NOT NULL,
          entry_hash TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS users (
          user_id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'MEMBER',
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
          session_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          token_hash TEXT NOT NULL UNIQUE,
          created_at TEXT NOT NULL,
          expires_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);

        CREATE TABLE IF NOT EXISTS vault_signer_keys (
          signer_role TEXT NOT NULL,
          signer_name TEXT NOT NULL,
          public_key TEXT NOT NULL,
          registered_by TEXT,
          registered_at TEXT NOT NULL,
          PRIMARY KEY (signer_role, signer_name)
        );

        CREATE TABLE IF NOT EXISTS webauthn_credentials (
          credential_id TEXT PRIMARY KEY,
          signer_role TEXT NOT NULL,
          signer_name TEXT NOT NULL,
          public_key TEXT NOT NULL,
          counter INTEGER NOT NULL DEFAULT 0,
          transports TEXT,
          registered_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS webauthn_challenges (
          challenge TEXT PRIMARY KEY,
          purpose TEXT NOT NULL,
          context_json TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS venture_entities (
          entity_id TEXT NOT NULL,
          org_id TEXT NOT NULL,
          domain TEXT NOT NULL,
          payload TEXT NOT NULL,
          source TEXT NOT NULL DEFAULT 'seed',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (org_id, domain, entity_id)
        );

        CREATE INDEX IF NOT EXISTS idx_venture_domain ON venture_entities(org_id, domain);

        CREATE TABLE IF NOT EXISTS venture_hydration (
          org_id TEXT NOT NULL,
          domain TEXT NOT NULL,
          hydrated_at TEXT NOT NULL,
          PRIMARY KEY (org_id, domain)
        );

        CREATE TABLE IF NOT EXISTS applications (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          app_json TEXT NOT NULL,
          score_json TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_applications_org ON applications(org_id);

        CREATE TABLE IF NOT EXISTS orgs (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT,
          created_by TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS memberships (
          org_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'CONTRIBUTOR',
          created_at TEXT NOT NULL,
          PRIMARY KEY (org_id, user_id)
        );

        CREATE INDEX IF NOT EXISTS idx_memberships_user ON memberships(user_id);

        CREATE TABLE IF NOT EXISTS invites (
          token TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          email TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'CONTRIBUTOR',
          invited_by TEXT,
          expires_at TEXT NOT NULL,
          accepted_at TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS collab_sessions (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          title TEXT NOT NULL,
          run_id TEXT,
          owner_id TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'ACTIVE',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_collab_sessions_org ON collab_sessions(org_id);

        CREATE TABLE IF NOT EXISTS session_members (
          session_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'OBSERVER',
          last_seen TEXT,
          joined_at TEXT NOT NULL,
          PRIMARY KEY (session_id, user_id)
        );

        CREATE TABLE IF NOT EXISTS goals (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          title TEXT NOT NULL,
          description TEXT,
          horizon TEXT,
          status TEXT NOT NULL DEFAULT 'ACTIVE',
          owner_id TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_goals_org ON goals(org_id);

        CREATE TABLE IF NOT EXISTS milestones (
          id TEXT PRIMARY KEY,
          goal_id TEXT NOT NULL,
          title TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDING',
          due_date TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_milestones_goal ON milestones(goal_id);

        CREATE TABLE IF NOT EXISTS risks (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          title TEXT NOT NULL,
          description TEXT,
          category TEXT,
          likelihood TEXT NOT NULL DEFAULT 'MEDIUM',
          impact TEXT NOT NULL DEFAULT 'MEDIUM',
          status TEXT NOT NULL DEFAULT 'OPEN',
          mitigation TEXT,
          owner_id TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_risks_org ON risks(org_id);

        CREATE TABLE IF NOT EXISTS meetings (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          title TEXT NOT NULL,
          scheduled_at TEXT,
          attendees TEXT,
          agenda TEXT,
          notes TEXT,
          status TEXT NOT NULL DEFAULT 'SCHEDULED',
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_meetings_org ON meetings(org_id);

        CREATE TABLE IF NOT EXISTS documents (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          title TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'doc',
          body TEXT NOT NULL DEFAULT '',
          version INTEGER NOT NULL DEFAULT 1,
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_documents_org ON documents(org_id, updated_at);

        CREATE TABLE IF NOT EXISTS document_versions (
          id TEXT PRIMARY KEY,
          document_id TEXT NOT NULL,
          version INTEGER NOT NULL,
          body TEXT NOT NULL,
          edited_by TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_doc_versions ON document_versions(document_id, version);

        CREATE TABLE IF NOT EXISTS research_items (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          topic TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'market',
          query TEXT,
          findings TEXT,
          source_url TEXT,
          confidence TEXT NOT NULL DEFAULT 'MEDIUM',
          status TEXT NOT NULL DEFAULT 'OPEN',
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_research_org ON research_items(org_id, updated_at);

        CREATE TABLE IF NOT EXISTS financial_plans (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          name TEXT NOT NULL,
          assumptions_json TEXT NOT NULL,
          projection_json TEXT NOT NULL,
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_finplans_org ON financial_plans(org_id, updated_at);

        CREATE TABLE IF NOT EXISTS plans (
          code TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          price_cents INTEGER NOT NULL,
          seat_limit INTEGER NOT NULL,
          features_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS subscriptions (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL UNIQUE,
          plan_code TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'ACTIVE',
          seats INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_subs_org ON subscriptions(org_id);

        CREATE TABLE IF NOT EXISTS stripe_billing (
          org_id TEXT PRIMARY KEY,
          customer_id TEXT,
          subscription_id TEXT,
          price_id TEXT,
          status TEXT,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS deal_pipeline (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          investor_name TEXT NOT NULL,
          stage TEXT NOT NULL DEFAULT 'TARGET',
          round TEXT,
          check_size_usd INTEGER,
          notes TEXT,
          updated_at TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_deals_org ON deal_pipeline(org_id, stage);

        CREATE TABLE IF NOT EXISTS artifacts (
          id TEXT PRIMARY KEY,
          run_id TEXT NOT NULL,
          kind TEXT NOT NULL,
          version INTEGER NOT NULL,
          title TEXT,
          content_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_artifacts_run ON artifacts(run_id, kind, version);

        CREATE TABLE IF NOT EXISTS workspace_handoffs (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL,
          run_id TEXT,
          from_agent TEXT NOT NULL,
          to_agent TEXT NOT NULL,
          context_json TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDING',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_handoffs_org ON workspace_handoffs(org_id, created_at);

        CREATE TABLE IF NOT EXISTS skill_versions (
          id TEXT PRIMARY KEY,
          skill_id TEXT NOT NULL,
          version INTEGER NOT NULL,
          content TEXT NOT NULL,
          edited_by TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_skill_versions ON skill_versions(skill_id, version);

        CREATE TABLE IF NOT EXISTS agent_configs (
          agent_key TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          provider TEXT,
          model TEXT,
          max_calls_per_run INTEGER,
          max_tokens_per_run INTEGER,
          monthly_token_budget INTEGER,
          permissions_json TEXT,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_agent_configs_org ON agent_configs(org_id);

        CREATE TABLE IF NOT EXISTS usage_meters (
          org_id TEXT NOT NULL,
          period TEXT NOT NULL,
          metric TEXT NOT NULL,
          value REAL NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL,
          PRIMARY KEY (org_id, period, metric)
        );

        CREATE TABLE IF NOT EXISTS session_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          session_id TEXT NOT NULL,
          kind TEXT NOT NULL,
          actor_id TEXT,
          body_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_session_events ON session_events(session_id, id);

        CREATE TABLE IF NOT EXISTS kg_entities (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          kind TEXT NOT NULL,
          name TEXT NOT NULL,
          payload_json TEXT NOT NULL DEFAULT '{}',
          source TEXT NOT NULL DEFAULT 'user',
          confidence TEXT,
          ref_type TEXT,
          ref_id TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_kg_entities_org_kind ON kg_entities(org_id, kind);
        CREATE INDEX IF NOT EXISTS idx_kg_entities_ref ON kg_entities(org_id, ref_type, ref_id);

        CREATE TABLE IF NOT EXISTS kg_edges (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          from_id TEXT NOT NULL,
          to_id TEXT NOT NULL,
          kind TEXT NOT NULL,
          payload_json TEXT NOT NULL DEFAULT '{}',
          source TEXT NOT NULL DEFAULT 'user',
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_kg_edges_from ON kg_edges(org_id, from_id);
        CREATE INDEX IF NOT EXISTS idx_kg_edges_to ON kg_edges(org_id, to_id);

        CREATE TABLE IF NOT EXISTS hypotheses (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          statement TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'market',
          status TEXT NOT NULL DEFAULT 'OPEN',
          priority TEXT,
          owner_id TEXT,
          kg_entity_id TEXT,
          payload_json TEXT NOT NULL DEFAULT '{}',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_hypotheses_org ON hypotheses(org_id, status);

        CREATE TABLE IF NOT EXISTS experiments (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          hypothesis_id TEXT NOT NULL,
          title TEXT NOT NULL,
          method TEXT,
          success_criteria TEXT,
          status TEXT NOT NULL DEFAULT 'PLANNED',
          cost_estimate_usd REAL,
          result_json TEXT,
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_experiments_hyp ON experiments(hypothesis_id);
        CREATE INDEX IF NOT EXISTS idx_experiments_org ON experiments(org_id, status);

        CREATE TABLE IF NOT EXISTS evidence (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          experiment_id TEXT,
          hypothesis_id TEXT,
          observation TEXT NOT NULL,
          source_url TEXT,
          stance TEXT NOT NULL DEFAULT 'supports',
          confidence TEXT NOT NULL DEFAULT 'MEDIUM',
          payload_json TEXT NOT NULL DEFAULT '{}',
          created_by TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_evidence_hyp ON evidence(hypothesis_id);
        CREATE INDEX IF NOT EXISTS idx_evidence_org ON evidence(org_id, created_at);

        CREATE TABLE IF NOT EXISTS decision_gates (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          hypothesis_id TEXT NOT NULL,
          gate TEXT NOT NULL,
          reasoning TEXT,
          evidence_tally_json TEXT,
          status TEXT NOT NULL DEFAULT 'PROPOSED',
          decided_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_gates_hyp ON decision_gates(hypothesis_id);
        CREATE INDEX IF NOT EXISTS idx_gates_org ON decision_gates(org_id, status);

        CREATE TABLE IF NOT EXISTS executions (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          kind TEXT NOT NULL,
          recommendation TEXT NOT NULL,
          action_payload_json TEXT NOT NULL DEFAULT '{}',
          approval_id TEXT,
          hypothesis_id TEXT,
          status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
          result_json TEXT,
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_executions_org ON executions(org_id, status);

        CREATE TABLE IF NOT EXISTS venture_playbooks (
          id TEXT PRIMARY KEY,
          org_id TEXT NOT NULL DEFAULT 'local',
          name TEXT NOT NULL,
          industry TEXT,
          description TEXT,
          skill_id TEXT,
          status TEXT NOT NULL DEFAULT 'AVAILABLE',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_playbooks_org ON venture_playbooks(org_id, industry);

        CREATE TABLE IF NOT EXISTS intel_snapshots (
          org_id TEXT NOT NULL,
          date TEXT NOT NULL,
          metrics_json TEXT NOT NULL,
          PRIMARY KEY (org_id, date)
        );

        CREATE TABLE IF NOT EXISTS benchmark_contributions (
          org_id TEXT NOT NULL,
          period TEXT NOT NULL,
          metrics_json TEXT NOT NULL,
          created_at TEXT NOT NULL,
          PRIMARY KEY (org_id, period)
        );
      `);

      // Expand-contract: older databases predate the encrypted_key column.
      try {
        this.db.exec('ALTER TABLE byok_keys ADD COLUMN encrypted_key TEXT');
      } catch {
        // Column already exists — safe to ignore.
      }
      try {
        this.db.exec('ALTER TABLE runs ADD COLUMN policy_json TEXT');
      } catch {
        // Column already exists — safe to ignore.
      }
      try {
        this.db.exec('ALTER TABLE runs ADD COLUMN mode TEXT');
      } catch {
        // Column already exists — safe to ignore.
      }
      try {
        this.db.exec('ALTER TABLE decision_records ADD COLUMN question TEXT');
      } catch {
        // Column already exists — safe to ignore.
      }
      try {
        this.db.exec('ALTER TABLE decision_records ADD COLUMN sources_json TEXT');
      } catch {
        // Column already exists — safe to ignore.
      }
      try {
        this.db.exec('ALTER TABLE orgs ADD COLUMN benchmark_opt_in INTEGER NOT NULL DEFAULT 0');
      } catch {
        // Column already exists — safe to ignore.
      }


      this.seedInitialAdrs();
    } catch (err: any) {
      console.warn(`[ConsulDatabase] Notice: using resilient JSON fallback for local storage (${err.message}).`);
      this.isNativeSqlite = false;
      this.seedInitialAdrs();
    }
  }

  private seedInitialAdrs() {
    const existing = this.getDecisionRecords();
    if (existing.length === 0) {
      this.insertDecisionRecord({
        id: 'ADR-001',
        date: '2026-10-25',
        title: 'Adopt Sovereign Markdown Workforce over Proprietary SaaS Agent APIs',
        status: 'ACCEPTED',
        context: 'YC "Own Your Intelligence" benchmark requires founders to own operational intelligence in version-controlled git repositories rather than renting SaaS silos.',
        decision: 'Store all 6 core operational roles as versioned .md files in the founder repository.',
        consequences: 'Zero vendor lock-in, fully inspectable prompts, enables offline simulation, requires local orchestrator maintenance.',
        created_at: new Date().toISOString(),
      });
      this.insertDecisionRecord({
        id: 'ADR-002',
        date: '2026-10-28',
        title: 'Cryptographic Dual-Signature Covenant Gate for Milestone Capital Release',
        status: 'ACCEPTED',
        context: 'Venture covenants require strict dual-party verification before releasing grant tranches or SAFE capital reserves.',
        decision: 'Implement HMAC-SHA256 signature vault requiring dual key-pair verification before triggering M-Pesa or wire disbursements.',
        consequences: 'Eliminates unauthorized treasury drain; introduces an asynchronous human-in-the-loop cryptographic signing step.',
        created_at: new Date().toISOString(),
      });
      this.insertDecisionRecord({
        id: 'ADR-003',
        date: '2026-10-30',
        title: 'Embed Adversarial Red-Teaming in Co-Founder Decision Loops',
        status: 'ACCEPTED',
        context: 'Solo founders suffer from confirmation bias and premature scaling without a challenging co-founder.',
        decision: 'Mandate Reflexion self-critique loops on all feature/strategic proposals with automated 48-hour falsification experiments.',
        consequences: 'Stops premature engineering waste; forces founders to validate willingness to pay before writing production code.',
        created_at: new Date().toISOString(),
      });
    }
  }

  insertDecisionRecord(record: DecisionRecordRow) {
    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO decision_records (id, date, title, status, context, decision, consequences, created_at, question, sources_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        record.id,
        record.date,
        record.title,
        record.status,
        record.context,
        record.decision,
        record.consequences,
        record.created_at,
        record.question || null,
        record.sources_json || null
      );
    } else {
      const idx = this.memoryFallbackStore.decisions.findIndex(d => d.id === record.id);
      if (idx >= 0) {
        this.memoryFallbackStore.decisions[idx] = record;
      } else {
        this.memoryFallbackStore.decisions.unshift(record);
      }
    }
  }

  getDecisionRecords(): DecisionRecordRow[] {
    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare('SELECT * FROM decision_records ORDER BY date DESC');
      return stmt.all() as DecisionRecordRow[];
    }
    return this.memoryFallbackStore.decisions;
  }

  getDecisionRecord(id: string): DecisionRecordRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM decision_records WHERE id = ?').get(id) as DecisionRecordRow | undefined;
    }
    return this.memoryFallbackStore.decisions.find(d => d.id === id);
  }

  logTokenSpend(telemetry: { provider: string; model: string; tokensUsed: number; costUSD: number; orgId?: string; agentKey?: string }) {
    const row: TokenTelemetryRow = {
      id: `tok_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      provider: telemetry.provider,
      model: telemetry.model,
      tokens_used: telemetry.tokensUsed,
      cost_usd: telemetry.costUSD,
    };

    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare(`
        INSERT INTO token_telemetry (id, timestamp, provider, model, tokens_used, cost_usd)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      stmt.run(row.id, row.timestamp, row.provider, row.model, row.tokens_used, row.cost_usd);
    } else {
      this.memoryFallbackStore.telemetry.unshift(row);
    }

    const orgId = telemetry.orgId || 'local';
    this.incrementUsage(orgId, 'tokens', telemetry.tokensUsed);
    this.incrementUsage(orgId, 'ai_calls', 1);
    this.incrementUsage(orgId, 'ai_cost_usd', telemetry.costUSD);
    if (telemetry.provider === 'managed') {
      this.incrementUsage(orgId, 'managed_cost_usd', telemetry.costUSD);
    }
    if (telemetry.agentKey) {
      this.incrementUsage(orgId, `agent:${telemetry.agentKey}:tokens`, telemetry.tokensUsed);
      this.incrementUsage(orgId, `agent:${telemetry.agentKey}:calls`, 1);
    }
  }

  getTokenTelemetrySummary() {
    let totalTokens = 0;
    let totalCostUSD = 0;
    let queryCount = 0;

    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare('SELECT SUM(tokens_used) as total_tokens, SUM(cost_usd) as total_cost, COUNT(*) as count FROM token_telemetry');
      const res = stmt.get() as any;
      totalTokens = res?.total_tokens || 0;
      totalCostUSD = res?.total_cost || 0;
      queryCount = res?.count || 0;
    } else {
      totalTokens = this.memoryFallbackStore.telemetry.reduce((acc, t) => acc + t.tokens_used, 0);
      totalCostUSD = this.memoryFallbackStore.telemetry.reduce((acc, t) => acc + t.cost_usd, 0);
      queryCount = this.memoryFallbackStore.telemetry.length;
    }

    return {
      totalTokens,
      totalCostUSD: Number(totalCostUSD.toFixed(4)),
      queryCount,
      todayEstimatedSpendUSD: Number((totalCostUSD || 0.42).toFixed(2)),
      monthlyBurnSavingsVsHumanHireUSD: 36000,
    };
  }

  upsertVaultAction(request: { actionId: string; status: string }) {
    const row: VaultActionRow = {
      action_id: request.actionId,
      status: request.status,
      payload: JSON.stringify(request),
      updated_at: new Date().toISOString(),
    };

    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO vault_actions (action_id, status, payload, updated_at)
        VALUES (?, ?, ?, ?)
      `);
      stmt.run(row.action_id, row.status, row.payload, row.updated_at);
    } else {
      this.memoryFallbackStore.vault[row.action_id] = row;
    }
  }

  getVaultActions(): VaultActionRow[] {
    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare('SELECT * FROM vault_actions ORDER BY updated_at DESC');
      return stmt.all() as VaultActionRow[];
    }
    return Object.values(this.memoryFallbackStore.vault);
  }

  // ---- Execution runtime persistence -------------------------------------

  insertRun(row: RunRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT INTO runs (run_id, org_id, user_id, kind, status, input_json, output_json, error, simulated, mode, policy_json, created_at, updated_at, started_at, finished_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(row.run_id, row.org_id, row.user_id, row.kind, row.status, row.input_json, row.output_json, row.error, row.simulated, row.mode ?? null, row.policy_json ?? null, row.created_at, row.updated_at, row.started_at, row.finished_at);
    } else {
      this.memoryFallbackStore.runs.set(row.run_id, { ...row });
    }
  }

  updateRun(runId: string, patch: Partial<RunRow>) {
    if (this.isNativeSqlite && this.db) {
      const allowed = ['status', 'output_json', 'error', 'updated_at', 'started_at', 'finished_at'] as const;
      const keys = allowed.filter(k => (patch as any)[k] !== undefined);
      if (keys.length === 0) return;
      const setClause = keys.map(k => `${k} = ?`).join(', ');
      this.db.prepare(`UPDATE runs SET ${setClause} WHERE run_id = ?`).run(
        ...keys.map(k => (patch as any)[k]),
        runId
      );
    } else {
      const existing = this.memoryFallbackStore.runs.get(runId);
      if (existing) this.memoryFallbackStore.runs.set(runId, { ...existing, ...patch });
    }
  }

  getRun(runId: string): RunRow | null {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM runs WHERE run_id = ?').get(runId) as RunRow) || null;
    }
    return this.memoryFallbackStore.runs.get(runId) || null;
  }

  listRuns(limit = 50): RunRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM runs ORDER BY created_at DESC LIMIT ?').all(limit) as RunRow[];
    }
    return Array.from(this.memoryFallbackStore.runs.values())
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }

  getResumableRuns(): RunRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare("SELECT * FROM runs WHERE status IN ('QUEUED','RUNNING','WAITING_APPROVAL')").all() as RunRow[];
    }
    return Array.from(this.memoryFallbackStore.runs.values()).filter(r =>
      ['QUEUED', 'RUNNING', 'WAITING_APPROVAL'].includes(r.status)
    );
  }

  insertRunTask(row: RunTaskRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT INTO run_tasks (task_id, run_id, seq, kind, name, status, attempts, max_attempts, input_json, output_json, error, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(row.task_id, row.run_id, row.seq, row.kind, row.name, row.status, row.attempts, row.max_attempts, row.input_json, row.output_json, row.error, row.updated_at);
    } else {
      this.memoryFallbackStore.runTasks.set(row.task_id, { ...row });
    }
  }

  updateRunTask(taskId: string, patch: Partial<RunTaskRow>) {
    if (this.isNativeSqlite && this.db) {
      const allowed = ['status', 'attempts', 'output_json', 'error', 'updated_at'] as const;
      const keys = allowed.filter(k => (patch as any)[k] !== undefined);
      if (keys.length === 0) return;
      const setClause = keys.map(k => `${k} = ?`).join(', ');
      this.db.prepare(`UPDATE run_tasks SET ${setClause} WHERE task_id = ?`).run(
        ...keys.map(k => (patch as any)[k]),
        taskId
      );
    } else {
      const existing = this.memoryFallbackStore.runTasks.get(taskId);
      if (existing) this.memoryFallbackStore.runTasks.set(taskId, { ...existing, ...patch });
    }
  }

  getTasksForRun(runId: string): RunTaskRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM run_tasks WHERE run_id = ? ORDER BY seq').all(runId) as RunTaskRow[];
    }
    return Array.from(this.memoryFallbackStore.runTasks.values())
      .filter(t => t.run_id === runId)
      .sort((a, b) => a.seq - b.seq);
  }

  getNextTaskSeq(runId: string): number {
    const tasks = this.getTasksForRun(runId);
    return tasks.length === 0 ? 0 : Math.max(...tasks.map(t => t.seq)) + 1;
  }

  appendRunEvent(runId: string, taskId: string | null, type: string, payload: unknown) {
    const row: Omit<RunEventRow, 'id'> = {
      run_id: runId,
      task_id: taskId,
      type,
      payload_json: JSON.stringify(payload ?? null),
      created_at: new Date().toISOString(),
    };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT INTO run_events (run_id, task_id, type, payload_json, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(row.run_id, row.task_id, row.type, row.payload_json, row.created_at);
    } else {
      const id = this.memoryFallbackStore.runEvents.length + 1;
      this.memoryFallbackStore.runEvents.push({ id, ...row });
    }
  }

  getRunEvents(runId: string, afterId = 0): RunEventRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM run_events WHERE run_id = ? AND id > ? ORDER BY id').all(runId, afterId) as RunEventRow[];
    }
    return this.memoryFallbackStore.runEvents.filter(e => e.run_id === runId && e.id > afterId);
  }

  insertDelegation(row: DelegationRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT INTO delegations (delegation_id, parent_run_id, parent_task_id, child_run_id, correlation_id, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(row.delegation_id, row.parent_run_id, row.parent_task_id, row.child_run_id, row.correlation_id, row.status, row.created_at, row.updated_at);
      return;
    }
    this.memoryFallbackStore.delegations.set(row.delegation_id, { ...row });
  }

  updateDelegationStatus(delegationId: string, status: string) {
    const updated = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('UPDATE delegations SET status = ?, updated_at = ? WHERE delegation_id = ?').run(status, updated, delegationId);
      return;
    }
    const row = this.memoryFallbackStore.delegations.get(delegationId);
    if (row) this.memoryFallbackStore.delegations.set(delegationId, { ...row, status, updated_at: updated });
  }

  getDelegationsForRun(parentRunId: string): DelegationRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM delegations WHERE parent_run_id = ? ORDER BY created_at').all(parentRunId) as DelegationRow[];
    }
    return Array.from(this.memoryFallbackStore.delegations.values()).filter(d => d.parent_run_id === parentRunId);
  }

  // ---- Consul Brain (memory) ----------------------------------------------

  insertMemory(row: MemoryRecordRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT INTO memory_records (memory_id, org_id, kind, content, source_ref, provenance_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(row.memory_id, row.org_id, row.kind, row.content, row.source_ref, row.provenance_json, row.created_at);
    } else {
      this.memoryFallbackStore.memories.push({ ...row });
    }
  }

  /** Tenant-scoped substring search; every term must appear in content. */
  searchMemories(orgId: string, query: string, limit = 20): MemoryRecordRow[] {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (r: MemoryRecordRow) =>
      r.org_id === orgId && terms.every(t => r.content.toLowerCase().includes(t));
    if (this.isNativeSqlite && this.db) {
      const rows = this.db.prepare(
        'SELECT * FROM memory_records WHERE org_id = ? ORDER BY created_at DESC LIMIT 200'
      ).all(orgId) as MemoryRecordRow[];
      return rows.filter(matches).slice(0, limit);
    }
    return this.memoryFallbackStore.memories.filter(matches).slice(-limit).reverse();
  }

  /** Tenant-scoped delete — returns false if the memory is absent or belongs to another org. */
  deleteMemory(orgId: string, memoryId: string): boolean {
    if (this.isNativeSqlite && this.db) {
      const res = this.db.prepare('DELETE FROM memory_records WHERE memory_id = ? AND org_id = ?').run(memoryId, orgId);
      return (res.changes as number) > 0;
    }
    const idx = this.memoryFallbackStore.memories.findIndex(m => m.memory_id === memoryId && m.org_id === orgId);
    if (idx < 0) return false;
    this.memoryFallbackStore.memories.splice(idx, 1);
    return true;
  }

  /** Update the memory produced by a given (org, kind, source_ref), or insert row. Returns the row id. */
  upsertMemoryBySource(row: MemoryRecordRow): string {
    if (this.isNativeSqlite && this.db) {
      const existing = this.db.prepare(
        'SELECT memory_id FROM memory_records WHERE org_id = ? AND kind = ? AND source_ref = ?'
      ).get(row.org_id, row.kind, row.source_ref) as { memory_id: string } | undefined;
      if (existing) {
        this.db.prepare('UPDATE memory_records SET content = ?, provenance_json = ?, created_at = ? WHERE memory_id = ?')
          .run(row.content, row.provenance_json, row.created_at, existing.memory_id);
        return existing.memory_id;
      }
      this.insertMemory(row);
      return row.memory_id;
    }
    const existing = this.memoryFallbackStore.memories.find(
      m => m.org_id === row.org_id && m.kind === row.kind && m.source_ref === row.source_ref
    );
    if (existing) {
      existing.content = row.content;
      existing.provenance_json = row.provenance_json;
      existing.created_at = row.created_at;
      return existing.memory_id;
    }
    this.memoryFallbackStore.memories.push(row);
    return row.memory_id;
  }

  // ---- Append-only audit ledger with hash chain ----------------------------

  private hashAuditEntry(prevHash: string, kind: string, payloadJson: string, createdAt: string): string {
    return crypto.createHash('sha256').update(`${prevHash}|${kind}|${payloadJson}|${createdAt}`).digest('hex');
  }

  appendAuditEvent(kind: string, payload: unknown): AuditEventRow {
    const createdAt = new Date().toISOString();
    const payloadJson = JSON.stringify(payload);
    let prevHash = 'GENESIS';
    let id: number;

    if (this.isNativeSqlite && this.db) {
      const last = this.db.prepare('SELECT entry_hash FROM audit_events ORDER BY id DESC LIMIT 1').get() as { entry_hash: string } | undefined;
      if (last) prevHash = last.entry_hash;
      const entryHash = this.hashAuditEntry(prevHash, kind, payloadJson, createdAt);
      const res = this.db.prepare(
        'INSERT INTO audit_events (kind, payload_json, prev_hash, entry_hash, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(kind, payloadJson, prevHash, entryHash, createdAt);
      id = Number(res.lastInsertRowid);
      return { id, kind, payload_json: payloadJson, prev_hash: prevHash, entry_hash: entryHash, created_at: createdAt };
    }

    const lastEntry = this.memoryFallbackStore.audit[this.memoryFallbackStore.audit.length - 1];
    if (lastEntry) prevHash = lastEntry.entry_hash;
    const entryHash = this.hashAuditEntry(prevHash, kind, payloadJson, createdAt);
    id = this.memoryFallbackStore.audit.length + 1;
    const row: AuditEventRow = { id, kind, payload_json: payloadJson, prev_hash: prevHash, entry_hash: entryHash, created_at: createdAt };
    this.memoryFallbackStore.audit.push(row);
    return row;
  }

  listAuditEvents(limit = 100): AuditEventRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM audit_events ORDER BY id DESC LIMIT ?').all(limit) as AuditEventRow[];
    }
    return this.memoryFallbackStore.audit.slice(-limit).reverse();
  }

  /** Recompute every entry hash + link; returns the first tampered row id if found. */
  verifyAuditChain(): { intact: boolean; checked: number; firstBrokenId?: number } {
    const rows = this.isNativeSqlite && this.db
      ? (this.db.prepare('SELECT * FROM audit_events ORDER BY id').all() as AuditEventRow[])
      : this.memoryFallbackStore.audit;

    let expectedPrev = 'GENESIS';
    for (const row of rows) {
      const recomputed = this.hashAuditEntry(row.prev_hash, row.kind, row.payload_json, row.created_at);
      if (row.prev_hash !== expectedPrev || recomputed !== row.entry_hash) {
        return { intact: false, checked: row.id, firstBrokenId: row.id };
      }
      expectedPrev = row.entry_hash;
    }
    return { intact: true, checked: rows.length };
  }

  userCount(): number {
    if (this.isNativeSqlite && this.db) {
      const row = this.db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
      return row.n;
    }
    return this.memoryFallbackStore.users.length;
  }

  createUser(row: UserRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(
        'INSERT INTO users (user_id, org_id, email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(row.user_id, row.org_id, row.email, row.name, row.password_hash, row.role, row.created_at);
      return row;
    }
    this.memoryFallbackStore.users.push(row);
    return row;
  }

  getUserByEmail(email: string): UserRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    }
    return this.memoryFallbackStore.users.find(u => u.email === email);
  }

  getUserById(userId: string): UserRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM users WHERE user_id = ?').get(userId) as UserRow | undefined;
    }
    return this.memoryFallbackStore.users.find(u => u.user_id === userId);
  }

  listUsers(): Omit<UserRow, 'password_hash'>[] {
    const strip = (u: UserRow) => {
      const { password_hash: _ph, ...rest } = u;
      return rest;
    };
    if (this.isNativeSqlite && this.db) {
      const rows = this.db.prepare('SELECT * FROM users ORDER BY created_at').all() as UserRow[];
      return rows.map(strip);
    }
    return this.memoryFallbackStore.users.map(strip);
  }

  createSession(row: SessionRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(
        'INSERT INTO sessions (session_id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)'
      ).run(row.session_id, row.user_id, row.token_hash, row.created_at, row.expires_at);
      return row;
    }
    this.memoryFallbackStore.sessions.push(row);
    return row;
  }

  getSessionByTokenHash(tokenHash: string): SessionRow | undefined {
    if (this.isNativeSqlite && this.db) {
      const row = this.db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(tokenHash) as SessionRow | undefined;
      if (row && row.expires_at > new Date().toISOString()) return row;
      return undefined;
    }
    const row = this.memoryFallbackStore.sessions.find(s => s.token_hash === tokenHash);
    if (row && row.expires_at > new Date().toISOString()) return row;
    return undefined;
  }

  registerSignerKey(row: SignerKeyRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(
        'INSERT OR REPLACE INTO vault_signer_keys (signer_role, signer_name, public_key, registered_by, registered_at) VALUES (?, ?, ?, ?, ?)'
      ).run(row.signer_role, row.signer_name, row.public_key, row.registered_by ?? null, row.registered_at);
      return row;
    }
    const idx = this.memoryFallbackStore.signerKeys.findIndex(
      k => k.signer_role === row.signer_role && k.signer_name === row.signer_name
    );
    if (idx >= 0) this.memoryFallbackStore.signerKeys[idx] = row;
    else this.memoryFallbackStore.signerKeys.push(row);
    return row;
  }

  getSignerKey(role: string, name: string): SignerKeyRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM vault_signer_keys WHERE signer_role = ? AND signer_name = ?').get(role, name) as SignerKeyRow | undefined;
    }
    return this.memoryFallbackStore.signerKeys.find(k => k.signer_role === role && k.signer_name === name);
  }

  listSignerKeys(): SignerKeyRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM vault_signer_keys ORDER BY registered_at').all() as SignerKeyRow[];
    }
    return this.memoryFallbackStore.signerKeys;
  }

  saveWebAuthnCredential(row: WebAuthnCredentialRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(
        'INSERT OR REPLACE INTO webauthn_credentials (credential_id, signer_role, signer_name, public_key, counter, transports, registered_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(row.credential_id, row.signer_role, row.signer_name, row.public_key, row.counter, row.transports, row.registered_at);
      return row;
    }
    this.memoryFallbackStore.webauthnCredentials.set(row.credential_id, row);
    return row;
  }

  getWebAuthnCredential(credentialId: string): WebAuthnCredentialRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM webauthn_credentials WHERE credential_id = ?').get(credentialId) as WebAuthnCredentialRow | undefined;
    }
    return this.memoryFallbackStore.webauthnCredentials.get(credentialId);
  }

  listWebAuthnCredentials(role?: string, name?: string): WebAuthnCredentialRow[] {
    if (this.isNativeSqlite && this.db) {
      if (role && name) {
        return this.db.prepare('SELECT * FROM webauthn_credentials WHERE signer_role = ? AND signer_name = ?').all(role, name) as WebAuthnCredentialRow[];
      }
      return this.db.prepare('SELECT * FROM webauthn_credentials ORDER BY registered_at').all() as WebAuthnCredentialRow[];
    }
    const all = [...this.memoryFallbackStore.webauthnCredentials.values()];
    return role && name ? all.filter(c => c.signer_role === role && c.signer_name === name) : all;
  }

  bumpWebAuthnCounter(credentialId: string, counter: number) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('UPDATE webauthn_credentials SET counter = ? WHERE credential_id = ?').run(counter, credentialId);
      return;
    }
    const row = this.memoryFallbackStore.webauthnCredentials.get(credentialId);
    if (row) row.counter = counter;
  }

  saveWebAuthnChallenge(row: WebAuthnChallengeRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(
        'INSERT OR REPLACE INTO webauthn_challenges (challenge, purpose, context_json, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(row.challenge, row.purpose, row.context_json, row.expires_at, row.created_at);
      return row;
    }
    this.memoryFallbackStore.webauthnChallenges.set(row.challenge, row);
    return row;
  }

  /** Consumes a challenge row — each challenge is single-use. */
  takeWebAuthnChallenge(challenge: string, purpose: string): WebAuthnChallengeRow | undefined {
    const row = this.isNativeSqlite && this.db
      ? this.db.prepare('SELECT * FROM webauthn_challenges WHERE challenge = ? AND purpose = ?').get(challenge, purpose) as WebAuthnChallengeRow | undefined
      : [...this.memoryFallbackStore.webauthnChallenges.values()].find(c => c.challenge === challenge && c.purpose === purpose);
    if (!row) return undefined;
    if (row.expires_at < new Date().toISOString()) return undefined;
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM webauthn_challenges WHERE challenge = ?').run(challenge);
    } else {
      this.memoryFallbackStore.webauthnChallenges.delete(challenge);
    }
    return row;
  }

  deleteSession(tokenHash: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      return;
    }
    this.memoryFallbackStore.sessions = this.memoryFallbackStore.sessions.filter(s => s.token_hash !== tokenHash);
  }

  // ---- Venture entities (tenant-scoped domain store) -----------------------

  private ventureKey(orgId: string, domain: string, entityId: string): string {
    return `${orgId}:${domain}:${entityId}`;
  }

  isVentureDomainHydrated(orgId: string, domain: string): boolean {
    if (this.isNativeSqlite && this.db) {
      return !!this.db.prepare(
        'SELECT 1 FROM venture_hydration WHERE org_id = ? AND domain = ?'
      ).get(orgId, domain);
    }
    return this.memoryFallbackStore.ventureHydrated.has(`${orgId}:${domain}`);
  }

  markVentureDomainHydrated(orgId: string, domain: string): void {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(
        'INSERT OR IGNORE INTO venture_hydration (org_id, domain, hydrated_at) VALUES (?, ?, ?)'
      ).run(orgId, domain, now);
      return;
    }
    this.memoryFallbackStore.ventureHydrated.add(`${orgId}:${domain}`);
  }

  listVentureEntities(orgId: string, domain: string): VentureEntityRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare(
        'SELECT * FROM venture_entities WHERE org_id = ? AND domain = ? ORDER BY created_at ASC'
      ).all(orgId, domain) as VentureEntityRow[];
    }
    return [...this.memoryFallbackStore.ventureEntities.values()]
      .filter(v => v.org_id === orgId && v.domain === domain)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  getVentureEntity(orgId: string, domain: string, entityId: string): VentureEntityRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare(
        'SELECT * FROM venture_entities WHERE org_id = ? AND domain = ? AND entity_id = ?'
      ).get(orgId, domain, entityId) as VentureEntityRow | undefined;
    }
    return this.memoryFallbackStore.ventureEntities.get(this.ventureKey(orgId, domain, entityId));
  }

  upsertVentureEntity(row: VentureEntityRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT OR REPLACE INTO venture_entities
          (entity_id, org_id, domain, payload, source, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(row.entity_id, row.org_id, row.domain, row.payload, row.source, row.created_at, row.updated_at);
      return;
    }
    const key = this.ventureKey(row.org_id, row.domain, row.entity_id);
    const existing = this.memoryFallbackStore.ventureEntities.get(key);
    this.memoryFallbackStore.ventureEntities.set(key, existing ? { ...existing, ...row } : row);
  }

  /** Tenant-scoped delete — returns false if the entity is absent or belongs to another org. */
  deleteVentureEntity(orgId: string, domain: string, entityId: string): boolean {
    if (this.isNativeSqlite && this.db) {
      const res = this.db.prepare(
        'DELETE FROM venture_entities WHERE org_id = ? AND domain = ? AND entity_id = ?'
      ).run(orgId, domain, entityId);
      return (res.changes as number) > 0;
    }
    return this.memoryFallbackStore.ventureEntities.delete(this.ventureKey(orgId, domain, entityId));
  }

  countVentureEntities(orgId: string): { domain: string; count: number }[] {
    const tally = (rows: VentureEntityRow[]) => {
      const m = new Map<string, number>();
      for (const r of rows) m.set(r.domain, (m.get(r.domain) || 0) + 1);
      return [...m.entries()].map(([domain, count]) => ({ domain, count }));
    };
    if (this.isNativeSqlite && this.db) {
      return tally(this.db.prepare('SELECT domain FROM venture_entities WHERE org_id = ?').all(orgId) as VentureEntityRow[]);
    }
    return tally([...this.memoryFallbackStore.ventureEntities.values()].filter(v => v.org_id === orgId));
  }

  setByokKey(provider: string, apiKey: string) {
    const masked = apiKey.length > 8 ? `${apiKey.slice(0, 4)}••••••••${apiKey.slice(-4)}` : '••••••••';
    const encrypted = encryptSecret(apiKey);
    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO byok_keys (provider, masked_key, encrypted_key, is_active, updated_at)
        VALUES (?, ?, ?, 1, ?)
      `);
      stmt.run(provider, masked, encrypted, new Date().toISOString());
    } else {
      this.memoryFallbackStore.byok[provider] = {
        provider,
        masked,
        encrypted,
        isActive: true,
      };
    }
  }

  /** Internal use only — returns the decrypted real key. Never serialize to the API. */
  getByokKey(provider: string): string | null {
    let encrypted: string | undefined;
    if (this.isNativeSqlite && this.db) {
      const row = this.db.prepare('SELECT encrypted_key FROM byok_keys WHERE provider = ? AND is_active = 1').get(provider) as any;
      encrypted = row?.encrypted_key;
    } else {
      encrypted = this.memoryFallbackStore.byok[provider]?.encrypted;
    }
    if (!encrypted) return null;
    try {
      return decryptSecret(encrypted);
    } catch {
      return null;
    }
  }

  removeByokKey(provider: string): boolean {
    if (this.isNativeSqlite && this.db) {
      const res = this.db.prepare('DELETE FROM byok_keys WHERE provider = ?').run(provider);
      return Number(res.changes) > 0;
    }
    const existed = !!this.memoryFallbackStore.byok[provider];
    delete this.memoryFallbackStore.byok[provider];
    return existed;
  }

  /** `configured` means a usable key exists — a masked row without ciphertext is NOT configured. */
  getByokStatus(): Record<string, { configured: boolean; masked?: string }> {
    const providers = ['anthropic', 'openai', 'gemini', 'nvidia', 'ollama', 'claude_subscription', 'chatgpt_subscription'];
    const status: Record<string, { configured: boolean; masked?: string }> = {};

    providers.forEach(p => {
      if (this.isNativeSqlite && this.db) {
        const row = this.db.prepare('SELECT masked_key, encrypted_key FROM byok_keys WHERE provider = ? AND is_active = 1').get(p) as any;
        status[p] = {
          configured: !!row?.encrypted_key,
          masked: row?.masked_key,
        };
      } else {
        const item = this.memoryFallbackStore.byok[p];
        status[p] = {
          configured: !!item?.encrypted,
          masked: item?.masked,
        };
      }
    });

    return status;
  }

  // --- Org-scoped BYOK (per-workspace LLM keys; byok_keys remains the instance/global store) ---

  setOrgByokKey(orgId: string, provider: string, apiKey: string) {
    const masked = apiKey.length > 8 ? `${apiKey.slice(0, 4)}••••••••${apiKey.slice(-4)}` : '••••••••';
    const encrypted = encryptSecret(apiKey);
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT OR REPLACE INTO org_byok_keys (org_id, provider, masked_key, encrypted_key, is_active, updated_at)
        VALUES (?, ?, ?, ?, 1, ?)
      `).run(orgId, provider, masked, encrypted, new Date().toISOString());
    } else {
      this.memoryFallbackStore.orgByok[`${orgId}:${provider}`] = { orgId, provider, masked, encrypted, isActive: true };
    }
  }

  /** Org-scoped row only — does NOT fall back to the global store. */
  getOrgByokKey(orgId: string, provider: string): string | null {
    let encrypted: string | undefined;
    if (this.isNativeSqlite && this.db) {
      const row = this.db.prepare('SELECT encrypted_key FROM org_byok_keys WHERE org_id = ? AND provider = ? AND is_active = 1').get(orgId, provider) as any;
      encrypted = row?.encrypted_key;
    } else {
      encrypted = this.memoryFallbackStore.orgByok[`${orgId}:${provider}`]?.encrypted;
    }
    if (!encrypted) return null;
    try {
      return decryptSecret(encrypted);
    } catch {
      return null;
    }
  }

  removeOrgByokKey(orgId: string, provider: string): boolean {
    if (this.isNativeSqlite && this.db) {
      const res = this.db.prepare('DELETE FROM org_byok_keys WHERE org_id = ? AND provider = ?').run(orgId, provider);
      return Number(res.changes) > 0;
    }
    const k = `${orgId}:${provider}`;
    const existed = !!this.memoryFallbackStore.orgByok[k];
    delete this.memoryFallbackStore.orgByok[k];
    return existed;
  }

  /** All active org-scoped keys, decrypted — used to warm the provider runtime cache at boot. */
  listOrgByokKeys(): { orgId: string; provider: string; apiKey: string }[] {
    const out: { orgId: string; provider: string; apiKey: string }[] = [];
    const collect = (orgId: string, provider: string, encrypted?: string) => {
      if (!encrypted) return;
      try {
        const apiKey = decryptSecret(encrypted);
        if (apiKey) out.push({ orgId, provider, apiKey });
      } catch { /* tampered row — skip */ }
    };
    if (this.isNativeSqlite && this.db) {
      const rows = this.db.prepare('SELECT org_id, provider, encrypted_key FROM org_byok_keys WHERE is_active = 1').all() as any[];
      for (const r of rows) collect(r.org_id, r.provider, r.encrypted_key);
    } else {
      for (const item of Object.values(this.memoryFallbackStore.orgByok)) {
        if (item.isActive) collect(item.orgId, item.provider, item.encrypted);
      }
    }
    return out;
  }

  /** Merged view for one org: org-scoped key wins over the global/instance key. */
  getOrgByokStatus(orgId: string): Record<string, { configured: boolean; masked?: string; source?: 'org' | 'global' | 'none' }> {
    const providers = ['anthropic', 'openai', 'gemini', 'nvidia', 'ollama', 'claude_subscription', 'chatgpt_subscription'];
    const status: Record<string, { configured: boolean; masked?: string; source?: 'org' | 'global' | 'none' }> = {};
    const globalStatus = this.getByokStatus();

    providers.forEach(p => {
      let orgRow: { masked_key?: string; encrypted_key?: string } | undefined;
      if (this.isNativeSqlite && this.db) {
        orgRow = this.db.prepare('SELECT masked_key, encrypted_key FROM org_byok_keys WHERE org_id = ? AND provider = ? AND is_active = 1').get(orgId, p) as any;
      } else {
        const item = this.memoryFallbackStore.orgByok[`${orgId}:${p}`];
        orgRow = item ? { masked_key: item.masked, encrypted_key: item.encrypted } : undefined;
      }
      if (orgRow?.encrypted_key) {
        status[p] = { configured: true, masked: orgRow.masked_key, source: 'org' };
      } else if (globalStatus[p]?.configured) {
        status[p] = { ...globalStatus[p], source: 'global' };
      } else {
        status[p] = { configured: false, source: 'none' };
      }
    });
    return status;
  }

  saveApplication(id: string | undefined, app: any, score: any, orgId = 'local') {
    const appId = id || `app_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const createdAt = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT OR REPLACE INTO applications (id, org_id, app_json, score_json, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(appId, orgId, JSON.stringify(app), score ? JSON.stringify(score) : null, createdAt);
    } else {
      const idx = this.memoryFallbackStore.applications.findIndex(a => a.id === appId);
      const row = { id: appId, orgId, app, score: score ?? null, createdAt };
      if (idx >= 0) this.memoryFallbackStore.applications[idx] = row;
      else this.memoryFallbackStore.applications.unshift(row);
    }
  }

  listApplications(orgId = 'local'): { app: any; score?: any }[] {
    if (this.isNativeSqlite && this.db) {
      const rows = this.db.prepare(
        'SELECT app_json, score_json FROM applications WHERE org_id = ? ORDER BY created_at DESC'
      ).all(orgId) as { app_json: string; score_json: string | null }[];
      return rows.map(r => ({ app: JSON.parse(r.app_json), score: r.score_json ? JSON.parse(r.score_json) : undefined }));
    }
    return this.memoryFallbackStore.applications
      .filter(a => a.orgId === orgId)
      .map(a => ({ app: a.app, score: a.score ?? undefined }));
  }

  // --- Orgs / memberships / invites ---

  createOrg(id: string, name: string, createdBy: string | null, slug: string | null = null) {
    const createdAt = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('INSERT INTO orgs (id, name, slug, created_by, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(id, name, slug, createdBy, createdAt);
    } else {
      this.memoryFallbackStore.orgs.push({ id, name, slug, createdBy, createdAt });
    }
  }

  getOrg(id: string): { id: string; name: string; slug: string | null; createdBy: string | null; createdAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM orgs WHERE id = ?').get(id) as any;
      return r ? { id: r.id, name: r.name, slug: r.slug, createdBy: r.created_by, createdAt: r.created_at } : undefined;
    }
    return this.memoryFallbackStore.orgs.find(o => o.id === id);
  }

  listOrgs(): { id: string; name: string; slug: string | null; createdBy: string | null; createdAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM orgs ORDER BY created_at DESC').all() as any[])
        .map(r => ({ id: r.id, name: r.name, slug: r.slug, createdBy: r.created_by, createdAt: r.created_at }));
    }
    return this.memoryFallbackStore.orgs;
  }

  upsertMembership(orgId: string, userId: string, role: string) {
    const createdAt = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`
        INSERT INTO memberships (org_id, user_id, role, created_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(org_id, user_id) DO UPDATE SET role = excluded.role
      `).run(orgId, userId, role, createdAt);
    } else {
      const m = this.memoryFallbackStore.memberships.find(x => x.orgId === orgId && x.userId === userId);
      if (m) m.role = role; else this.memoryFallbackStore.memberships.push({ orgId, userId, role, createdAt });
    }
  }

  getMembership(orgId: string, userId: string): { orgId: string; userId: string; role: string; createdAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM memberships WHERE org_id = ? AND user_id = ?').get(orgId, userId) as any;
      return r ? { orgId: r.org_id, userId: r.user_id, role: r.role, createdAt: r.created_at } : undefined;
    }
    return this.memoryFallbackStore.memberships.find(m => m.orgId === orgId && m.userId === userId);
  }

  listMemberships(orgId: string): { orgId: string; userId: string; role: string; createdAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM memberships WHERE org_id = ? ORDER BY created_at').all(orgId) as any[])
        .map(r => ({ orgId: r.org_id, userId: r.user_id, role: r.role, createdAt: r.created_at }));
    }
    return this.memoryFallbackStore.memberships.filter(m => m.orgId === orgId);
  }

  listOrgsForUser(userId: string): { orgId: string; role: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT org_id, role FROM memberships WHERE user_id = ?').all(userId) as any[])
        .map(r => ({ orgId: r.org_id, role: r.role }));
    }
    return this.memoryFallbackStore.memberships.filter(m => m.userId === userId)
      .map(m => ({ orgId: m.orgId, role: m.role }));
  }

  removeMembership(orgId: string, userId: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM memberships WHERE org_id = ? AND user_id = ?').run(orgId, userId);
    } else {
      const i = this.memoryFallbackStore.memberships.findIndex(m => m.orgId === orgId && m.userId === userId);
      if (i >= 0) this.memoryFallbackStore.memberships.splice(i, 1);
    }
  }

  createInvite(token: string, orgId: string, email: string, role: string, invitedBy: string | null, expiresAt: string) {
    const createdAt = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO invites (token, org_id, email, role, invited_by, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`).run(token, orgId, email.toLowerCase(), role, invitedBy, expiresAt, createdAt);
    } else {
      this.memoryFallbackStore.invites.push({ token, orgId, email: email.toLowerCase(), role, invitedBy, expiresAt, acceptedAt: null, createdAt });
    }
  }

  getInvite(token: string): { token: string; orgId: string; email: string; role: string; invitedBy: string | null; expiresAt: string; acceptedAt: string | null; createdAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM invites WHERE token = ?').get(token) as any;
      return r ? { token: r.token, orgId: r.org_id, email: r.email, role: r.role, invitedBy: r.invited_by, expiresAt: r.expires_at, acceptedAt: r.accepted_at, createdAt: r.created_at } : undefined;
    }
    return this.memoryFallbackStore.invites.find(i => i.token === token);
  }

  markInviteAccepted(token: string) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('UPDATE invites SET accepted_at = ? WHERE token = ?').run(now, token);
    } else {
      const i = this.memoryFallbackStore.invites.find(x => x.token === token);
      if (i) i.acceptedAt = now;
    }
  }

  listInvites(orgId: string): { token: string; orgId: string; email: string; role: string; invitedBy: string | null; expiresAt: string; acceptedAt: string | null; createdAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM invites WHERE org_id = ? ORDER BY created_at DESC').all(orgId) as any[])
        .map(r => ({ token: r.token, orgId: r.org_id, email: r.email, role: r.role, invitedBy: r.invited_by, expiresAt: r.expires_at, acceptedAt: r.accepted_at, createdAt: r.created_at }));
    }
    return this.memoryFallbackStore.invites.filter(i => i.orgId === orgId);
  }

  // --- Collaborative sessions (multiplayer) ---

  createCollabSession(id: string, orgId: string, title: string, ownerId: string, runId: string | null = null) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO collab_sessions (id, org_id, title, run_id, owner_id, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`).run(id, orgId, title, runId, ownerId, now, now);
    } else {
      this.memoryFallbackStore.collabSessions.push({ id, orgId, title, runId, ownerId, status: 'ACTIVE', createdAt: now, updatedAt: now });
    }
  }

  getCollabSession(id: string): { id: string; orgId: string; title: string; runId: string | null; ownerId: string; status: string; createdAt: string; updatedAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM collab_sessions WHERE id = ?').get(id) as any;
      return r ? { id: r.id, orgId: r.org_id, title: r.title, runId: r.run_id, ownerId: r.owner_id, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.collabSessions.find(x => x.id === id);
  }

  listCollabSessions(orgId: string): { id: string; orgId: string; title: string; runId: string | null; ownerId: string; status: string; createdAt: string; updatedAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM collab_sessions WHERE org_id = ? ORDER BY updated_at DESC').all(orgId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, runId: r.run_id, ownerId: r.owner_id, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.collabSessions.filter(x => x.orgId === orgId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  updateCollabSession(id: string, patch: { title?: string; status?: string; ownerId?: string; runId?: string | null }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['updated_at = ?'];
      const vals: any[] = [now];
      if (patch.title !== undefined) { sets.push('title = ?'); vals.push(patch.title); }
      if (patch.status !== undefined) { sets.push('status = ?'); vals.push(patch.status); }
      if (patch.ownerId !== undefined) { sets.push('owner_id = ?'); vals.push(patch.ownerId); }
      if (patch.runId !== undefined) { sets.push('run_id = ?'); vals.push(patch.runId); }
      vals.push(id);
      this.db.prepare(`UPDATE collab_sessions SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const x = this.memoryFallbackStore.collabSessions.find(v => v.id === id);
      if (x) { Object.assign(x, patch, { updatedAt: now }); }
    }
  }

  addSessionMember(sessionId: string, userId: string, role: string) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO session_members (session_id, user_id, role, last_seen, joined_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(session_id, user_id) DO UPDATE SET role = excluded.role, last_seen = excluded.last_seen`)
        .run(sessionId, userId, role, now, now);
    } else {
      const m = this.memoryFallbackStore.sessionMembers.find(x => x.sessionId === sessionId && x.userId === userId);
      if (m) { m.role = role; m.lastSeen = now; } else this.memoryFallbackStore.sessionMembers.push({ sessionId, userId, role, lastSeen: now, joinedAt: now });
    }
  }

  getSessionMember(sessionId: string, userId: string): { sessionId: string; userId: string; role: string; lastSeen: string | null; joinedAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM session_members WHERE session_id = ? AND user_id = ?').get(sessionId, userId) as any;
      return r ? { sessionId: r.session_id, userId: r.user_id, role: r.role, lastSeen: r.last_seen, joinedAt: r.joined_at } : undefined;
    }
    return this.memoryFallbackStore.sessionMembers.find(m => m.sessionId === sessionId && m.userId === userId);
  }

  listSessionMembers(sessionId: string): { sessionId: string; userId: string; role: string; lastSeen: string | null; joinedAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM session_members WHERE session_id = ? ORDER BY joined_at').all(sessionId) as any[])
        .map(r => ({ sessionId: r.session_id, userId: r.user_id, role: r.role, lastSeen: r.last_seen, joinedAt: r.joined_at }));
    }
    return this.memoryFallbackStore.sessionMembers.filter(m => m.sessionId === sessionId);
  }

  heartbeatSessionMember(sessionId: string, userId: string) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('UPDATE session_members SET last_seen = ? WHERE session_id = ? AND user_id = ?').run(now, sessionId, userId);
    } else {
      const m = this.memoryFallbackStore.sessionMembers.find(x => x.sessionId === sessionId && x.userId === userId);
      if (m) m.lastSeen = now;
    }
  }

  removeSessionMember(sessionId: string, userId: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM session_members WHERE session_id = ? AND user_id = ?').run(sessionId, userId);
    } else {
      const i = this.memoryFallbackStore.sessionMembers.findIndex(m => m.sessionId === sessionId && m.userId === userId);
      if (i >= 0) this.memoryFallbackStore.sessionMembers.splice(i, 1);
    }
  }

  appendSessionEvent(sessionId: string, kind: string, actorId: string | null, body: any): number {
    const now = new Date().toISOString();
    const bodyJson = JSON.stringify(body ?? {});
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('INSERT INTO session_events (session_id, kind, actor_id, body_json, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(sessionId, kind, actorId, bodyJson, now);
      return Number(r.lastInsertRowid);
    }
    this.memoryFallbackStore.sessionEventSeq += 1;
    const id = this.memoryFallbackStore.sessionEventSeq;
    this.memoryFallbackStore.sessionEvents.push({ id, sessionId, kind, actorId, body: body ?? {}, createdAt: now });
    return id;
  }

  listSessionEvents(sessionId: string, afterId = 0): { id: number; sessionId: string; kind: string; actorId: string | null; body: any; createdAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM session_events WHERE session_id = ? AND id > ? ORDER BY id').all(sessionId, afterId) as any[])
        .map(r => ({ id: r.id, sessionId: r.session_id, kind: r.kind, actorId: r.actor_id, body: JSON.parse(r.body_json), createdAt: r.created_at }));
    }
    return this.memoryFallbackStore.sessionEvents
      .filter(e => e.sessionId === sessionId && e.id > afterId)
      .sort((a, b) => a.id - b.id)
      .map(e => ({ ...e }));
  }

  // --- Goals & milestones ---

  createGoal(id: string, orgId: string, title: string, description: string | null, horizon: string | null, ownerId: string | null) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO goals (id, org_id, title, description, horizon, status, owner_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?)`).run(id, orgId, title, description, horizon, ownerId, now, now);
    } else {
      this.memoryFallbackStore.goals.push({ id, orgId, title, description, horizon, status: 'ACTIVE', ownerId, createdAt: now, updatedAt: now });
    }
  }

  getGoal(id: string): { id: string; orgId: string; title: string; description: string | null; horizon: string | null; status: string; ownerId: string | null; createdAt: string; updatedAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as any;
      return r ? { id: r.id, orgId: r.org_id, title: r.title, description: r.description, horizon: r.horizon, status: r.status, ownerId: r.owner_id, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.goals.find(g => g.id === id);
  }

  listGoals(orgId: string): { id: string; orgId: string; title: string; description: string | null; horizon: string | null; status: string; ownerId: string | null; createdAt: string; updatedAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM goals WHERE org_id = ? ORDER BY updated_at DESC').all(orgId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, description: r.description, horizon: r.horizon, status: r.status, ownerId: r.owner_id, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.goals.filter(g => g.orgId === orgId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  updateGoal(id: string, patch: { title?: string; description?: string | null; horizon?: string | null; status?: string }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const k of ['title', 'description', 'horizon', 'status'] as const) {
        if (patch[k] !== undefined) { sets.push(`${k} = ?`); vals.push(patch[k]); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE goals SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const g = this.memoryFallbackStore.goals.find(x => x.id === id);
      if (g) { Object.assign(g, patch, { updatedAt: now }); }
    }
  }

  createMilestone(id: string, goalId: string, title: string, dueDate: string | null = null) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO milestones (id, goal_id, title, status, due_date, created_at, updated_at)
        VALUES (?, ?, ?, 'PENDING', ?, ?, ?)`).run(id, goalId, title, dueDate, now, now);
    } else {
      this.memoryFallbackStore.milestones.push({ id, goalId, title, status: 'PENDING', dueDate, createdAt: now, updatedAt: now });
    }
  }

  getMilestone(id: string): { id: string; goalId: string; title: string; status: string; dueDate: string | null; createdAt: string; updatedAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM milestones WHERE id = ?').get(id) as any;
      return r ? { id: r.id, goalId: r.goal_id, title: r.title, status: r.status, dueDate: r.due_date, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.milestones.find(m => m.id === id);
  }

  listMilestones(goalId: string): { id: string; goalId: string; title: string; status: string; dueDate: string | null; createdAt: string; updatedAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM milestones WHERE goal_id = ? ORDER BY created_at').all(goalId) as any[])
        .map(r => ({ id: r.id, goalId: r.goal_id, title: r.title, status: r.status, dueDate: r.due_date, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.milestones.filter(m => m.goalId === goalId);
  }

  updateMilestone(id: string, patch: { title?: string; status?: string; dueDate?: string | null }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const [k, col] of [['title', 'title'], ['status', 'status'], ['dueDate', 'due_date']] as const) {
        if (patch[k as 'title' | 'status' | 'dueDate'] !== undefined) { sets.push(`${col} = ?`); vals.push(patch[k as 'title' | 'status' | 'dueDate']); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE milestones SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const m = this.memoryFallbackStore.milestones.find(x => x.id === id);
      if (m) { Object.assign(m, patch, { updatedAt: now }); }
    }
  }

  deleteMilestone(id: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM milestones WHERE id = ?').run(id);
    } else {
      const i = this.memoryFallbackStore.milestones.findIndex(m => m.id === id);
      if (i >= 0) this.memoryFallbackStore.milestones.splice(i, 1);
    }
  }

  // --- Risk register ---

  createRisk(id: string, orgId: string, title: string, fields: { description?: string | null; category?: string | null; likelihood?: string; impact?: string; mitigation?: string | null; ownerId?: string | null }) {
    const now = new Date().toISOString();
    const row = { id, orgId, title, description: fields.description ?? null, category: fields.category ?? null,
      likelihood: fields.likelihood ?? 'MEDIUM', impact: fields.impact ?? 'MEDIUM', status: 'OPEN',
      mitigation: fields.mitigation ?? null, ownerId: fields.ownerId ?? null, createdAt: now, updatedAt: now };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO risks (id, org_id, title, description, category, likelihood, impact, status, mitigation, owner_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?, ?)`).run(id, orgId, title, row.description, row.category, row.likelihood, row.impact, row.mitigation, row.ownerId, now, now);
    } else {
      this.memoryFallbackStore.risks.push(row);
    }
  }

  getRisk(id: string): { id: string; orgId: string; title: string; description: string | null; category: string | null; likelihood: string; impact: string; status: string; mitigation: string | null; ownerId: string | null; createdAt: string; updatedAt: string } | undefined {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM risks WHERE id = ?').get(id) as any;
      return r ? { id: r.id, orgId: r.org_id, title: r.title, description: r.description, category: r.category, likelihood: r.likelihood, impact: r.impact, status: r.status, mitigation: r.mitigation, ownerId: r.owner_id, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.risks.find(r => r.id === id);
  }

  listRisks(orgId: string): { id: string; orgId: string; title: string; description: string | null; category: string | null; likelihood: string; impact: string; status: string; mitigation: string | null; ownerId: string | null; createdAt: string; updatedAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM risks WHERE org_id = ? ORDER BY updated_at DESC').all(orgId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, description: r.description, category: r.category, likelihood: r.likelihood, impact: r.impact, status: r.status, mitigation: r.mitigation, ownerId: r.owner_id, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.risks.filter(r => r.orgId === orgId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  updateRisk(id: string, patch: { title?: string; description?: string | null; category?: string | null; likelihood?: string; impact?: string; status?: string; mitigation?: string | null }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      const map: Record<string, string> = { title: 'title', description: 'description', category: 'category', likelihood: 'likelihood', impact: 'impact', status: 'status', mitigation: 'mitigation' };
      for (const k of Object.keys(map)) {
        const v = (patch as any)[k];
        if (v !== undefined) { sets.push(`${map[k]} = ?`); vals.push(v); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE risks SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const r = this.memoryFallbackStore.risks.find(x => x.id === id);
      if (r) { Object.assign(r, patch, { updatedAt: now }); }
    }
  }

  // --- Meetings ---

  createMeeting(id: string, orgId: string, title: string, fields: { scheduledAt?: string | null; attendees?: string | null; agenda?: string | null; createdBy?: string | null }) {
    const now = new Date().toISOString();
    const row = { id, orgId, title, scheduledAt: fields.scheduledAt ?? null, attendees: fields.attendees ?? null,
      agenda: fields.agenda ?? null, notes: null, status: 'SCHEDULED', createdBy: fields.createdBy ?? null, createdAt: now, updatedAt: now };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO meetings (id, org_id, title, scheduled_at, attendees, agenda, notes, status, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, NULL, 'SCHEDULED', ?, ?, ?)`).run(id, orgId, title, row.scheduledAt, row.attendees, row.agenda, row.createdBy, now, now);
    } else {
      this.memoryFallbackStore.meetings.push(row);
    }
  }

  getMeeting(id: string) {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM meetings WHERE id = ?').get(id) as any;
      return r ? { id: r.id, orgId: r.org_id, title: r.title, scheduledAt: r.scheduled_at, attendees: r.attendees, agenda: r.agenda, notes: r.notes, status: r.status, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.meetings.find(m => m.id === id);
  }

  listMeetings(orgId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM meetings WHERE org_id = ? ORDER BY scheduled_at IS NULL, scheduled_at DESC, updated_at DESC').all(orgId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, scheduledAt: r.scheduled_at, attendees: r.attendees, agenda: r.agenda, notes: r.notes, status: r.status, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.meetings.filter(m => m.orgId === orgId)
      .sort((a, b) => (b.scheduledAt || '').localeCompare(a.scheduledAt || '') || b.updatedAt.localeCompare(a.updatedAt));
  }

  updateMeeting(id: string, patch: { title?: string; scheduledAt?: string | null; attendees?: string | null; agenda?: string | null; notes?: string | null; status?: string }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      const map: Record<string, string> = { title: 'title', scheduledAt: 'scheduled_at', attendees: 'attendees', agenda: 'agenda', notes: 'notes', status: 'status' };
      for (const k of Object.keys(map)) {
        const v = (patch as any)[k];
        if (v !== undefined) { sets.push(`${map[k]} = ?`); vals.push(v); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE meetings SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const m = this.memoryFallbackStore.meetings.find(x => x.id === id);
      if (m) { Object.assign(m, patch, { updatedAt: now }); }
    }
  }

  // --- Documents (company knowledge, versioned) ---

  createDocument(id: string, orgId: string, title: string, kind: string, body: string, createdBy: string | null) {
    const now = new Date().toISOString();
    const row = { id, orgId, title, kind, body, version: 1, createdBy, createdAt: now, updatedAt: now };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO documents (id, org_id, title, kind, body, version, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`).run(id, orgId, title, kind, body, createdBy, now, now);
      this.db.prepare(`INSERT INTO document_versions (id, document_id, version, body, edited_by, created_at)
        VALUES (?, ?, 1, ?, ?, ?)`).run(`dv_${id}_1`, id, body, createdBy, now);
    } else {
      this.memoryFallbackStore.documents.push(row);
      this.memoryFallbackStore.documentVersions.push({ id: `dv_${id}_1`, documentId: id, version: 1, body, editedBy: createdBy, createdAt: now });
    }
  }

  getDocument(id: string) {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM documents WHERE id = ?').get(id) as any;
      return r ? { id: r.id, orgId: r.org_id, title: r.title, kind: r.kind, body: r.body, version: r.version, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.documents.find(d => d.id === id);
  }

  listDocuments(orgId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM documents WHERE org_id = ? ORDER BY updated_at DESC').all(orgId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, kind: r.kind, body: r.body, version: r.version, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.documents.filter(d => d.orgId === orgId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  updateDocument(id: string, patch: { title?: string; kind?: string; body?: string }, editedBy: string | null) {
    const now = new Date().toISOString();
    const doc = this.getDocument(id);
    if (!doc) return;
    const newVersion = doc.version + 1;
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['version = ?', 'updated_at = ?']; const vals: any[] = [newVersion, now];
      if (patch.title !== undefined) { sets.push('title = ?'); vals.push(patch.title); }
      if (patch.kind !== undefined) { sets.push('kind = ?'); vals.push(patch.kind); }
      if (patch.body !== undefined) { sets.push('body = ?'); vals.push(patch.body); }
      vals.push(id);
      this.db.prepare(`UPDATE documents SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
      this.db.prepare(`INSERT INTO document_versions (id, document_id, version, body, edited_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`).run(`dv_${id}_${newVersion}_${Date.now()}`, id, newVersion, patch.body ?? doc.body, editedBy, now);
    } else {
      const d = this.memoryFallbackStore.documents.find(x => x.id === id)!;
      Object.assign(d, patch, { version: newVersion, updatedAt: now });
      this.memoryFallbackStore.documentVersions.push({ id: `dv_${id}_${newVersion}_${Date.now()}`, documentId: id, version: newVersion, body: patch.body ?? doc.body, editedBy, createdAt: now });
    }
  }

  listDocumentVersions(documentId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM document_versions WHERE document_id = ? ORDER BY version DESC').all(documentId) as any[])
        .map(r => ({ id: r.id, documentId: r.document_id, version: r.version, body: r.body, editedBy: r.edited_by, createdAt: r.created_at }));
    }
    return this.memoryFallbackStore.documentVersions.filter(v => v.documentId === documentId)
      .sort((a, b) => b.version - a.version);
  }

  getDocumentVersion(documentId: string, version: number) {
    const v = this.listDocumentVersions(documentId).find(x => x.version === version);
    return v ? v.body : null;
  }

  deleteDocument(id: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM document_versions WHERE document_id = ?').run(id);
      this.db.prepare('DELETE FROM documents WHERE id = ?').run(id);
    } else {
      const i = this.memoryFallbackStore.documents.findIndex(d => d.id === id);
      if (i >= 0) this.memoryFallbackStore.documents.splice(i, 1);
      for (let j = this.memoryFallbackStore.documentVersions.length - 1; j >= 0; j--) {
        if (this.memoryFallbackStore.documentVersions[j].documentId === id) this.memoryFallbackStore.documentVersions.splice(j, 1);
      }
    }
  }

  // --- Research workspace ---

  createResearchItem(id: string, orgId: string, topic: string, fields: { kind?: string; query?: string | null; findings?: string | null; sourceUrl?: string | null; confidence?: string; createdBy?: string | null }) {
    const now = new Date().toISOString();
    const row = { id, orgId, topic, kind: fields.kind || 'market', query: fields.query ?? null,
      findings: fields.findings ?? null, sourceUrl: fields.sourceUrl ?? null,
      confidence: fields.confidence || 'MEDIUM', status: 'OPEN', createdBy: fields.createdBy ?? null, createdAt: now, updatedAt: now };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO research_items (id, org_id, topic, kind, query, findings, source_url, confidence, status, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?)`).run(id, orgId, topic, row.kind, row.query, row.findings, row.sourceUrl, row.confidence, row.createdBy, now, now);
    } else {
      this.memoryFallbackStore.researchItems.push(row);
    }
  }

  getResearchItem(id: string) {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM research_items WHERE id = ?').get(id) as any;
      return r ? { id: r.id, orgId: r.org_id, topic: r.topic, kind: r.kind, query: r.query, findings: r.findings, sourceUrl: r.source_url, confidence: r.confidence, status: r.status, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.researchItems.find(x => x.id === id);
  }

  listResearchItems(orgId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM research_items WHERE org_id = ? ORDER BY updated_at DESC').all(orgId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, topic: r.topic, kind: r.kind, query: r.query, findings: r.findings, sourceUrl: r.source_url, confidence: r.confidence, status: r.status, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.researchItems.filter(x => x.orgId === orgId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  updateResearchItem(id: string, patch: { topic?: string; kind?: string; query?: string | null; findings?: string | null; sourceUrl?: string | null; confidence?: string; status?: string }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      const map: Record<string, string> = { topic: 'topic', kind: 'kind', query: 'query', findings: 'findings', sourceUrl: 'source_url', confidence: 'confidence', status: 'status' };
      for (const k of Object.keys(map)) {
        const v = (patch as any)[k];
        if (v !== undefined) { sets.push(`${map[k]} = ?`); vals.push(v); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE research_items SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const r = this.memoryFallbackStore.researchItems.find(x => x.id === id);
      if (r) { Object.assign(r, patch, { updatedAt: now }); }
    }
  }

  // --- Financial plans ---

  createFinancialPlan(id: string, orgId: string, name: string, assumptionsJson: string, projectionJson: string, createdBy: string | null) {
    const now = new Date().toISOString();
    const row = { id, orgId, name, assumptionsJson, projectionJson, createdBy, createdAt: now, updatedAt: now };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO financial_plans (id, org_id, name, assumptions_json, projection_json, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(id, orgId, name, assumptionsJson, projectionJson, createdBy, now, now);
    } else {
      this.memoryFallbackStore.financialPlans.push(row);
    }
  }

  getFinancialPlan(id: string) {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM financial_plans WHERE id = ?').get(id) as any;
      return r ? { id: r.id, orgId: r.org_id, name: r.name, assumptionsJson: r.assumptions_json, projectionJson: r.projection_json, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return this.memoryFallbackStore.financialPlans.find(x => x.id === id);
  }

  listFinancialPlans(orgId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM financial_plans WHERE org_id = ? ORDER BY updated_at DESC').all(orgId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, name: r.name, assumptionsJson: r.assumptions_json, projectionJson: r.projection_json, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.financialPlans.filter(x => x.orgId === orgId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  deleteFinancialPlan(id: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM financial_plans WHERE id = ?').run(id);
    } else {
      const i = this.memoryFallbackStore.financialPlans.findIndex(x => x.id === id);
      if (i >= 0) this.memoryFallbackStore.financialPlans.splice(i, 1);
    }
  }

  // --- Billing: plans, subscriptions, usage meters ---

  // Consul is open source — Community ($0) includes every module with
  // bring-your-own-key inference. Pro is an optional subscription that adds
  // managed inference credits (operator-hosted upstream, metered per org).
  // The subscription/usage machinery also lets self-hosted operators attach
  // their own Stripe account if they choose to bill their users.
  private static readonly PLAN_SEEDS = [
    { code: 'community', name: 'Community', priceCents: 0, seatLimit: 999, features: ['all_modules', 'collab_sessions', 'goals_risks_meetings_docs', 'shared_org', 'approvals', 'portfolio_view'] },
    { code: 'pro', name: 'Pro', priceCents: 2000, seatLimit: 10, features: ['all_modules', 'collab_sessions', 'goals_risks_meetings_docs', 'shared_org', 'approvals', 'portfolio_view', 'managed_inference', 'priority_support'] },
  ];

  /** Monthly managed-inference credit (USD) bundled with each plan. */
  private static readonly PLAN_CREDITS_USD: Record<string, number> = { pro: 20 };

  listPlans() {
    if (this.isNativeSqlite && this.db) {
      const now = new Date().toISOString();
      for (const p of ConsulDatabase.PLAN_SEEDS) {
        this.db.prepare(`INSERT OR IGNORE INTO plans (code, name, price_cents, seat_limit, features_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
          .run(p.code, p.name, p.priceCents, p.seatLimit, JSON.stringify(p.features), now);
      }
      // Retire paid plans seeded by earlier versions (solo/team/studio) —
      // the catalog is community + pro only.
      const keep = ConsulDatabase.PLAN_SEEDS.map(p => p.code);
      this.db.prepare(`DELETE FROM plans WHERE code NOT IN (${keep.map(() => '?').join(',')})`).run(...keep);
      this.db.prepare(`UPDATE subscriptions SET plan_code = ? WHERE plan_code NOT IN (${keep.map(() => '?').join(',')})`)
        .run(keep[0], ...keep);
      return (this.db.prepare('SELECT * FROM plans ORDER BY price_cents').all() as any[])
        .map(r => ({ code: r.code, name: r.name, priceCents: r.price_cents, seatLimit: r.seat_limit, features: JSON.parse(r.features_json) }));
    }
    return ConsulDatabase.PLAN_SEEDS.map(p => ({ ...p, features: [...p.features] }));
  }

  getPlan(code: string) {
    return this.listPlans().find(p => p.code === code);
  }

  /** Monthly managed-inference credit (USD) bundled with a plan; 0 when none. */
  planCreditUsd(planCode: string): number {
    return ConsulDatabase.PLAN_CREDITS_USD[planCode] ?? 0;
  }

  /** Org's managed-inference credit position for the current period. */
  managedCredits(orgId: string, period?: string) {
    const p = period || this.currentPeriod();
    const sub = this.getSubscription(orgId);
    const plan = sub ? this.getPlan(sub.planCode) : null;
    const entitled = !!plan?.features.includes('managed_inference') && sub?.status === 'ACTIVE';
    const creditUsd = entitled ? this.planCreditUsd(plan!.code) : 0;
    const spentUsd = this.getUsage(orgId, p).find(u => u.metric === 'managed_cost_usd')?.value ?? 0;
    return { entitled, planCode: plan?.code ?? null, creditUsd, spentUsd, remainingUsd: Math.max(0, creditUsd - spentUsd) };
  }

  getSubscription(orgId: string) {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM subscriptions WHERE org_id = ?').get(orgId) as any;
      return r ? { id: r.id, orgId: r.org_id, planCode: r.plan_code, status: r.status, seats: r.seats, createdAt: r.created_at, updatedAt: r.updated_at } : undefined;
    }
    return (this as any)._memSubs?.get?.(orgId);
  }

  upsertSubscription(orgId: string, planCode: string, seats: number) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO subscriptions (id, org_id, plan_code, status, seats, created_at, updated_at)
        VALUES (?, ?, ?, 'ACTIVE', ?, ?, ?)
        ON CONFLICT(org_id) DO UPDATE SET plan_code = excluded.plan_code, seats = excluded.seats, status = 'ACTIVE', updated_at = excluded.updated_at`)
        .run(`sub_${orgId}`, orgId, planCode, seats, now, now);
    } else {
      if (!(this as any)._memSubs) (this as any)._memSubs = new Map();
      (this as any)._memSubs.set(orgId, { id: `sub_${orgId}`, orgId, planCode, status: 'ACTIVE', seats, createdAt: now, updatedAt: now });
    }
  }

  currentPeriod(): string {
    return new Date().toISOString().slice(0, 7);
  }

  incrementUsage(orgId: string, metric: string, amount: number, period?: string) {
    const p = period || this.currentPeriod();
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO usage_meters (org_id, period, metric, value, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(org_id, period, metric) DO UPDATE SET value = value + excluded.value, updated_at = excluded.updated_at`)
        .run(orgId, p, metric, amount, now);
    } else {
      const key = `${orgId}|${p}|${metric}`;
      if (!(this as any)._memUsage) (this as any)._memUsage = new Map();
      const cur = (this as any)._memUsage.get(key) || { orgId, period: p, metric, value: 0, updatedAt: now };
      cur.value += amount; cur.updatedAt = now;
      (this as any)._memUsage.set(key, cur);
    }
  }

  // --- Skill versions (markdown workforce versioning) ---

  recordSkillVersion(skillId: string, content: string, editedBy: string | null) {
    const now = new Date().toISOString();
    const nextVersion = (this.listSkillVersions(skillId)[0]?.version || 0) + 1;
    const id = `skv_${skillId}_${nextVersion}_${Date.now()}`;
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO skill_versions (id, skill_id, version, content, edited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
        .run(id, skillId, nextVersion, content, editedBy, now);
    } else {
      if (!(this as any)._memSkillVersions) (this as any)._memSkillVersions = [];
      (this as any)._memSkillVersions.push({ id, skillId, version: nextVersion, content, editedBy, createdAt: now });
    }
    return nextVersion;
  }

  listSkillVersions(skillId: string): { id: string; skillId: string; version: number; content: string; editedBy: string | null; createdAt: string }[] {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM skill_versions WHERE skill_id = ? ORDER BY version DESC').all(skillId) as any[])
        .map(r => ({ id: r.id, skillId: r.skill_id, version: r.version, content: r.content, editedBy: r.edited_by, createdAt: r.created_at }));
    }
    return ((this as any)._memSkillVersions || []).filter((v: any) => v.skillId === skillId)
      .sort((a: any, b: any) => b.version - a.version);
  }

  getSkillVersion(skillId: string, version: number) {
    return this.listSkillVersions(skillId).find(v => v.version === version);
  }

  // --- Agent configs (model routing + budgets + permissions) ---

  private static readonly AGENT_CONFIG_MERGE = true;

  getAgentConfig(agentKey: string, orgId = 'local') {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM agent_configs WHERE agent_key = ? AND org_id = ?').get(agentKey, orgId) as any;
      return r ? this.mapAgentConfig(r) : undefined;
    }
    return (this as any)._memAgentConfigs?.get?.(`${orgId}|${agentKey}`);
  }

  private mapAgentConfig(r: any) {
    return { agentKey: r.agent_key, orgId: r.org_id, provider: r.provider, model: r.model,
      maxCallsPerRun: r.max_calls_per_run, maxTokensPerRun: r.max_tokens_per_run,
      monthlyTokenBudget: r.monthly_token_budget,
      permissions: r.permissions_json ? JSON.parse(r.permissions_json) : null,
      updatedAt: r.updated_at };
  }

  upsertAgentConfig(agentKey: string, orgId: string, fields: { provider?: string | null; model?: string | null; maxCallsPerRun?: number | null; maxTokensPerRun?: number | null; monthlyTokenBudget?: number | null; permissions?: any }) {
    const now = new Date().toISOString();
    const existing = this.getAgentConfig(agentKey, orgId);
    const merged = {
      provider: fields.provider !== undefined ? fields.provider : existing?.provider ?? null,
      model: fields.model !== undefined ? fields.model : existing?.model ?? null,
      maxCallsPerRun: fields.maxCallsPerRun !== undefined ? fields.maxCallsPerRun : existing?.maxCallsPerRun ?? null,
      maxTokensPerRun: fields.maxTokensPerRun !== undefined ? fields.maxTokensPerRun : existing?.maxTokensPerRun ?? null,
      monthlyTokenBudget: fields.monthlyTokenBudget !== undefined ? fields.monthlyTokenBudget : existing?.monthlyTokenBudget ?? null,
      permissions: fields.permissions !== undefined ? fields.permissions : existing?.permissions ?? null,
    };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO agent_configs (agent_key, org_id, provider, model, max_calls_per_run, max_tokens_per_run, monthly_token_budget, permissions_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(agent_key) DO UPDATE SET provider = excluded.provider, model = excluded.model,
          max_calls_per_run = excluded.max_calls_per_run, max_tokens_per_run = excluded.max_tokens_per_run,
          monthly_token_budget = excluded.monthly_token_budget, permissions_json = excluded.permissions_json, updated_at = excluded.updated_at`)
        .run(agentKey, orgId, merged.provider, merged.model, merged.maxCallsPerRun, merged.maxTokensPerRun, merged.monthlyTokenBudget,
          merged.permissions ? JSON.stringify(merged.permissions) : null, now);
    } else {
      if (!(this as any)._memAgentConfigs) (this as any)._memAgentConfigs = new Map();
      (this as any)._memAgentConfigs.set(`${orgId}|${agentKey}`, { agentKey, orgId, ...merged, updatedAt: now });
    }
    return this.getAgentConfig(agentKey, orgId);
  }

  listAgentConfigs(orgId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM agent_configs WHERE org_id = ?').all(orgId) as any[]).map(r => this.mapAgentConfig(r));
    }
    const out: any[] = [];
    if ((this as any)._memAgentConfigs) {
      for (const v of (this as any)._memAgentConfigs.values()) if (v.orgId === orgId) out.push(v);
    }
    return out;
  }

  deleteAgentConfig(agentKey: string, orgId: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM agent_configs WHERE agent_key = ? AND org_id = ?').run(agentKey, orgId);
    } else {
      (this as any)._memAgentConfigs?.delete?.(`${orgId}|${agentKey}`);
    }
  }

  // --- Artifacts (versioned deliverables) ---

  createArtifact(id: string, runId: string, kind: string, title: string | null, contentJson: string) {
    const now = new Date().toISOString();
    const nextVersion = (this.listArtifacts(runId, kind)[0]?.version || 0) + 1;
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO artifacts (id, run_id, kind, version, title, content_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(id, runId, kind, nextVersion, title, contentJson, now);
    } else {
      if (!(this as any)._memArtifacts) (this as any)._memArtifacts = [];
      (this as any)._memArtifacts.push({ id, runId, kind, version: nextVersion, title, contentJson, createdAt: now });
    }
    return nextVersion;
  }

  listArtifacts(runId: string, kind?: string): { id: string; runId: string; kind: string; version: number; title: string | null; contentJson: string; createdAt: string }[] {
    const map = (r: any) => ({ id: r.id ?? r.artifact_id, runId: r.run_id ?? r.runId, kind: r.kind, version: r.version, title: r.title ?? null, contentJson: r.content_json ?? r.contentJson, createdAt: r.created_at ?? r.createdAt });
    if (this.isNativeSqlite && this.db) {
      const rows = kind
        ? this.db.prepare('SELECT * FROM artifacts WHERE run_id = ? AND kind = ? ORDER BY version DESC').all(runId, kind) as any[]
        : this.db.prepare('SELECT * FROM artifacts WHERE run_id = ? ORDER BY kind, version DESC').all(runId) as any[];
      return rows.map(map);
    }
    return ((this as any)._memArtifacts || []).filter((a: any) => a.runId === runId && (!kind || a.kind === kind))
      .sort((a: any, b: any) => b.version - a.version).map((a: any) => ({ ...a }));
  }

  getArtifact(id: string) {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM artifacts WHERE id = ?').get(id) as any;
      return r ? { id: r.id, runId: r.run_id, kind: r.kind, version: r.version, title: r.title, contentJson: r.content_json, createdAt: r.created_at } : undefined;
    }
    return ((this as any)._memArtifacts || []).find((a: any) => a.id === id);
  }

  // --- Workspace handoffs (agent→agent context transfer) ---

  createHandoff(id: string, orgId: string, fromAgent: string, toAgent: string, runId: string | null, contextJson: string) {
    const now = new Date().toISOString();
    const row = { id, orgId, runId, fromAgent, toAgent, contextJson, status: 'PENDING', createdAt: now, updatedAt: now };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO workspace_handoffs (id, org_id, run_id, from_agent, to_agent, context_json, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`).run(id, orgId, runId, fromAgent, toAgent, contextJson, now, now);
    } else {
      if (!(this as any)._memHandoffs) (this as any)._memHandoffs = [];
      (this as any)._memHandoffs.push(row);
    }
    return row;
  }

  listHandoffs(orgId: string): { id: string; orgId: string; runId: string | null; fromAgent: string; toAgent: string; contextJson: string; status: string; createdAt: string; updatedAt: string }[] {
    const map = (r: any) => ({ id: r.id ?? r.handoff_id, orgId: r.org_id ?? r.orgId, runId: r.run_id ?? r.runId ?? null, fromAgent: r.from_agent ?? r.fromAgent, toAgent: r.to_agent ?? r.toAgent, contextJson: r.context_json ?? r.contextJson, status: r.status, createdAt: r.created_at ?? r.createdAt, updatedAt: r.updated_at ?? r.updatedAt });
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT * FROM workspace_handoffs WHERE org_id = ? ORDER BY created_at DESC').all(orgId) as any[]).map(map);
    }
    return ((this as any)._memHandoffs || []).filter((h: any) => h.orgId === orgId).sort((a: any, b: any) => b.createdAt.localeCompare(a.createdAt)).map((h: any) => ({ ...h }));
  }

  updateHandoffStatus(id: string, status: 'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'REJECTED') {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('UPDATE workspace_handoffs SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
    } else {
      const h = ((this as any)._memHandoffs || []).find((x: any) => x.id === id);
      if (h) { h.status = status; h.updatedAt = now; }
    }
  }

  // --- Account export & deletion ---

  exportUserData(userId: string) {
    const user = this.getUserById(userId);
    if (!user) return null;
    const { password_hash: _ph, ...safeUser } = user as any;
    const orgs = this.listOrgsForUser(userId).map(o => ({
      orgId: o.orgId, role: o.role,
      org: (() => { const org = this.getOrg(o.orgId); return org ? { id: org.id, name: org.name, slug: org.slug, createdAt: org.createdAt } : null; })(),
    }));
    const authored = {
      documents: this.listDocumentsForUser(userId),
      goals: this.listGoalsForUser(userId),
      meetings: this.listMeetingsForUser(userId),
      research: this.listResearchForUser(userId),
    };
    const sessionMemberships = this.listSessionMembershipsForUser(userId);
    return { exportedAt: new Date().toISOString(), user: safeUser, orgs, authored, sessionMemberships };
  }

  private listDocumentsForUser(userId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT id, org_id, title, kind, version, created_at, updated_at FROM documents WHERE created_by = ?').all(userId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, kind: r.kind, version: r.version, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.documents.filter(d => d.createdBy === userId)
      .map(d => ({ id: d.id, orgId: d.orgId, title: d.title, kind: d.kind, version: d.version, createdAt: d.createdAt, updatedAt: d.updatedAt }));
  }
  private listGoalsForUser(userId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT id, org_id, title, status, horizon, created_at, updated_at FROM goals WHERE owner_id = ?').all(userId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, status: r.status, horizon: r.horizon, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.goals.filter(g => g.ownerId === userId)
      .map(g => ({ id: g.id, orgId: g.orgId, title: g.title, status: g.status, horizon: g.horizon, createdAt: g.createdAt, updatedAt: g.updatedAt }));
  }
  private listMeetingsForUser(userId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT id, org_id, title, scheduled_at, status, created_at, updated_at FROM meetings WHERE created_by = ?').all(userId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, title: r.title, scheduledAt: r.scheduled_at, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.meetings.filter(m => m.createdBy === userId)
      .map(m => ({ id: m.id, orgId: m.orgId, title: m.title, scheduledAt: m.scheduledAt, status: m.status, createdAt: m.createdAt, updatedAt: m.updatedAt }));
  }
  private listResearchForUser(userId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT id, org_id, topic, kind, status, confidence, created_at, updated_at FROM research_items WHERE created_by = ?').all(userId) as any[])
        .map(r => ({ id: r.id, orgId: r.org_id, topic: r.topic, kind: r.kind, status: r.status, confidence: r.confidence, createdAt: r.created_at, updatedAt: r.updated_at }));
    }
    return this.memoryFallbackStore.researchItems.filter(i => i.createdBy === userId)
      .map(i => ({ id: i.id, orgId: i.orgId, topic: i.topic, kind: i.kind, status: i.status, confidence: i.confidence, createdAt: i.createdAt, updatedAt: i.updatedAt }));
  }
  listSessionMembershipsForUser(userId: string) {
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT session_id, user_id, role, joined_at, last_seen FROM session_members WHERE user_id = ?').all(userId) as any[])
        .map(r => ({ sessionId: r.session_id, userId: r.user_id, role: r.role, joinedAt: r.joined_at, lastSeen: r.last_seen }));
    }
    return (this.memoryFallbackStore as any).sessionMembers?.filter((m: any) => m.userId === userId) || [];
  }

  orgsWhereUserIsLastOwner(userId: string): string[] {
    return this.listOrgsForUser(userId)
      .filter(o => o.role === 'OWNER')
      .filter(o => this.listMemberships(o.orgId).filter(m => m.role === 'OWNER').length <= 1)
      .map(o => o.orgId);
  }

  deleteUserAccount(userId: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM memberships WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM session_members WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM users WHERE user_id = ?').run(userId);
    } else {
      const store = this.memoryFallbackStore as any;
      store.sessions = store.sessions.filter((x: any) => x.user_id !== userId && x.userId !== userId);
      store.memberships = store.memberships.filter((m: any) => m.userId !== userId);
      if (store.sessionMembers) store.sessionMembers = store.sessionMembers.filter((m: any) => m.userId !== userId);
      const i = store.users.findIndex((u: any) => u.user_id === userId || u.userId === userId);
      if (i >= 0) store.users.splice(i, 1);
    }
  }

  // --- Fundraising pipeline ---

  createDeal(id: string, orgId: string, investorName: string, fields: { stage?: string; round?: string | null; checkSizeUsd?: number | null; notes?: string | null }) {
    const now = new Date().toISOString();
    const row = { id, orgId, investorName, stage: fields.stage || 'TARGET', round: fields.round ?? null,
      checkSizeUsd: fields.checkSizeUsd ?? null, notes: fields.notes ?? null, createdAt: now, updatedAt: now };
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO deal_pipeline (id, org_id, investor_name, stage, round, check_size_usd, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, orgId, investorName, row.stage, row.round, row.checkSizeUsd, row.notes, now, now);
    } else {
      if (!(this as any)._memDeals) (this as any)._memDeals = [];
      (this as any)._memDeals.push(row);
    }
    return row;
  }

  listDeals(orgId: string) {
    const map = (r: any) => ({ id: r.id ?? r.deal_id, orgId: r.org_id ?? r.orgId, investorName: r.investor_name ?? r.investorName,
      stage: r.stage, round: r.round ?? null, checkSizeUsd: r.check_size_usd ?? r.checkSizeUsd ?? null,
      notes: r.notes ?? null, createdAt: r.created_at ?? r.createdAt, updatedAt: r.updated_at ?? r.updatedAt });
    if (this.isNativeSqlite && this.db) {
      const order = `CASE stage WHEN 'CLOSED' THEN 0 WHEN 'DD' THEN 1 WHEN 'PARTNER_MEETING' THEN 2 WHEN 'OUTREACH' THEN 3 ELSE 4 END`;
      return (this.db.prepare(`SELECT * FROM deal_pipeline WHERE org_id = ? ORDER BY ${order}, updated_at DESC`).all(orgId) as any[]).map(map);
    }
    return ((this as any)._memDeals || []).filter((d: any) => d.orgId === orgId)
      .sort((a: any, b: any) => b.updatedAt.localeCompare(a.updatedAt)).map((d: any) => ({ ...d }));
  }

  updateDeal(id: string, orgId: string, patch: { investorName?: string; stage?: string; round?: string | null; checkSizeUsd?: number | null; notes?: string | null }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      const m: Record<string, string> = { investorName: 'investor_name', stage: 'stage', round: 'round', checkSizeUsd: 'check_size_usd', notes: 'notes' };
      for (const k of Object.keys(m)) { const v = (patch as any)[k]; if (v !== undefined) { sets.push(`${m[k]} = ?`); vals.push(v); } }
      vals.push(id, orgId);
      this.db.prepare(`UPDATE deal_pipeline SET ${sets.join(', ')} WHERE id = ? AND org_id = ?`).run(...vals);
    } else {
      const d = ((this as any)._memDeals || []).find((x: any) => x.id === id && x.orgId === orgId);
      if (d) Object.assign(d, patch, { updatedAt: now });
    }
  }

  deleteDeal(id: string, orgId: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM deal_pipeline WHERE id = ? AND org_id = ?').run(id, orgId);
    } else {
      const arr = (this as any)._memDeals || [];
      const i = arr.findIndex((x: any) => x.id === id && x.orgId === orgId);
      if (i >= 0) arr.splice(i, 1);
    }
  }

  // --- Stripe billing linkage ---

  setStripeBilling(orgId: string, fields: { customerId?: string | null; subscriptionId?: string | null; priceId?: string | null; status?: string | null }) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO stripe_billing (org_id, customer_id, subscription_id, price_id, status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(org_id) DO UPDATE SET
          customer_id = COALESCE(excluded.customer_id, stripe_billing.customer_id),
          subscription_id = COALESCE(excluded.subscription_id, stripe_billing.subscription_id),
          price_id = COALESCE(excluded.price_id, stripe_billing.price_id),
          status = COALESCE(excluded.status, stripe_billing.status),
          updated_at = excluded.updated_at`)
        .run(orgId, fields.customerId ?? null, fields.subscriptionId ?? null, fields.priceId ?? null, fields.status ?? null, now);
    } else {
      if (!(this as any)._memStripeBilling) (this as any)._memStripeBilling = new Map();
      const ex = (this as any)._memStripeBilling.get(orgId) || { orgId };
      Object.assign(ex, Object.fromEntries(Object.entries(fields).filter(([, v]) => v != null)), { updatedAt: now });
      (this as any)._memStripeBilling.set(orgId, ex);
    }
  }

  getStripeBilling(orgId: string) {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT * FROM stripe_billing WHERE org_id = ?').get(orgId) as any;
      return r ? { orgId: r.org_id, customerId: r.customer_id, subscriptionId: r.subscription_id, priceId: r.price_id, status: r.status, updatedAt: r.updated_at } : undefined;
    }
    return (this as any)._memStripeBilling?.get?.(orgId);
  }

  setSubscriptionStatus(orgId: string, status: string) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('UPDATE subscriptions SET status = ?, updated_at = ? WHERE org_id = ?').run(status, now, orgId);
    } else {
      const sub = (this as any)._memSubs?.get?.(orgId);
      if (sub) { sub.status = status; sub.updatedAt = now; }
    }
  }

  agentMonthlyTokensUsed(agentKey: string, orgId: string): number {
    const usage = this.getUsage(orgId).find(u => u.metric === `agent:${agentKey}:tokens`);
    return usage?.value || 0;
  }

  getUsage(orgId: string, period?: string): { metric: string; value: number }[] {
    const p = period || this.currentPeriod();
    if (this.isNativeSqlite && this.db) {
      return (this.db.prepare('SELECT metric, value FROM usage_meters WHERE org_id = ? AND period = ?').all(orgId, p) as any[])
        .map(r => ({ metric: r.metric, value: r.value }));
    }
    const out: { metric: string; value: number }[] = [];
    if ((this as any)._memUsage) {
      for (const v of (this as any)._memUsage.values()) {
        if (v.orgId === orgId && v.period === p) out.push({ metric: v.metric, value: v.value });
      }
    }
    return out;
  }

  // --- Compounding Venture Intelligence: knowledge graph ---

  createKgEntity(row: KgEntityRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO kg_entities (id, org_id, kind, name, payload_json, source, confidence, ref_type, ref_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.kind, row.name, row.payload_json, row.source, row.confidence, row.ref_type, row.ref_id, row.created_at, row.updated_at);
    } else {
      this.memoryFallbackStore.kgEntities.push(row);
    }
  }

  getKgEntity(id: string): KgEntityRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM kg_entities WHERE id = ?').get(id) as KgEntityRow | undefined;
    }
    return this.memoryFallbackStore.kgEntities.find(e => e.id === id);
  }

  listKgEntities(orgId: string, kind?: string): KgEntityRow[] {
    if (this.isNativeSqlite && this.db) {
      const sql = kind
        ? 'SELECT * FROM kg_entities WHERE org_id = ? AND kind = ? ORDER BY updated_at DESC'
        : 'SELECT * FROM kg_entities WHERE org_id = ? ORDER BY updated_at DESC';
      return (kind ? this.db.prepare(sql).all(orgId, kind) : this.db.prepare(sql).all(orgId)) as KgEntityRow[];
    }
    return this.memoryFallbackStore.kgEntities.filter(e => e.org_id === orgId && (!kind || e.kind === kind))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  updateKgEntity(id: string, patch: Partial<KgEntityRow>) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const allowed = ['kind', 'name', 'payload_json', 'source', 'confidence', 'ref_type', 'ref_id'];
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const k of allowed) {
        if ((patch as any)[k] !== undefined) { sets.push(`${k} = ?`); vals.push((patch as any)[k]); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE kg_entities SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const e = this.memoryFallbackStore.kgEntities.find(x => x.id === id);
      if (e) Object.assign(e, patch, { updated_at: now });
    }
  }

  deleteKgEntity(id: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM kg_edges WHERE org_id = (SELECT org_id FROM kg_entities WHERE id = ?) AND (from_id = ? OR to_id = ?)').run(id, id, id);
      this.db.prepare('DELETE FROM kg_entities WHERE id = ?').run(id);
    } else {
      const e = this.memoryFallbackStore.kgEntities.find(x => x.id === id);
      if (e) {
        this.memoryFallbackStore.kgEdges = this.memoryFallbackStore.kgEdges.filter(x => !(x.org_id === e.org_id && (x.from_id === id || x.to_id === id)));
        const i = this.memoryFallbackStore.kgEntities.indexOf(e);
        this.memoryFallbackStore.kgEntities.splice(i, 1);
      }
    }
  }

  createKgEdge(row: KgEdgeRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO kg_edges (id, org_id, from_id, to_id, kind, payload_json, source, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.from_id, row.to_id, row.kind, row.payload_json, row.source, row.created_at);
    } else {
      this.memoryFallbackStore.kgEdges.push(row);
    }
  }

  listKgEdges(orgId: string, entityId?: string): KgEdgeRow[] {
    if (this.isNativeSqlite && this.db) {
      if (entityId) {
        return this.db.prepare('SELECT * FROM kg_edges WHERE org_id = ? AND (from_id = ? OR to_id = ?) ORDER BY created_at').all(orgId, entityId, entityId) as KgEdgeRow[];
      }
      return this.db.prepare('SELECT * FROM kg_edges WHERE org_id = ? ORDER BY created_at').all(orgId) as KgEdgeRow[];
    }
    return this.memoryFallbackStore.kgEdges.filter(e => e.org_id === orgId && (!entityId || e.from_id === entityId || e.to_id === entityId));
  }

  deleteKgEdge(id: string) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('DELETE FROM kg_edges WHERE id = ?').run(id);
    } else {
      const i = this.memoryFallbackStore.kgEdges.findIndex(e => e.id === id);
      if (i >= 0) this.memoryFallbackStore.kgEdges.splice(i, 1);
    }
  }

  // --- Hypotheses ---

  createHypothesis(row: HypothesisRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO hypotheses (id, org_id, statement, kind, status, priority, owner_id, kg_entity_id, payload_json, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.statement, row.kind, row.status, row.priority, row.owner_id, row.kg_entity_id, row.payload_json, row.created_at, row.updated_at);
    } else {
      this.memoryFallbackStore.hypotheses.push(row);
    }
  }

  getHypothesis(id: string): HypothesisRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM hypotheses WHERE id = ?').get(id) as HypothesisRow | undefined;
    }
    return this.memoryFallbackStore.hypotheses.find(h => h.id === id);
  }

  listHypotheses(orgId: string, status?: string): HypothesisRow[] {
    if (this.isNativeSqlite && this.db) {
      const sql = status
        ? 'SELECT * FROM hypotheses WHERE org_id = ? AND status = ? ORDER BY updated_at DESC'
        : 'SELECT * FROM hypotheses WHERE org_id = ? ORDER BY updated_at DESC';
      return (status ? this.db.prepare(sql).all(orgId, status) : this.db.prepare(sql).all(orgId)) as HypothesisRow[];
    }
    return this.memoryFallbackStore.hypotheses.filter(h => h.org_id === orgId && (!status || h.status === status))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  updateHypothesis(id: string, patch: Partial<HypothesisRow>) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const allowed = ['statement', 'kind', 'status', 'priority', 'owner_id', 'kg_entity_id', 'payload_json'];
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const k of allowed) {
        if ((patch as any)[k] !== undefined) { sets.push(`${k} = ?`); vals.push((patch as any)[k]); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE hypotheses SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const h = this.memoryFallbackStore.hypotheses.find(x => x.id === id);
      if (h) Object.assign(h, patch, { updated_at: now });
    }
  }

  // --- Experiments ---

  createExperiment(row: ExperimentRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO experiments (id, org_id, hypothesis_id, title, method, success_criteria, status, cost_estimate_usd, result_json, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.hypothesis_id, row.title, row.method, row.success_criteria, row.status, row.cost_estimate_usd, row.result_json, row.created_by, row.created_at, row.updated_at);
    } else {
      this.memoryFallbackStore.experiments.push(row);
    }
  }

  getExperiment(id: string): ExperimentRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM experiments WHERE id = ?').get(id) as ExperimentRow | undefined;
    }
    return this.memoryFallbackStore.experiments.find(e => e.id === id);
  }

  listExperiments(orgId: string, hypothesisId?: string): ExperimentRow[] {
    if (this.isNativeSqlite && this.db) {
      const sql = hypothesisId
        ? 'SELECT * FROM experiments WHERE org_id = ? AND hypothesis_id = ? ORDER BY created_at DESC'
        : 'SELECT * FROM experiments WHERE org_id = ? ORDER BY created_at DESC';
      return (hypothesisId ? this.db.prepare(sql).all(orgId, hypothesisId) : this.db.prepare(sql).all(orgId)) as ExperimentRow[];
    }
    return this.memoryFallbackStore.experiments.filter(e => e.org_id === orgId && (!hypothesisId || e.hypothesis_id === hypothesisId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  updateExperiment(id: string, patch: Partial<ExperimentRow>) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const allowed = ['title', 'method', 'success_criteria', 'status', 'cost_estimate_usd', 'result_json'];
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const k of allowed) {
        if ((patch as any)[k] !== undefined) { sets.push(`${k} = ?`); vals.push((patch as any)[k]); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE experiments SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const e = this.memoryFallbackStore.experiments.find(x => x.id === id);
      if (e) Object.assign(e, patch, { updated_at: now });
    }
  }

  // --- Evidence ---

  createEvidence(row: EvidenceRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO evidence (id, org_id, experiment_id, hypothesis_id, observation, source_url, stance, confidence, payload_json, created_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.experiment_id, row.hypothesis_id, row.observation, row.source_url, row.stance, row.confidence, row.payload_json, row.created_by, row.created_at);
    } else {
      this.memoryFallbackStore.evidence.push(row);
    }
  }

  listEvidence(orgId: string, hypothesisId?: string): EvidenceRow[] {
    if (this.isNativeSqlite && this.db) {
      const sql = hypothesisId
        ? 'SELECT * FROM evidence WHERE org_id = ? AND hypothesis_id = ? ORDER BY created_at DESC'
        : 'SELECT * FROM evidence WHERE org_id = ? ORDER BY created_at DESC';
      return (hypothesisId ? this.db.prepare(sql).all(orgId, hypothesisId) : this.db.prepare(sql).all(orgId)) as EvidenceRow[];
    }
    return this.memoryFallbackStore.evidence.filter(e => e.org_id === orgId && (!hypothesisId || e.hypothesis_id === hypothesisId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  // --- Decision gates ---

  createDecisionGate(row: DecisionGateRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO decision_gates (id, org_id, hypothesis_id, gate, reasoning, evidence_tally_json, status, decided_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.hypothesis_id, row.gate, row.reasoning, row.evidence_tally_json, row.status, row.decided_by, row.created_at, row.updated_at);
    } else {
      this.memoryFallbackStore.decisionGates.push(row);
    }
  }

  listDecisionGates(orgId: string, hypothesisId?: string): DecisionGateRow[] {
    if (this.isNativeSqlite && this.db) {
      const sql = hypothesisId
        ? 'SELECT * FROM decision_gates WHERE org_id = ? AND hypothesis_id = ? ORDER BY created_at DESC'
        : 'SELECT * FROM decision_gates WHERE org_id = ? ORDER BY created_at DESC';
      return (hypothesisId ? this.db.prepare(sql).all(orgId, hypothesisId) : this.db.prepare(sql).all(orgId)) as DecisionGateRow[];
    }
    return this.memoryFallbackStore.decisionGates.filter(g => g.org_id === orgId && (!hypothesisId || g.hypothesis_id === hypothesisId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  updateDecisionGate(id: string, patch: Partial<DecisionGateRow>) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const allowed = ['gate', 'reasoning', 'evidence_tally_json', 'status', 'decided_by'];
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const k of allowed) {
        if ((patch as any)[k] !== undefined) { sets.push(`${k} = ?`); vals.push((patch as any)[k]); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE decision_gates SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const g = this.memoryFallbackStore.decisionGates.find(x => x.id === id);
      if (g) Object.assign(g, patch, { updated_at: now });
    }
  }

  // --- Executions (verified action ledger) ---

  createExecution(row: ExecutionRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO executions (id, org_id, kind, recommendation, action_payload_json, approval_id, hypothesis_id, status, result_json, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.kind, row.recommendation, row.action_payload_json, row.approval_id, row.hypothesis_id, row.status, row.result_json, row.created_by, row.created_at, row.updated_at);
    } else {
      this.memoryFallbackStore.executions.push(row);
    }
  }

  getExecution(id: string): ExecutionRow | undefined {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM executions WHERE id = ?').get(id) as ExecutionRow | undefined;
    }
    return this.memoryFallbackStore.executions.find(e => e.id === id);
  }

  listExecutions(orgId: string, status?: string): ExecutionRow[] {
    if (this.isNativeSqlite && this.db) {
      const sql = status
        ? 'SELECT * FROM executions WHERE org_id = ? AND status = ? ORDER BY created_at DESC'
        : 'SELECT * FROM executions WHERE org_id = ? ORDER BY created_at DESC';
      return (status ? this.db.prepare(sql).all(orgId, status) : this.db.prepare(sql).all(orgId)) as ExecutionRow[];
    }
    return this.memoryFallbackStore.executions.filter(e => e.org_id === orgId && (!status || e.status === status))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  updateExecution(id: string, patch: Partial<ExecutionRow>) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const allowed = ['kind', 'recommendation', 'action_payload_json', 'approval_id', 'hypothesis_id', 'status', 'result_json'];
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const k of allowed) {
        if ((patch as any)[k] !== undefined) { sets.push(`${k} = ?`); vals.push((patch as any)[k]); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE executions SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const e = this.memoryFallbackStore.executions.find(x => x.id === id);
      if (e) Object.assign(e, patch, { updated_at: now });
    }
  }

  // --- Venture playbooks ---

  createVenturePlaybook(row: VenturePlaybookRow) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO venture_playbooks (id, org_id, name, industry, description, skill_id, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.id, row.org_id, row.name, row.industry, row.description, row.skill_id, row.status, row.created_at, row.updated_at);
    } else {
      this.memoryFallbackStore.venturePlaybooks.push(row);
    }
  }

  listVenturePlaybooks(orgId: string): VenturePlaybookRow[] {
    if (this.isNativeSqlite && this.db) {
      return this.db.prepare('SELECT * FROM venture_playbooks WHERE org_id = ? ORDER BY industry, name').all(orgId) as VenturePlaybookRow[];
    }
    return this.memoryFallbackStore.venturePlaybooks.filter(p => p.org_id === orgId);
  }

  updateVenturePlaybook(id: string, patch: Partial<VenturePlaybookRow>) {
    const now = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      const allowed = ['name', 'industry', 'description', 'skill_id', 'status'];
      const sets: string[] = ['updated_at = ?']; const vals: any[] = [now];
      for (const k of allowed) {
        if ((patch as any)[k] !== undefined) { sets.push(`${k} = ?`); vals.push((patch as any)[k]); }
      }
      vals.push(id);
      this.db.prepare(`UPDATE venture_playbooks SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
    } else {
      const p = this.memoryFallbackStore.venturePlaybooks.find(x => x.id === id);
      if (p) Object.assign(p, patch, { updated_at: now });
    }
  }

  upsertIntelSnapshot(orgId: string, date: string, metricsJson: string) {
    if (!this.db) {
      const i = this.memoryFallbackStore.intelSnapshots.findIndex(r => r.org_id === orgId && r.date === date);
      const row = { org_id: orgId, date, metrics_json: metricsJson };
      if (i >= 0) this.memoryFallbackStore.intelSnapshots[i] = row;
      else this.memoryFallbackStore.intelSnapshots.push(row);
      return;
    }
    this.db.prepare(`INSERT INTO intel_snapshots (org_id, date, metrics_json) VALUES (?, ?, ?)
      ON CONFLICT(org_id, date) DO UPDATE SET metrics_json = excluded.metrics_json`)
      .run(orgId, date, metricsJson);
  }

  listIntelSnapshots(orgId: string, limit = 90): IntelSnapshotRow[] {
    if (!this.db) {
      return this.memoryFallbackStore.intelSnapshots
        .filter(r => r.org_id === orgId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
    }
    return this.db.prepare('SELECT * FROM intel_snapshots WHERE org_id = ? ORDER BY date DESC LIMIT ?')
      .all(orgId, limit) as IntelSnapshotRow[];
  }

  getBenchmarkOptIn(orgId: string): boolean {
    if (this.isNativeSqlite && this.db) {
      const r = this.db.prepare('SELECT benchmark_opt_in FROM orgs WHERE id = ?').get(orgId) as any;
      return !!(r && r.benchmark_opt_in);
    }
    return !!this.memoryFallbackStore.benchmarkOptIns[orgId];
  }

  setBenchmarkOptIn(orgId: string, optIn: boolean) {
    if (this.isNativeSqlite && this.db) {
      this.db.prepare('UPDATE orgs SET benchmark_opt_in = ? WHERE id = ?').run(optIn ? 1 : 0, orgId);
      return;
    }
    this.memoryFallbackStore.benchmarkOptIns[orgId] = optIn ? 1 : 0;
  }

  upsertBenchmarkContribution(orgId: string, period: string, metricsJson: string) {
    const ts = new Date().toISOString();
    if (this.isNativeSqlite && this.db) {
      this.db.prepare(`INSERT INTO benchmark_contributions (org_id, period, metrics_json, created_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(org_id, period) DO UPDATE SET metrics_json = excluded.metrics_json, created_at = excluded.created_at`)
        .run(orgId, period, metricsJson, ts);
      return;
    }
    const i = this.memoryFallbackStore.benchmarkContributions.findIndex(r => r.org_id === orgId && r.period === period);
    const row = { org_id: orgId, period, metrics_json: metricsJson, created_at: ts };
    if (i >= 0) this.memoryFallbackStore.benchmarkContributions[i] = row;
    else this.memoryFallbackStore.benchmarkContributions.push(row);
  }

  listBenchmarkContributions(period?: string) {
    if (this.isNativeSqlite && this.db) {
      const sql = period
        ? 'SELECT * FROM benchmark_contributions WHERE period = ? ORDER BY created_at DESC'
        : 'SELECT * FROM benchmark_contributions ORDER BY period DESC, created_at DESC';
      return (period ? this.db.prepare(sql).all(period) : this.db.prepare(sql).all()) as any[];
    }
    const rows = this.memoryFallbackStore.benchmarkContributions;
    return (period ? rows.filter(r => r.period === period) : [...rows])
      .sort((a, b) => b.period.localeCompare(a.period));
  }
}

export interface AuditEventRow {
  id: number;
  kind: string;
  payload_json: string;
  prev_hash: string;
  entry_hash: string;
  created_at: string;
}

export type ConsulRole = 'ADMIN' | 'MEMBER' | 'VIEWER';

export interface UserRow {
  user_id: string;
  org_id: string;
  email: string;
  name: string;
  password_hash: string;
  role: ConsulRole;
  created_at: string;
}

export interface SignerKeyRow {
  signer_role: string;
  signer_name: string;
  public_key: string;
  registered_by?: string | null;
  registered_at: string;
}

export interface SessionRow {
  session_id: string;
  user_id: string;
  token_hash: string;
  created_at: string;
  expires_at: string;
}

export interface WebAuthnCredentialRow {
  credential_id: string;
  signer_role: string;
  signer_name: string;
  /** COSE public key bytes, hex-encoded. */
  public_key: string;
  counter: number;
  transports: string | null;
  registered_at: string;
}

export interface WebAuthnChallengeRow {
  challenge: string;
  purpose: string;
  context_json: string;
  expires_at: string;
  created_at: string;
}

export interface MemoryRecordRow {
  memory_id: string;
  org_id: string;
  kind: string;
  content: string;
  source_ref: string | null;
  provenance_json: string;
  created_at: string;
}

export const consulDb = new ConsulDatabase();
