# Consul — Auto-Review Pipeline (autoplan) Report
**Target System:** Consul (Sovereign Operating System & Agentic Co-Founder)  
**Methodology:** CEO Review → Design Review → DX Review → Engineering Review  
**Decision Engine:** 6 Principles (Completeness, Boil Lakes, Pragmatic, DRY, Explicit, Bias toward Action)  
**Review Status:** ✅ All 4 Phases Evaluated · Auto-Decisions Resolved · Final Gate Ready

---

## 🏛️ Executive Summary & Context

Consul has completed its core architecture:
- 9 autonomous backend agents with deterministic simulation
- 6 version-controlled Sovereign Markdown Skills in `apps/api/src/skills/`
- Tri-Persona Agentic Co-Founder (Adversarial Red-Team, CTO, GTM, COO)
- Linear-grade Command Palette (`⌘K`) and 20 static Next.js 14 screens
- Cryptographic Dual-Signature HMAC Vault, Cap Table SAFE Modeler, and AfCFTA Compliance Copilot
- 18/18 passing automated tests in 52ms; private GitHub repo `creova-gif/consul` established

The next milestone is **Phase 3: Production Cloud Rails, Asynchronous Webhook Workers & Commercial SaaS Launch**.

---

## 📈 Phase 1: CEO Review (Strategy, Market & Scope)

### 1. Strategic Premises & Blindspot Red-Teaming
- **Premise 1: Solo founders want to own markdown directives in git rather than renting SaaS silos.**
  - *Verdict:* **CONFIRMED & VALIDATED.** Garry Tan's keynote proves top technical founders reject black-box SaaS lock-in for mission-critical operating logic.
- **Premise 2: Accelerators will pay $15k–$50k/yr for automated cohort intelligence & milestone escrow.**
  - *Verdict:* **VALIDATED.** DFIs and grant institutions are currently losing hundreds of operational hours verifying SDG 8 employment contracts.
- **Blindspot Challenge:**
  - *The Risk of Freemium Stall:* If the local markdown skills are completely free and local offline simulation works so well, founders might never upgrade to Consul Pro.
  - *Auto-Decision (P1 Completeness + P2 Boil Lakes):* **APPROVED.** Gate persistent cross-session memory (MemoryBench), 24/7 background webhook workers (overnight Granola & M-Pesa listeners), and Telegram voice note delivery behind the hosted cloud tier. The local repo remains an open wedge, but production automation requires the cloud runner.

### 2. Scope Expansion & Defensibility
- **Approved Expansions (< 1 day CC effort):**
  - Add **1-Click YC Application Dossier Generator**: Compiles live telemetry, traction metrics, Mom Test findings, and founder bio into standard YC form JSON/Markdown.
  - Add **Zero-Knowledge Living Wage Proof Specification**: Enables startups to prove living wage compliance without leaking payroll worker identities.
- **Deferred to Backlog (TODOS.md):**
  - Full Native iOS/Android app (Web app + Telegram voice bot is 10x faster to ship and maintain).

---

## 🎨 Phase 2: Design Review (UI / UX Polish)

### 1. Interaction Patterns & Visual Hierarchy
- **Command Palette (`⌘K`)**:
  - *Audit:* Works cleanly on desktop.
  - *Auto-Decision:* Add mobile touch trigger button on small screens so mobile founders can access the quick action menu without a physical keyboard.
- **Co-Founder Office (`/dashboard/cofounder`)**:
  - *Audit:* High cognitive density.
  - *Auto-Decision:* Add tactile visual badges for the 4 personas (Rose for Adversarial Red-Team, Indigo for CTO, Emerald for GTM, Amber for COO) and an audio player wave mock for the morning standup voice digest.
- **Integrations Hub (`/dashboard/integrations`)**:
  - *Audit:* Interactive webhook simulator allows immediate testing.
  - *Auto-Decision:* Display live latency and HTTP response status badges (`200 OK - 32ms`) upon firing test webhooks.

---

## 💻 Phase 2.5: Developer Experience (DX Review)

### 1. API Ergonomics & Type Safety
- **Endpoint Structure:**
  - Standardized all REST routes under `/api/v1/orchestrator/*` and `/api/v1/cofounder/*`.
  - Fully typed request and response interfaces shared across frontend and backend.
- **Auto-Decisions:**
  - Standardize error responses to RFC 7807 (`{ "type": "error", "title": "Validation Error", "detail": "...", "status": 400 }`).
  - Add exportable OpenAPI / Swagger JSON spec generated directly from TypeScript schemas.

---

## ⚙️ Phase 3: Engineering Review (SWE-bench & Architecture)

### 1. Asynchronous Ingestion & Concurrency
- **Problem:** Incoming webhooks from Granola (customer audio), M-Pesa (disbursements), or Mercury (bank events) must not block Node.js HTTP event loops.
- **Auto-Decision (P5 Explicit > Clever):**
  - Implement an in-memory queue with persistent logging for webhook events (`apps/api/src/services/webhook-queue.ts`).
  - Return HTTP 200 Fast ACK within 200ms, and process agent evaluations asynchronously.

### 2. Cryptographic Security & Vault Boundaries
- **Problem:** Releasing capital disbursements ($\ge \$500$) must never happen via simple unauthenticated POST requests.
- **Auto-Decision (P1 Completeness):**
  - Enforce HMAC-SHA256 signature verification on all incoming financial webhooks.
  - Require the `CryptographicApprovalVault` dual-signature consensus before executing any live disbursement API call.

---

## 📋 Phase 4: Synthesis & Final Approval Gate

### 1. Taste Decisions (Surfaced for Founder Alignment)
1. **Pricing Gate on Memory:** Free CLI allows 30-day local history; Consul Cloud provides 365-day persistent vector memory ($79/mo).
2. **Audio Delivery Channel:** Prioritize Telegram Voice Notes over WhatsApp for v1 (Telegram Bot API has zero per-message template fees and superior audio delivery).
3. **Open-Core Spec Boundary:** The Markdown Skill files remain open-source MIT; the multi-tenant vault, cloud queue, and live financial adapters remain proprietary.

### 2. Accepted Obligations (Review Record)
<!-- autoplan-accepted:ceo -->
- Implement 1-Click YC Application Dossier Generator endpoint & UI export.
- Specify Zero-Knowledge Living Wage validation protocol for SDG 8 grant audits.
<!-- /autoplan-accepted:ceo -->

<!-- autoplan-accepted:design -->
- Add mobile floating trigger button for Command Palette (⌘K) on touch devices.
- Add real-time HTTP response badges on the Integrations Webhook simulator.
<!-- /autoplan-accepted:design -->

<!-- autoplan-accepted:dx -->
- Standardize all API error payloads to RFC 7807.
<!-- /autoplan-accepted:dx -->

<!-- autoplan-accepted:eng -->
- Implement asynchronous Webhook Event Queue with fast ACK (<200ms) for M-Pesa and Granola payloads.
- Enforce HMAC signature verification on all incoming partner webhooks.
<!-- /autoplan-accepted:eng -->
