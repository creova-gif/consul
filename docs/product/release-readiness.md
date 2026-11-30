# Release Readiness Assessment — Consul

2026-11-30 · against the directive's 13 release gates · status: **ALPHA → private-beta candidate**

| # | Gate | Status | Evidence / gap |
|---|---|---|---|
| 1 | Core user workflows end-to-end | 🟡 | Vault/run/decision flows verified; founder journey (idea→session→deliverable) partially wired — needs session UI + onboarding |
| 2 | Critical interfaces professionally designed | ✅ | CDS kit implemented faithfully; covenants/cofounder/workforce dishonesty fixed |
| 3 | No unresolved critical security vulnerabilities | ✅ (this cycle) | Unsigned-webhook bypass + WhatsApp trigger closed; remaining: solo-mode open-by-design on public bind (documented), BYOK over HTTP local-only |
| 4 | Production deployment verified | ❌ | Dockerfiles exist; never deployed (B38) |
| 5 | Data protection & access controls tested | 🟡 | Vault/auth/audit tested; org isolation tested at DB level; full route sweep pending (B15) |
| 6 | Billing works where applicable | ❌ | Not started (B33–B34) |
| 7 | Customer support & documentation | 🟡 | Docs extensive internally; no customer-facing site/support channel |
| 8 | AI functionality evaluated | ❌ | No eval suite; simulation provider makes this tractable |
| 9 | Critical accessibility issues resolved | ❌ | No a11y audit run (B39) |
| 10 | Backup & recovery verified | 🟡 | Procedure documented; restore drill not executed |
| 11 | Known limitations documented | ✅ | `current-state-audit.md`, `functionality-inventory.md`, backlog |
| 12 | Release evidence independently reviewable | ✅ | tests green, commits per-change, docs cite file:line |

## Maturity classification

**ALPHA** (was: pre-alpha demo). Progress this cycle: security holes closed, multiplayer + multi-tenancy API foundation shipped and tested, honesty debt on 3 pages cleared, applications persisted.

**Path to private beta:** session UI page, org switcher/invite UI, onboarding wizard, deploy verification, frontend smoke tests, full authz sweep.
**Path to commercial:** billing + entitlements, marketing site, support/docs, eval suite.

## What changed since the audit (commit refs)

`0a429a1` P0 security + Phase 0-2 docs · `799ebbe` live-API wiring + application persistence · `8b83ec3` orgs/memberships/invites · `fcbede0` collaborative sessions.
