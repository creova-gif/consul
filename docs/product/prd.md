# Product Requirements Document — Consul

v1.0 · 2026-11-30 · supersedes pitch-layer positioning with buildable requirements
Companion docs: `docs/architecture/current-state-audit.md`, `docs/commercial/differentiation-strategy.md`, `docs/product/remaining-backlog.md`

## 1. Positioning

Consul is a **multiplayer AI co-founder workspace**: founders and small teams run specialized agents (strategy, finance, research, ops) against a persistent company state, under human governance — cryptographic approvals for consequential actions, a hash-chained audit ledger, and provenance on every artifact. It is not a project manager, not a chatbot wrapper, and not a business-plan generator.

**Wedge:** the only founder tool where every consequential agent action is *attested, reversible, and inspectable* — vault approvals, execution replay, and disclosure of simulation vs. live data are first-class UI, not disclaimers.

## 2. Personas & use cases

- **Solo founder (P0):** runs agents against one company; needs validated ideas, decisions journal, financial assumptions, fundraising prep. Validates end-to-end: idea → validation → agents → deliverable.
- **Small team (P1):** 2–8 members; shared sessions, role tiers (observer/contributor/approver/owner), comments, session handoff. Validates: invite → shared run → approve → handoff.
- **Venture studio (P2):** multi-company portfolio; one org, many ventures (schema already supports `venture_entities` per org). Validates: cohort view across companies.

## 3. Functional requirements

### R1 — Founder workspace (exists → harden)
Home/command center showing company condition, agent activity, unresolved decisions, next actions (B28). Existing dashboard shell + brand system preserved.

### R2 — Persistent company intelligence (exists → extend)
Brain (org-scoped memory, provenance, correction upsert) + venture domain store. Extend: substring search now; embeddings deferred (honest disclosure). Documents module (B24) stores company knowledge artifacts.

### R3 — Founder modules
| Module | Status | Requirement |
|---|---|---|
| Idea validation | partial (`/validation` + validate-discovery endpoint) | structured idea→hypothesis→evidence pipeline (B25) |
| Market/competitor research | partial (research agent + brain) | workspace with sourced artifacts (B24) |
| Business model | thin | model canvas entity + agent assist (B26-adjacent) |
| Strategic planning | decisions exist | link decisions→goals (B21) |
| Financial planning | captable/covenants exist (seed data) | explicit-assumption models + scenarios (B26) |
| Product planning | absent | roadmap entity (B26-adjacent) |
| Fundraising | investors + dataroom exist | pipeline stages (B27) |
| Goals/milestones | **absent** | goals/milestones/updates tied to runs (B21) |
| Documents | **absent** | org-scoped docs store (B24) |
| Decision register | exists (`/decisions` + ADRs) | keep; wire page to API (B8) |
| Risk register | **absent** | risks table + page (B22) |
| Meeting prep/follow-up | **absent** | meetings + agent briefs (B23) |
| Team collaboration | **absent** | orgs/invites/roles (B13–B15) |
| AI agent management | partial (skills editable, no versions) | versioned roles, per-agent budgets (B29–B30) |

### R4 — Multiplayer sessions (headline, absent)
- `sessions` bound to org, optional run; durable `session_events` ledger.
- Authenticated shared URL (`/session/:id`) — never public.
- Roles: OBSERVER (read) / CONTRIBUTOR (comment+task) / APPROVER (sign) / OWNER (handoff, members) — server-enforced (B19).
- Live updates via SSE-over-sqlite (extends run-stream pattern; no websockets — consistent with existing design).
- Presence via heartbeat roster; comments anchored to session/task; intervention via existing run cancel/delegate; handoff transfers ownership; interrupted runs already resume (B16–B20).

### R5 — Agentic workforce (exists → deepen)
- Preserve: Workforce-of-Markdown skills, resolver, Chief-of-Staff, executive agents.
- Add: versioned role definitions (edit = new version, B29), per-agent model config + budgets (B30), artifact versioning (B31), formal handoffs (B32).
- Boundary: agents never licensed-professional; legal/financial outputs require human review; agents never move funds without vault quorum (already enforced).

### R6 — Commercial surface (absent)
- Orgs/memberships/invites (B13–B14); plans/entitlements/usage meters (B33); Stripe Billing checkout+portal+webhooks (B34); onboarding wizard + sample company (B35); account settings incl. export/deletion (B36); marketing site (B37).

## 4. Non-functional requirements

- **Security:** no unsigned-webhook acceptance (fixed); org-level isolation enforced in tests (B15/B40); BYOK encryption preserved; rate limits survive (multi-instance limitation documented).
- **Honesty contract:** provenance tag on every artifact (live|seed|simulated|demo — B12); `simulated` runs flagged; no undisclosed fake controls (B4 pattern applies repo-wide).
- **Performance:** SSE poll cadence ≤400ms; run stream 5-min cap with resume; page loads <2s local.
- **Reliability:** orphan-run resume on boot (exists); interrupted-session recovery (B20); sqlite backup runbook (B42).
- **Accessibility:** WCAG AA pass on key flows (B39).

## 5. Out of scope (v1)

Public session sharing (authenticated only — directive constraint), real-time co-editing CRDT, mobile native, embeddings/vector search, multi-instance HA.

## 6. Success criteria (release gates mapped)

1. Founder journey end-to-end: signup → create company → deploy agents → goal → shared session → approve → deliverable. (demo script)
2. Zero undisclosed fake controls; provenance on 100% of rendered artifacts.
3. Two-org isolation proven by test.
4. Billing: checkout → webhook → entitlement → metered usage enforced.
5. 94/94 + new org/session/billing test lanes green; browser smoke on 5 flows.
