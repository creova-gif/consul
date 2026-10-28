# FounderOS 🚀

> **An operating system for startup accelerators** — automating application scoring, cohort tracking, and investor matching via frontier AI agents on Google Cloud.

[![SDG 8](https://img.shields.io/badge/SDG-8%20Decent%20Work-orange)](https://sdgs.un.org/goals/goal8)
[![GCP](https://img.shields.io/badge/Cloud-GCP%20Cloud%20Run-blue)](https://cloud.google.com/run)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 🎯 Problem

Accelerators run on WhatsApp threads and Excel spreadsheets. There is no unified system to track applications, manage cohorts, match mentors, or surface portfolio insights — leading to massive operational inefficiency and missed founder potential.

**UN SDG Alignment:** [SDG 8 — Decent Work and Economic Growth](https://sdgs.un.org/goals/goal8)

---

## 💡 Solution

FounderOS replaces manual processes with an AI-driven platform built around three specialized agents:

| Agent | Role |
|---|---|
| 🏆 **Application Scorer** | Ranks founders using configurable criteria + AI (NVIDIA NIM / Gemini / Claude) |
| 🤝 **Mentor Matcher** | Pairs founders with the most relevant mentors and experts |
| 📊 **Portfolio Analyst** | Tracks cohort growth metrics and surfaces insights |

**Interaction Flow:**
```
User (WhatsApp / Web App) 
  → Orchestrator Agent 
    → Application Scorer Agent  
    → Mentor Matcher Agent       
    → Portfolio Analyst Agent   
      → Actions / APIs / DB
```

---

## 🏗️ Architecture

```
founderos/
├── apps/
│   ├── web/          # Next.js 14 — Accelerator dashboard + Founder portal
│   └── api/          # Orchestrator API — Cloud Run (Node.js/Python)
├── agents/
│   ├── scorer/       # Application Scorer Agent
│   ├── matcher/      # Mentor Matcher Agent
│   └── analyst/      # Portfolio Analyst Agent
├── infra/            # GCP infrastructure (Cloud Run, Firestore, etc.)
└── docs/             # Architecture diagrams, API docs, research summary
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14, Tailwind CSS, shadcn/ui |
| **Backend / Orchestrator** | Node.js, Cloud Run |
| **AI Agents** | NVIDIA NIM · Google Gemini · Claude 3.5 (pluggable) |
| **Database** | Firestore (real-time cohort data) |
| **Infrastructure** | GCP Cloud Run, Cloud Build, Secret Manager |
| **Integrations** | WhatsApp Business API, Mobile Money APIs |

---

## 🚀 MVP Scope

**Phase 1 — Program OS**
- [ ] Application ingestion + AI scoring
- [ ] Cohort tracking dashboard
- [ ] Mentor matching

**Phase 2 — Founder Tools**
- [ ] Founder portal (progress, milestones)
- [ ] Investor-ready metrics view
- [ ] WhatsApp bot integration

---

## ⚡ Quickstart

### Prerequisites
- Node.js 20+
- GCP project with Cloud Run enabled
- API key for your chosen AI model (NVIDIA NIM / Gemini / Claude)

### Local Development

```bash
# Clone the repo
git clone https://github.com/garrytan/gstack.git founderos
cd founderos

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your GCP project ID and AI API keys

# Run locally
npm run dev
```

---

## 📊 Success Metrics (KPIs)

| Metric | Target |
|---|---|
| Accelerator time-to-decision | ↓ 60% |
| Application processing time | ↓ 80% |
| Mentor match satisfaction | ≥ 80% |
| Cohort portfolio visibility | 100% real-time |

---

## 👥 Team

| Role | Responsibility |
|---|---|
| Product Manager | Vision, roadmap, stakeholder comms |
| Platform Engineer | Cloud architecture, agent development |
| Community Lead | Accelerator partnerships, user research |
| Data Analyst | KPI tracking, cohort analytics |

---

## 📄 License

MIT © FounderOS
