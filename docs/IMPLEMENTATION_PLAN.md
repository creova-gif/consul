# FounderOS — Comprehensive Implementation Plan

## Phase 1: Current Baseline (Verified & Tested)
- [x] Multi-agent orchestration engine in `apps/api/src/orchestrator/orchestrator.ts`
- [x] Pluggable AI provider abstraction supporting NVIDIA NIM, Google Gemini, Anthropic Claude, and local Simulation
- [x] Application Scorer Agent with 100-point rubric and SDG 8 criteria (`apps/api/src/agents/scorer.ts`)
- [x] Mentor Matcher Agent with domain and operational bottleneck alignment (`apps/api/src/agents/matcher.ts`)
- [x] Portfolio Analyst Agent with MoM growth, burn rate, and runway monitoring (`apps/api/src/agents/analyst.ts`)
- [x] Containerization via multi-stage `Dockerfile` and automated `infra/deploy-cloud-run.sh`
- [x] 100% passing automated test suite (`apps/api/src/__tests__/agents.test.ts`)

---

## Phase 2A (Sprint 2): Web Dashboard & Multi-Modal Ingestion Gateway

### Module A: WhatsApp & Multi-Modal Ingestion Gateway
1. **Endpoint:** `POST /api/v1/webhooks/whatsapp`
   - **Verification:** Responds to Meta webhook verification challenge (`GET`) with `hub.challenge`.
   - **Async Fast ACK (WhatsApp 3s SLA):** On inbound message (`POST`), immediately returns `res.status(200).send('EVENT_RECEIVED')` to satisfy the strict 3-second delivery timeout.
   - **Background Worker:** Dispatches payload processing asynchronously to prevent duplicate deliveries.
2. **Media Fetch & Multi-Modal Parsing:**
   - WhatsApp payloads contain `media_id`. Worker calls Graph API (`graph.facebook.com/v21.0/{media_id}`) to get the media URL, downloads the pitch deck stream, and stores it in Cloud Storage (or local sandbox storage).
   - Multi-modal parser utilizes Gemini or NVIDIA NIM to parse text, slide decks, or audio pitches into standard `StartupApplication` JSON.
3. **Conversational Feedback Loop:**
   - Asynchronously sends a template confirmation message via WhatsApp API with application ID and next evaluation steps.

### Module D: Next.js Frontend Web Application (`apps/web`)
1. **Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Lucide icons.
2. **Ports & Monorepo Configuration:**
   - Orchestrator API runs on `http://localhost:8080`.
   - Next.js Web runs on `http://localhost:3000` with `NEXT_PUBLIC_API_URL=http://localhost:8080`.
   - Root scripts: `npm run dev:api`, `npm run dev:web`, `npm run dev:all`.
3. **Pages & Views:**
   - **Founder Application Portal (`apps/web/app/apply/page.tsx`):** Clean, accessible form for founders to submit pitch details, team bios, traction metrics, and upload pitch decks.
   - **Admissions Board (`apps/web/app/dashboard/applications/page.tsx`):** Kanban & tabular view of applicants with AI score badges (Strong Accept, Interview, Waitlist, Reject) and interactive 100-pt rubric breakdown.
   - **Mentor Pairing Matrix (`apps/web/app/dashboard/mentors/page.tsx`):** Domain matching view with 1-click pairings and generated kickoff agendas.
   - **Cohort Runway & Health (`apps/web/app/dashboard/portfolio/page.tsx`):** Real-time monitoring of burn rates, cash runways, and SDG 8 job creation counters.

---

## Phase 2B (Sprint 3): Investor Matcher & Grant Escrow Engine

### Module B: Investor Matcher & Deal Capsule Agent
1. **Agent:** `apps/api/src/agents/investor.ts`
   - **Schema:** Ingests startup profile + verified portfolio traction.
   - **Investor Pool:** Seed funds, angel syndicates, and development finance institutions with sector focus, check sizes ($50k–$500k), and SDG 8 thesis.
   - **Output:** Top 3 investor matches with custom thesis alignment rationale and warm intro draft.
2. **Deal Capsule Generator:**
   - Produces a clean, sharable Markdown/HTML 1-pager summarizing verified MRR, runway, team credentials, and verified jobs created.

### Module C: Agent 5 — Grant/Milestone Escrow Agent (`apps/api/src/agents/escrow.ts`)
1. **Agent Logic:**
   - Analyzes founder milestone proof (e.g. "50 active users onboarded", "commercial legal registration complete", "5 decent work jobs created").
   - Evaluates milestone completion percentage against grant disbursement criteria.
   - Returns verification status: `APPROVED` | `NEEDS_ADDITIONAL_PROOF` | `REJECTED`.
