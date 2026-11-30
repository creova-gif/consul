# Functionality Inventory — Consul

2026-11-30 · verified against source + tests (107 passing). Legend: ✅ live · 🟡 partial · ❌ absent · 🧪 simulated (disclosed)

## Platform core
| Capability | Status | Evidence |
|---|---|---|
| Durable run engine (tasks/events/delegations, orphan resume, cancel, SSE) | ✅ | `runtime/`, 13 runtime tests |
| Hash-chained audit ledger + verify endpoint | ✅ | `sqlite.ts`, tamper-detection test |
| Vault: dual-signature, WebAuthn, quorum tiers, settlement attestation | ✅ | `agents/vault.ts`, `webauthn.ts` |
| Auth: scrypt passwords, sessions, API key, VIEWER/MEMBER/ADMIN | ✅ | `auth/`, `middleware/` |
| BYOK: AES-256-GCM per-provider keys, audited | ✅ | `byok/keystore.ts` |
| LLM providers: claude/gemini/nvidia + simulation fallback, cost telemetry | ✅/🧪 | `ai/provider.ts`; simulation disclosed via `simulated` flag |
| Tool tiers + sandbox + mode presets (ask/research/plan/execute) | ✅ | `runtime/tool-registry.ts`, `modes.ts` |
| Org-scoped memory (Brain) w/ provenance + correction | ✅ | `brain/brain.ts` (substring search; no embeddings) |
| Decision records (question→evidence→ADR→memory flywheel) | ✅ | `decisions/service.ts` |
| Venture domain store (7 domains, seeded, provenance) | ✅/🧪 | `venture/` (seed provenance tagged) |
| Public intake + WhatsApp/Stripe webhooks (now signature-verified) | ✅ | `index.ts`, `webhooks/` |

## Multi-tenancy & multiplayer (new this cycle)
| Capability | Status | Evidence |
|---|---|---|
| Orgs, memberships (OWNER>ADMIN>APPROVER>CONTRIBUTOR>OBSERVER), invites (email-bound, 7d) | ✅ | `orgs`/`memberships`/`invites` tables + 10 routes + tests |
| Collaborative sessions: durable event ledger, comments/status, presence heartbeat, handoff, SSE stream | ✅ | `collab_sessions`/`session_members`/`session_events` + 10 routes + tests |
| Session role enforcement server-side | ✅ | `requireSessionRole` on all session mutations |
| Org-scoped applications persistence | ✅ | `applications` table |
| Org UI (switcher, invite flow, session view page) | ❌ | API complete; frontend pending (B14/B16 UI) |
| Full 80-route org scoping sweep | 🟡 | new routes scoped; legacy routes still `org_id='local'` (B15) |

## Founder modules
| Module | Status |
|---|---|
| Idea validation | 🟡 (`/validation` + validate-discovery; pipeline structure thin — B25) |
| Market/competitor research | 🟡 (research agent + brain; no dedicated workspace — B24) |
| Business model / strategic planning | 🟡 (decisions + agents; no canvas entity) |
| Financial planning (explicit assumptions) | 🟡 (captable/covenants seeded; assumptions model — B26) |
| Fundraising prep | 🟡 (investors + dataroom; pipeline stages — B27) |
| Goals/milestones execution tracking | ❌ (B21) |
| Documents/company knowledge | ❌ (B24) |
| Decision register | ✅ (`/decisions` + ADR seeds; cofounder log now live) |
| Risk register | ❌ (B22) |
| Meeting prep/follow-up | ❌ (B23) |

## Agentic workforce
| Capability | Status |
|---|---|
| Markdown skills + resolver + Chief of Staff + exec agents | ✅ (preserved) |
| Skills CRUD + test-run via real spine | ✅ (now wired in UI — B7) |
| Versioned role definitions | ❌ (B29) |
| Per-agent model config + budgets | ❌ (B30; per-run budget exists) |
| Artifact versioning | ❌ (B31) |
| Workspace handoffs | 🟡 (delegations exist; formal handoff records — B32) |

## Commercial
| Capability | Status |
|---|---|
| Plans/subscriptions/entitlements/metering | ❌ (B33) |
| Stripe Billing (checkout/portal/webhooks) | ❌ (settlement rail only — B34) |
| Onboarding wizard + sample company | ❌ (B35) |
| Account export/deletion, terms/privacy | ❌ (B36) |
| Marketing site | ❌ (B37) |

## Quality
| Capability | Status |
|---|---|
| API tests | ✅ 107 node:test cases, 16 files, isolated DBs |
| Frontend tests | ❌ (B39) |
| Deploy path | 🟡 Dockerfiles+script exist & restored; unverified end-to-end (B38) |
| Observability | 🟡 `/health` + token telemetry; no metrics/log pipeline (B41) |
