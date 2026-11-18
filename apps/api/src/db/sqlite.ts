import fs from 'node:fs';
import path from 'node:path';

export interface DecisionRecordRow {
  id: string;
  date: string;
  title: string;
  status: string;
  context: string;
  decision: string;
  consequences: string;
  created_at: string;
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

export interface TokenTelemetryRow {
  id: string;
  timestamp: string;
  provider: string;
  model: string;
  tokens_used: number;
  cost_usd: number;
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
    byok: Record<string, { provider: string; masked: string; isActive: boolean }>;
    vault: Record<string, VaultActionRow>;
  } = {
    decisions: [],
    proposals: [],
    standups: [],
    telemetry: [],
    byok: {},
    vault: {},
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
          created_at TEXT NOT NULL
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
          is_active INTEGER NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS vault_actions (
          action_id TEXT PRIMARY KEY,
          status TEXT NOT NULL,
          payload TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);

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
        INSERT OR REPLACE INTO decision_records (id, date, title, status, context, decision, consequences, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        record.id,
        record.date,
        record.title,
        record.status,
        record.context,
        record.decision,
        record.consequences,
        record.created_at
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

  logTokenSpend(telemetry: { provider: string; model: string; tokensUsed: number; costUSD: number }) {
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

  setByokKey(provider: string, apiKey: string) {
    const masked = apiKey.length > 8 ? `${apiKey.slice(0, 4)}••••••••${apiKey.slice(-4)}` : '••••••••';
    if (this.isNativeSqlite && this.db) {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO byok_keys (provider, masked_key, is_active, updated_at)
        VALUES (?, ?, 1, ?)
      `);
      stmt.run(provider, masked, new Date().toISOString());
    } else {
      this.memoryFallbackStore.byok[provider] = {
        provider,
        masked,
        isActive: true,
      };
    }
  }

  getByokStatus(): Record<string, { configured: boolean; masked?: string }> {
    const providers = ['anthropic', 'openai', 'gemini', 'nvidia', 'ollama'];
    const status: Record<string, { configured: boolean; masked?: string }> = {};

    providers.forEach(p => {
      if (this.isNativeSqlite && this.db) {
        const stmt = this.db.prepare('SELECT * FROM byok_keys WHERE provider = ?');
        const row = stmt.get(p) as any;
        status[p] = {
          configured: !!row,
          masked: row?.masked_key,
        };
      } else {
        const item = this.memoryFallbackStore.byok[p];
        status[p] = {
          configured: !!item,
          masked: item?.masked,
        };
      }
    });

    return status;
  }
}

export const consulDb = new ConsulDatabase();