2. **Mobile Money Disbursement Interface (`IMobileMoneyAdapter`):**
   ```ts
   export interface MobileMoneyDisbursementRequest {
     recipientPhone: string;
     amount: number;
     currency: 'KES' | 'NGN' | 'GHS' | 'USD';
     milestoneId: string;
     idempotencyKey: string;
   }

   export interface IMobileMoneyAdapter {
     disburseStipend(req: MobileMoneyDisbursementRequest): Promise<{ transactionId: string; status: 'SUCCESS' | 'PENDING' | 'FAILED' }>;
   }
   ```
   - Defaults to `SimulationMobileMoneyAdapter` for seamless local/CI testing.
   - Pluggable provider for M-Pesa B2C / Flutterwave APIs.
3. **SDG 8 Job Audit Trail:**
   - Every disbursement records verified jobs created, employee fair wage compliance, and timestamp for institutional grant reporting.

---

## State Persistence & Cloud Architecture

### State Persistence Interface (`IStateStore`)
- Default: `InMemoryStateStore` with zero external dependencies for local development and rapid testing.
- Cloud Run Production: `FirestoreStateStore` utilizing Google Cloud Firestore via Application Default Credentials (ADC) when `GOOGLE_CLOUD_PROJECT` or `FIRESTORE_EMULATOR_HOST` is configured.
- `/health` probe checks `IStateStore.isHealthy()` and reports storage engine mode without hard failures when running unlinked.

### Cloud Run Deployment Architecture
- **Service 1:** `founderos-orchestrator` (`apps/api/Dockerfile`) handling API, webhooks, and agent workflows.
- **Service 2:** `founderos-web` (`apps/web/Dockerfile`) serving the Next.js frontend, or static export served via Cloud Storage / CDN.

---

## Error Handling & Zero Silent Failure Policy
1. **AI Rate Limiting / Quota Exhaustion:** Automatic fallback to secondary provider or simulation engine with clear warning headers.
2. **WhatsApp Webhook SLA:** Immediate 200 OK ACK; asynchronous failure alerts delivered back to user via WhatsApp or admin log.
3. **Malformed Application Input:** Scorer agent provides graceful schema normalization and flags missing fields rather than crashing.
4. **Invalid Webhook Signatures:** WhatsApp webhook validates HMAC SHA256 signatures with 401 Unauthorized rejection on mismatch.

---

## Verification & Test Plan
1. Unit tests for `agents/scorer.test.ts`, `agents/matcher.test.ts`, `agents/analyst.test.ts`.
2. Unit tests for `agents/investor.test.ts` (investor thesis matching) and `agents/escrow.test.ts` (milestone verification and simulated payout).
3. End-to-end pipeline test verifying:
   `Inbound Application -> Scorer Agent -> Cohort Selection -> Mentor Matcher -> Portfolio Analyst -> Investor Capsule -> Milestone Escrow`
4. Automated build tests for both `apps/api` (`tsc`) and `apps/web` (`next build`).

---

## Temporal Interrogation Analysis (0I)
- **Hour 1 (Foundations):** Monorepo structure, Next.js 14 setup in `apps/web`, shared Zod contracts between client and API.
- **Hours 2-3 (Core Logic):** Agent 4 (Investor Matcher) and Agent 5 (Grant Escrow with `IMobileMoneyAdapter`) implementations in `apps/api/src/agents/`.
- **Hours 4-5 (Integration):** WhatsApp fast-ACK webhook (`POST /api/v1/webhooks/whatsapp`) with asynchronous multi-modal pitch extraction; Firestore adapter with local fallback.
- **Hour 6+ (Polish & Hardening):** Idempotency keys on Mobile Money stipends, graceful fallback on rate limits, full end-to-end test validation.

---

## GSTACK REVIEW REPORT

| Category | Finding / Status | Detail |
|---|:---:|---|
| **Review Mode** | SCOPE EXPANSION | Transformed basic MVP into 10x autonomous accelerator platform |
| **Problem Grounding** | PASS | Addresses WhatsApp/Excel accelerator operational chaos tied directly to UN SDG 8 |
| **Agentic Architecture** | PASS | 5-agent mesh: Scorer, Mentor Matcher, Portfolio Analyst, Investor Matcher, Grant Escrow |
| **GCP Cloud Run Ready** | PASS | Multi-stage Docker containerization + automated Cloud Build deployment script |
| **Pluggable AI Runtime** | PASS | Supports NVIDIA NIM, Google Gemini, Anthropic Claude, and zero-key Simulator |
| **Spec Review Audit** | PASS | 7.8/10 conditional pass resolved with 100% fixes incorporated |
| **Decisions Settled** | PASS | D1 (A), D2 (A), D3 (A), D4 (A), D5 (A), D6 (A) |

### VERDICT: PASS

NO UNRESOLVED DECISIONS
