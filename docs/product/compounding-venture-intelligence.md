# Consul — Compounding Venture Intelligence

**Status:** Active directive · **Supersedes:** feature-checklist posture of the alpha backlog
**Thesis:** Consul's moat is *accumulated venture intelligence + verified execution capability* — not assistant personality. Every session, decision, experiment, and outcome compounds into a persistent, org-scoped knowledge graph that makes the next recommendation better than the last.

## Competitive position (research, 2026-12)

| Category | Players | What they lack vs. Consul |
|---|---|---|
| Agentic company OS | Cofounder (General Intelligence Co, $10M+), Polsia, NanoCorp, Crevio, Vybe | Department agents + approvals, but no persistent *venture* knowledge graph; context is chat/memory, not structured business truth. Polsia/NanoCorp act without check-ins — Consul's vault approvals are the differentiator. |
| Validation tooling | LeanPivot, Evidara, GLIDR, Tiny Bets, Validate | Hypothesis→experiment→evidence tracking, but static canvases: no agents run the experiments, no execution loop, no compounding across company modules. |
| Consul today | — | Has agents, budgets, approvals, founder modules — but intelligence is *siloed per module* and stateless between sessions. |

**The gap nobody occupies:** agents that *do the work* (Cofounder) + structured hypothesis/evidence rigor (LeanPivot) + a persistent typed knowledge graph that compounds (nobody). Consul can own all three because the vault, sessions, modules, and agent runtime already exist — the missing layer is the graph + evidence engine + execution ledger.

## Architecture: five new primitives

```
venture_entities (existing, domain-bucketed)
        │  promoted/linked
        ▼
kg_entities + kg_edges          ← THE GRAPH: typed nodes & edges, provenance, temporal
        │
hypotheses ──► experiments ──► evidence ──► decision_gates
        │                                            │
        └──────── founder intelligence ◄─────────────┘
                     (briefing consumes all of it)
        │
executions: recommendation → vault approval → action → measured result
        │
playbooks (versioned skills) · benchmarks (aggregate metrics)
```

### 1. Venture knowledge graph (`kg_entities`, `kg_edges`)
Node kinds: `customer`, `market`, `competitor`, `hypothesis`, `finance`, `decision`, `metric`, `product`, `person`, `document`. Edge kinds: `competes_with`, `serves`, `depends_on`, `evidences`, `contradicts`, `informs`, `owns`, `measures`. Every node/edge carries `source` (`seed|user|agent|evidence`), `confidence`, `created_at/updated_at`, and links back to the module row it summarizes (research_item id, decision id, etc.) — provenance is never optional.

### 2. Hypothesis-to-evidence engine
`hypotheses` (statement, kind: market/value/growth/engine, status: OPEN→TESTING→VALIDATED|INVALIDATED|PARKED, owner, priority) → `experiments` (method, success criteria, cost, status) → `evidence` (observation, source_url, confidence, supports|refutes target) → `decision_gates` (PIVOT|PERSEVERE|KILL recommendation with reasoning + evidence tally). The engine *computes* gate recommendations from evidence balance — it does not guess.

### 3. Specialized workflows
Versioned markdown playbooks (existing `skill_versions` infra) for: market validation, customer discovery, pricing experiments, product launch, financial planning. Each playbook = sequenced agent tasks that read/write the graph and spawn hypotheses/experiments — agents execute the workflow, humans approve consequential steps via the vault.

### 4. Verified execution system
`executions` table: every agent recommendation that implies an external action (send email, publish, charge, post) becomes an execution record → routed through vault dual-signature approval → on approval, action dispatched (or recorded as manual) → `result_json` + measured outcome links back to the originating hypothesis/evidence. Consequential actions never bypass approval; the ledger proves what was recommended, who approved, what happened.

### 5. Founder intelligence layer
`GET /briefing` upgraded: consumes open hypotheses by gate-readiness, evidence velocity, contradicted assumptions, stale decisions, execution backlog. Agent prompts for cofounder/strategist agents get a compact "venture state digest" injected — the graph is the shared memory that makes every agent smarter over time.

### 6. Evidence-based evaluation
`evaluations` per hypothesis: evidence quality score (source diversity × recency × independence), assumption coverage (% of leap-of-faith assumptions with ≥1 experiment), uncertainty index. The engine *challenges* hypotheses whose confidence is asserted without evidence — surfacing "unsupported assumption" flags in the UI and briefing.

### 7. Playbook ecosystem
`/dashboard/playbooks` — browse/install/version venture playbooks; industry packs (devtools, marketplace, dev agency, etc.) as skills. Versioned via existing `skill_versions`.

### 8. Benchmarks
`/api/v1/benchmarks`: time-saved estimate (agent runs × task-class avg), experiment completion rate, evidence-per-hypothesis, gate decision accuracy (post-hoc: did VALIDATED hypotheses survive 90 days?), founder retention proxy (weekly active orgs, sessions/org). Honest metrics only — no vanity numbers.

## What this is NOT
- Not a chat wrapper: intelligence lives in the graph + ledgers, chat is just an interface.
- Not autopilot: every consequential external action requires vault approval (existing invariant, now enforced at the execution layer).
- Not a pivot away from modules: goals/risks/meetings/docs/research/finance/pipeline *feed* the graph; the graph is the connective tissue.

## Build order
1. KG schema + service + routes + graph browser UI
2. Hypothesis engine (h/e/e/gates) + validation board UI
3. Execution ledger + vault bridge
4. Playbooks + workflow runner hooks
5. Founder intelligence (briefing v2 + agent digest)
6. Evaluation scoring + unsupported-assumption flags
7. Benchmarks endpoint + billing page surfacing
8. Seed demo venture (sample company populates a realistic graph)
