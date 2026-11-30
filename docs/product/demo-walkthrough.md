# Demonstration Environment & Walkthrough — Consul

2026-11-30 · how to demo the verified product journey

## Boot

```bash
npm run dev    # api :8080, web :3000
```
First run seeds: 3 ADRs, 7 venture domains (tagged `source:'seed'`), 2 vault demo actions. Login: create via bootstrap (first user = ADMIN) or `consul init`.

## Scripted walkthrough (the directive's required journey)

1. **Create a company** — sign up → you're OWNER of the `local` org. `POST /api/v1/orgs` for a second org.
2. **Deploy the workforce** — `/dashboard/workforce`: skills now load live from `/orchestrator/skills`; edit markdown → Save writes through (verified this cycle).
3. **Delegate a goal** — `/dashboard/cofounder`: submit a proposal → adversarial evaluation runs the real spine (live or disclosed-simulated).
4. **Collaborate on execution** — `POST /api/v1/sessions` → invite a co-founder (`POST /orgs/:id/invites` → they accept) → add them to the session → both watch `/sessions/:id/stream` SSE + heartbeat presence.
5. **Approve an outcome** — vault action → dual-sign (WebAuthn or HMAC) → settlement lifecycle APPROVED→EXECUTING→CONFIRMED.
6. **Receive a deliverable** — run completes → events replayable via `?after=` cursor; decision record + memory flywheel persist.

## What to show vs. disclose

- **Show:** vault quorum UI, audit verify, SSE live run feed, session comments/presence, `[DEMO DATA]`/`[SIMULATED]`/`provenance` tags.
- **Disclose verbally:** LLM provider may be simulation (sidebar shows it); venture entities are seeds; applications scored via intake are real runs.

## Known demo limitations (honest)

- Session UI at `/dashboard/sessions` (roster, live comments, handoff); orgs/invites at `/dashboard/orgs`. Invite acceptance is token-paste (no email delivery yet — B37).
- Billing absent — do not demo pricing.
- Mobile: desktop-first by design.

## Evidence capture

Use `.cursor/skills/verify-consul` (launch/doctor/cleanup + feature checklists) for screenshots; API evidence via `curl` against `:8080/api/v1/...` with `Authorization: Bearer <session-token>`.
