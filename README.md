# Consul 🏛️

> **License:** MIT — fully open source. Bring your own LLM keys; Consul never requires a paid plan to run.

> **The Sovereign Operating System, Workforce Made of Markdown, and Agentic Co-Founder for Companies of One and Venture Cohorts.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-148%20Passing-brightgreen.svg)](apps/api/src/__tests__)
[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black)](apps/web)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue)](https://www.typescriptlang.org/)
[![Storage: SQLite](https://img.shields.io/badge/Storage-SQLite%20%2F%20Postgres-blue)](apps/api/src/db/sqlite.ts)
[![SDG 8](https://img.shields.io/badge/UN%20SDG-8%20Decent%20Work-orange)](https://sdgs.un.org/goals/goal8)
[![Security: Dual--Sig HMAC](https://img.shields.io/badge/Security-Dual--Signature%20HMAC-emerald)](apps/api/src/agents/vault.ts)

---

## 💡 The Core Thesis: "Own Your Intelligence"

Following Y Combinator President & CEO Garry Tan's keynote **"Own Your Intelligence"**, frontier AI models have inverted the economics of startups: **a solo founder can now operate with the institutional leverage of a 15-person company before raising outside capital.**

Most AI agent tools force founders into closed, subscription-locked SaaS silos that extract high rents and leak proprietary company IP. **Consul is sovereign:**
1. **Workforce Made of Markdown**: Your operational executives (Chief Customer Officer, CFO, General Counsel, Head of Growth, Head of Capital Markets) live as inspectable, version-controlled `.md` directive files in your own git repository. *"If a smart intern could follow it, an agent can run it."*
2. **Autonomous Resolver (Chief of Staff)**: Decomposes unstructured founder goals into multi-skill execution DAGs across your markdown workforce.
3. **Agentic Co-Founder (Adversarial Red-Team)**: Replaces sycophantic chatbots with an equal equity partner that red-teams proposals, kills vanity tasks, audits tech debt, and runs daily asynchronous standups.
4. **Institutional Venture Rails**: Built-in 25% FX currency shock engines, Delaware C-Corp flips, Pan-African AfCFTA regulatory sandboxes, post-money SAFE cap table modelers, and cryptographic dual-signature milestone escrow.

---

## 🏛️ System Architecture

```
                                  FOUNDER CONSOLE
        ┌──────────────────────────────────────────────────────────────────┐
        │  ⌘K Command Palette  │  20 Next.js Screens  │  Telegram Bot     │
        └────────────────────────────────┬─────────────────────────────────┘
                                         │
                                         ▼
                             AUTONOMOUS RESOLVER & COO
        ┌──────────────────────────────────────────────────────────────────┐
        │  Decomposes Founder Goals into Parallel Execution DAGs          │
        │  Quantifies Sovereign Leverage: Headcount Saved & Burn Cut      │
        └────────────────────────────────┬─────────────────────────────────┘
                                         │
                     ┌───────────────────┴───────────────────┐
                     ▼                                       ▼
       SOVEREIGN MARKDOWN WORKFORCE               AGENTIC CO-FOUNDER (RED-TEAM)
  ┌─────────────────────────────────────┐   ┌─────────────────────────────────────┐
  │ 📂 apps/api/src/skills/             │   │ • Adversarial Challenger (Red-Team) │
  │ • customer-discovery.md (The Mom Test)│ │ • Technical CTO (SWE-bench Rigor)   │
  │ • cfo-treasury.md (Bessemer Score)  │   │ • Commercial GTM Lead (CAC / Outbound)│
  │ • regulatory-counsel.md (AfCFTA/Del)│   │ • Product COO (RICE Prioritization) │
  │ • growth-marketer.md (Wedge / Virality)││ • Daily Asynchronous Morning Standup│
  │ • venture-fundraiser.md (SAFE Decks)│   │ • Immutable Decision Records (ADRs) │
  │ • decent-work-auditor.md (SDG 8)    │   └──────────────────┬──────────────────┘
  └──────────────────┬──────────────────┘                      │
                     │                                         │
                     └───────────────────┬─────────────────────┘
                                         │
                                         ▼
                     VENTURE COVENANTS & CRYPTOGRAPHIC VAULT
        ┌──────────────────────────────────────────────────────────────────┐
        │ • Dual-Signature HMAC Consensus Gate (Founder + Lead Partner)   │
        │ • FX Currency Shock Devaluation Stress-Test (Simulate -30%)      │
        │ • Post-Money SAFE Cap Table Modeler (MFN / Pro-Rata Dilution)   │
        └────────────────────────────────┬─────────────────────────────────┘
                                         │
                                         ▼
                              CONNECTED REAL-WORLD RAILS
        ┌──────────────────────────────────────────────────────────────────┐
        │  Mercury Bank  │  Safaricom M-Pesa  │  Linear  │  Circle USDC   │
        └──────────────────────────────────────────────────────────────────┘
```

---

## ⚡ Core Capabilities

### 1. Agentic Co-Founder & Adversarial Red-Team
- **Tri-Persona Switching**: Switch seamlessly between **Adversarial Challenger**, **Technical CTO**, **Commercial GTM Lead**, and **Product COO**.
- **Adversarial Proposal Critique**: Evaluates feature proposals with Reflexion self-critique loops, surfaces hidden red flags, and prescribes mandatory **48-Hour Falsification Tests** before writing code.
- **Asynchronous Morning Standup**: Detects North Star metric drift and cuts administrative vanity tasks.
- **Persistent Epistemic ADRs**: Architecture and Action Decision Records stored as immutable Markdown in git.

### 2. A Workforce Made of Markdown
Inspect, version, and extend your company's executive directives directly in `apps/api/src/skills/`:
- [`customer-discovery.md`](apps/api/src/skills/customer-discovery.md): Rob Fitzpatrick's *The Mom Test*, false-compliment detection, and unaddressed customer workarounds.
- [`cfo-treasury.md`](apps/api/src/skills/cfo-treasury.md): Bessemer Efficiency Score, Magic Number, and dual-currency runway cliffs.
- [`regulatory-counsel.md`](apps/api/src/skills/regulatory-counsel.md): Delaware C-Corp parent flips, cross-border AfCFTA trade protocols, and central bank sandbox filings.
- [`growth-marketer.md`](apps/api/src/skills/growth-marketer.md): Low-friction beachhead wedge offers, organic $K$-factor virality, and non-spam outbound sequences.
- [`venture-fundraiser.md`](apps/api/src/skills/venture-fundraiser.md): Institutional 10-slide deck storyline, Post-Money SAFE dilution, and MFN covenants.
- [`decent-work-auditor.md`](apps/api/src/skills/decent-work-auditor.md): UN SDG 8 fair wage audits and automated telecom B2C payout verification.

### 3. 10X Developer UX & Real-World Rails
- **Universal Command Palette (`⌘K`)**: Mounts globally across all 20 screens with fuzzy search and instant action triggers.
- **Connected Ecosystem Hub**: Pre-wired integration patterns for **Mercury / Brex Treasury**, **Safaricom M-Pesa Daraja B2C**, **Circle USDC**, **Granola Audio Webhooks**, **Linear GraphQL**, and **Telegram Bots**.
- **Sub-100ms Rendering**: Next.js 14 static optimization prerenders all 20 screens with a shared JavaScript bundle of only **87.2 kB**.

---

## 🔬 Benchmark Compliance

Consul is architected to address real-world agent failure modes identified in frontier research:

| Benchmark | Target Quality | Consul Architectural Defense |
| :--- | :--- | :--- |
| **AgentArch** | Multi-Agent State Consistency | Epistemic ADRs and sovereign Markdown storage prevent the *Autonomy Horizon Drop*. |
| **Reflexion** | Dual-Loop Self-Critique | Adversarial Red-Teaming loop actively challenges founder confirmation bias. |
| **SWE-bench Verified** | Zero Code Debt & High Rigor | Mandatory 48-hour falsification gating prevents writing code before validating demand. |
| **MemoryBench** | Long-Horizon State Retention | Real-time injection of cash runway, MRR, and North Star metric telemetry across all agent turns. |

---

## 🚀 Quickstart

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### 1. Clone & Install
```bash
git clone https://github.com/creova-gif/consul.git
cd consul
npm install
```

### 2. Autonomous Developer CLI (`consul`)
Consul provides a zero-dependency CLI bin to scaffold and manage your company directly from your terminal:
```bash
# 1. Initialize sovereign .consul/ skills and ADR store in any repository
npx consul init

# 2. Run daily asynchronous standup against your last 24h git commits
npx consul standup

# 3. Record an Architecture Decision Record (ADR) and commit to git
npx consul adr "Adopt Event-Driven Architecture for Webhooks"

# 4. Inspect repository sovereignty, local SQLite telemetry & 83(b) election clock
npx consul status

# 5. Expose local webhook listener for WhatsApp / Granola / Daraja testing
npx consul tunnel
```

### 3. Run Deterministic End-to-End Demo (Zero API Keys Needed)
Consul ships with a 100% deterministic local simulation engine that passes all tests and runs the full 10-step demo offline:
```bash
npm run demo
# or: npx consul demo
```

### 4. Run Automated Test Suite
```bash
npm test
```
*Outputs 148 passing tests across agent scoring, covenant audits, cap table math, cryptographic vault consensus, and co-founder evaluations in ~50ms.*

### 4. Start Development Servers
```bash
npm run dev
```
- Web Portal: `http://localhost:3000`
- API Backend: `http://localhost:8080`
- Press `⌘K` inside the web portal to open the Command Palette.

---

## 🔐 Security & Safety

- **No Hardcoded Credentials**: Consul ships with zero secrets. Model provider keys come from environment variables or per-org BYOK entries stored encrypted at rest in the local database (`encryptSecret`). Self-hosters inject production secrets through their own secret manager of choice.
- **Cryptographic Approval Vault**: High-stakes financial disbursements ($\ge \$500$) require dual-signature HMAC-SHA256 authorization from distinct role keypairs (`MANAGING_DIRECTOR` + `INVESTMENT_DIRECTOR`).
- **Sovereignty**: All organizational memory and executive directives remain in your private repository—never sent to third-party model training corpora.

---

## 📜 License

MIT License. Designed and built for ambitious founders everywhere.
