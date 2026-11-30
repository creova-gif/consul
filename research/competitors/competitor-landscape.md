# Competitor Landscape — Consul

Research date: 2026-11-30. Sources: vendor sites and dated third-party comparisons cited inline.
Status: secondary research (public sources); no vendor demos or customer interviews yet.

## Category A — "AI co-founder" platforms (direct)

| Product | Model | Price (verified) | What it does | Weakness vs Consul |
|---|---|---|---|---|
| cofounder.ai | Sub | $39/mo | AI cofounder manages priorities + specialist team executes across 230+ business types; idea→exit stages | Advice+task output; no cryptographic approval spine, no governed fund movement, no multiplayer sessions evidenced |
| cofounder.co | Sub + usage | ~$40/mo per company + own AI plan | Agent orchestration by "departments", MCP extensible, human-in-loop | Orchestration generic, not founder-workflow-native; governance = prompt-level approval, not signed attestation |
| CoFounder.im | Credits/sub | credit tiers | 20+ agent swarm → investor-ready docs (validation, market research, pitch deck) in ~15 min | Document factory: one-shot deliverables, no ongoing operations, no persistent company OS |
| Fonda | Sub | not published | 14-step founder journey (Discover→Scale), persistent memory, "one next action per day" | Single-player; no agent workforce, no approvals/governance surface |
| Polsia / SoGood / Buildpad / Bizway | Sub | $39–85/mo (Buildpad), others unverified | Bundled ops coverage, varying autonomy | Per SoGood rubric none wins all dimensions; none offers signed approvals or self-hosting |
| Durable | Sub | $25–49/mo | Website-first AI business launch | SMB sites, not venture operations |

## Category B — Business planning incumbents (adjacent)

| Product | Price | Fit | Gap |
|---|---|---|---|
| LivePlan | $20–40/mo | Lender/investor-ready plans + plan-vs-actual | Documents, not operations; no agents |
| Upmetrics | $9–49/mo | Guided plans, collaboration | Same — planning artifacts, no execution |
| Bizplan (Startups.com) | $29/mo, $249/yr, $349 lifetime | Plan builder + education + Fundable | Planning + fundraising tooling, no runtime |
| Brixx | $20–75/mo | Financial forecasting | Forecasting only |
| PrometAI / Venturekit | freemium | AI-drafted plans | One-shot generation |

**Category insight:** incumbents sell the *document*; none run the *company*. Consul's competition for "plan" workflows is cheap and mature — do not compete on plan generation. Compete on governed execution.

## Category C — Multiplayer agent workspaces (architectural competitors)

| Product | Posture | Capabilities | Lesson for Consul |
|---|---|---|---|
| dewee | SaaS | Agents join team chats; delegate→review→approve inside existing tools | Approval-as-workflow-UX is now table stakes |
| SoftworkerAI | SaaS | Shared threads, run trace/evidence, audit trail, sensitive-action holds | "Evidence behind every run" is the selling language; Consul's audit ledger already matches |
| Opal | SaaS/ent | Digital workforce, governance (access/versions/approvals/audit) | Enterprise framing; versioned agent definitions expected |
| Avernet (Ant Group) | OSS Apache-2.0 | Org-scale coordination: discover/align/execute/evolve, YAML workflows | Open-source proof that org-shaped agent ops works at scale |
| L2H Command Center | Customer-hosted | Model routing by policy, append-only audit, approve-before-act | "Runs in your boundary" — same posture Consul's local-first/BYOK claims |

## Category D — Agent frameworks (build-not-buy alternatives)

- **LangGraph Platform** — durable graph workflows, managed or self-hosted.
- **CrewAI** — role/crew metaphor, sequential+hierarchical processes; AMP for managed.
- **AutoGen** — archived Nov 2026; Microsoft Agent Framework is the successor. Avoid referencing.
- **Temporal-style DIY** — strong engineering teams assemble their own stack.

**Insight:** frameworks sell to builders; Consul sells to founders. Our surface must be the *workspace*, not the framework — but our runtime semantics (durable runs, intervention, audit) should meet framework-grade expectations or technical buyers will DIY.

## Underserved workflows (opportunity map)

1. **Governed execution, not advice.** Every direct competitor outputs text/documents. Nobody else lets an agent *act* with a signed, quorum-based approval (Ed25519/WebAuthn) bound to a named principal, or holds disbursement until vault attestation. Consul's vault is the wedge.
2. **Verifiable honesty.** Seed/demo labeling and "simulated settlement" states are table stakes for trust; competitors quietly fabricate. Consul's `[DEMO DATA]` disclosure + hash-chained audit ledger is a defensible trust feature.
3. **Multiplayer sessions.** dewee/SoftworkerAI cover team approvals but not *shared agent sessions* with role-tiered observers/contributors/approvers/owners and durable resumable history. Nobody combines it with founder-domain workflows.
4. **Local-first / BYOK economics.** All direct competitors are SaaS-with-their-margin. Consul local-first + BYOK = founders' data sovereignty + cost control; also a self-host/enterprise angle (L2H proves demand).
5. **Fund-flow governance.** Grants/disbursement rails (M-PESA/Stripe adapters) behind vault quorums — no competitor touches real money movement for solo founders.

## Sources

- cofounder.ai, cofounder.co, cofounder.im, fonda.co (vendor sites, 2026-11-30)
- SoGood.ai "Best AI Co-founder Platforms: 7 Compared (2026)" — rubric + prices checked 2026-10-26
- statwharf.com / adlega.com comparisons — LivePlan/Upmetrics/Bizplan/Brixx prices checked Oct 2026
- dewee.sh, softworker.ai, deployopal.com, avernet.cc, l2h.ai (vendor sites)
- JetBrains/Arize/orchestrate.sammuthu.com framework comparisons; AutoGen archival notice 2026-11-17

Unverified: Polsia/Bizway current pricing; several vendors' enterprise tiers are quote-only.
