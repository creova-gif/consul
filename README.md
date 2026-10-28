# FounderOS 🚀

> **An autonomous operating system for startup accelerators** — automating application intake, 100-point rubric scoring, mentor matching, investor deal syndication, and verified SDG 8 milestone grant disbursements via frontier AI agents on Google Cloud Run.

[![SDG 8](https://img.shields.io/badge/SDG-8%20Decent%20Work-orange)](https://sdgs.un.org/goals/goal8)
[![GCP](https://img.shields.io/badge/Cloud-GCP%20Cloud%20Run-blue)](https://cloud.google.com/run)
[![NVIDIA NIM](https://img.shields.io/badge/AI-NVIDIA%20NIM%20%7C%20Gemini%20%7C%20Claude-green)](https://www.nvidia.com/en-us/ai/)
[![Tests](https://img.shields.io/badge/Tests-7%2F7%20Passing-brightgreen)](apps/api/src/__tests__)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 🎯 The Problem

Accelerators in emerging and frontier markets manage cohorts using fragile WhatsApp chats and disconnected Excel spreadsheets. 
- **Operational Churn:** Program managers spend 60% of their time chasing founders for updates and manually copy-pasting applications.
- **Biased / Slow Admissions:** Application review takes 4–6 weeks per cohort, leading to reviewer fatigue and high applicant drop-off.
- **Unverified Impact:** Development Finance Institutions (DFIs) require strict audit trails for job creation and wage fairness under **UN SDG 8 (Decent Work & Economic Growth)**, yet accelerators lack automated verification.

---

## 💡 The Solution: 5-Agent Architecture Mesh

FounderOS provides a full-lifecycle autonomous operating system powered by 5 specialized AI agents:

| # | Agent | Role | Capability |
|---|---|---|---|
| 1 | 🏆 **Application Scorer** | Automated Admissions | Scores pitches against a 100-point rubric + SDG 8 criteria in seconds |
| 2 | 🤝 **Mentor Matcher** | Strategic Guidance | Pairs founders with mentors based on operational bottlenecks + generates 1-on-1 agendas |
| 3 | 📊 **Portfolio Analyst** | Real-time Health | Tracks cohort burn rates, cash runways (<90 day alerts), and MoM growth |
| 4 | 💼 **Investor Matcher** | Capital Syndication | Generates verified 1-page Deal Capsules and matches cohorts with seed funds |
| 5 | 💸 **Grant / Milestone Escrow** | Automated Payouts | Audits proof of new decent work jobs and executes Mobile Money stipends (M-Pesa/MoMo) |

---

## 🏗️ System Architecture

```
                     ┌──────────────────────────────────────────────┐
                     │              Intake Channels                 │
                     │   WhatsApp Bot  │  Web Portal  │  PDF Pitch  │
                     └──────────────────────┬───────────────────────┘
                                            │
                                            ▼
                     ┌──────────────────────────────────────────────┐
                     │      FounderOS Orchestrator (Cloud Run)      │
                     │  - Fast ACK (<50ms WhatsApp SLA)             │
                     │  - Pluggable AI: NVIDIA NIM · Gemini · Claude│
                     │  - State: In-Memory / Firestore (ADC)        │
                     └──────────────────────┬───────────────────────┘
                                            │
         ┌───────────────────┬──────────────┼──────────────┬───────────────────┐
         ▼                   ▼              ▼              ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌───────────────┐ ┌─────────────────┐ ┌─────────────────┐
│Agent 1: Scorer  │ │Agent 2: Matcher │ │Agent 3:Analyst│ │Agent 4: Investor│ │Agent 5: Grant   │
│100-pt rubric &  │ │Mentor domain &  │ │Runway, burn & │ │Thesis matching &│ │Milestone escrow &│
│SDG 8 validation │ │agenda pairing   │ │MoM growth     │ │deal capsules    │ │Mobile Money pay │
└─────────────────┘ └─────────────────┘ └───────────────┘ └─────────────────┘ └─────────────────┘
```

---

## 🛠️ Tech Stack

- **Frontend (`apps/web`):** Next.js 14 (App Router), React 18, Tailwind CSS, Lucide icons.
- **Backend API (`apps/api`):** Node.js 22, Express, TypeScript, Zod.
- **Pluggable AI Runtime:**
  - **NVIDIA NIM:** `meta/llama-3.1-70b-instruct`
  - **Google Gemini:** `gemini-1.5-flash` / `gemini-1.5-pro`
  - **Anthropic Claude:** `claude-3-5-sonnet-20241022`
  - **Zero-Key Simulator:** Built-in deterministic simulation engine for local dev and CI/CD testing.
- **Infrastructure:** Google Cloud Run, Cloud Build, Google Cloud Firestore, Secret Manager.
- **Integrations:** Meta WhatsApp Cloud API, Mobile Money (M-Pesa B2C / MTN MoMo).

---

## ⚡ Quickstart

### 1. Prerequisites
- Node.js 20+
- npm 10+
- (Optional) GCP account with Cloud Run enabled

### 2. Local Setup

```bash
# Clone the repository
git clone https://github.com/garrytan/gstack.git founderos
cd founderos

# Install dependencies across all workspaces
npm install

# Start Orchestrator API (Port 8080)
npm run dev:api

# Start Next.js Web Dashboard (Port 3000)
npm run dev:web
```

- **Founder Application Portal:** [http://localhost:3000/apply](http://localhost:3000/apply)
- **Admissions Kanban Board:** [http://localhost:3000/dashboard/applications](http://localhost:3000/dashboard/applications)
- **Mentor Pairing Matrix:** [http://localhost:3000/dashboard/mentors](http://localhost:3000/dashboard/mentors)
- **Cohort Runway & Grant Tracker:** [http://localhost:3000/dashboard/portfolio](http://localhost:3000/dashboard/portfolio)
- **API Health Check:** [http://localhost:8080/health](http://localhost:8080/health)
- **Interactive 5-Agent Runner:** [http://localhost:8080/](http://localhost:8080/)

---

## 🧪 Automated Testing

Run the full unit and end-to-end integration test suite:

```bash
npm test
```

Expected output:
```
✔ AIProviderService defaults to simulation when no API keys are present
✔ ApplicationScorerAgent returns structured 100-point rubric evaluation
✔ MentorMatcherAgent matches founders with domain mentors
✔ PortfolioAnalystAgent computes health and SDG job metrics
✔ InvestorMatcherAgent generates deal capsule and matches investors
✔ MilestoneEscrowAgent verifies SDG 8 jobs and disburses Mobile Money stipend
✔ FounderOS End-to-End 5-Agent Accelerator Flywheel
ℹ tests 7 | pass 7 | fail 0
```

---

## ☁️ Google Cloud Run Deployment

Deploy both the Orchestrator API and Next.js Web services to Google Cloud Run in one command:

```bash
export GCP_PROJECT_ID="your-gcp-project-id"
export GCP_REGION="us-central1"
./infra/deploy-cloud-run.sh
```

---

## 🌍 UN SDG 8 Alignment: Decent Work & Economic Growth

FounderOS is engineered specifically to advance **SDG Target 8.3 & 8.5**:
1. **Fair Wage Verification:** Agent 5 audits employment contracts and payroll receipts against regional living-wage benchmarks before releasing milestone grant disbursements.
2. **Formal Job Creation:** Real-time cohort telemetry aggregates verified formal jobs created, unlocking institutional funding from USAID, World Bank, and DFIs.
3. **Decent Work Rubric Weighting:** The Application Scorer allocates 10% of total admission scoring exclusively to the venture's commitment to decent work and fair worker welfare.

---

## 📄 Documentation

- [CEO Plan Expansion](docs/CEO_PLAN_EXPANSION.md)
- [Comprehensive Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Research & SDG 8 Evidence Dossier](docs/RESEARCH_AND_SDG8_EVIDENCE.md)
- [Presentation Pitch Deck](docs/PRESENTATION_DECK.md)

---

## 📄 License

MIT © FounderOS
