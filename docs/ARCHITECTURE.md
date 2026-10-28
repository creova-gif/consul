# FounderOS Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        User Interfaces                       │
│         WhatsApp Bot │ Web Dashboard │ Founder Portal        │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              Orchestrator API  (Cloud Run)                   │
│    - Request routing                                         │
│    - Agent coordination                                      │
│    - Auth & rate limiting                                    │
└────────┬──────────────────┬──────────────────┬──────────────┘
         │                  │                  │
         ▼                  ▼                  ▼
┌────────────────┐  ┌───────────────┐  ┌──────────────────┐
│ Application    │  │ Mentor Matcher│  │ Portfolio Analyst │
│ Scorer Agent   │  │ Agent         │  │ Agent            │
│ (Cloud Run)    │  │ (Cloud Run)   │  │ (Cloud Run)      │
└───────┬────────┘  └──────┬────────┘  └────────┬─────────┘
        │                  │                    │
        └──────────────────┴────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                     AI Model Layer                           │
│     NVIDIA NIM │ Google Gemini │ Claude 3.5 (pluggable)     │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer (GCP)                          │
│     Firestore (real-time) │ Cloud Storage │ BigQuery         │
└─────────────────────────────────────────────────────────────┘
```

## Agent Descriptions

### 1. Application Scorer Agent
- **Input:** Raw founder application (text, links, pitch deck)
- **Process:** Extracts structured data → scores against configurable rubric via AI
- **Output:** Score (0–100), strengths, weaknesses, recommendation
- **AI Model:** Pluggable (NVIDIA NIM / Gemini / Claude)

### 2. Mentor Matcher Agent
- **Input:** Founder profile + available mentor pool
- **Process:** Embedding similarity + domain expertise matching
- **Output:** Ranked list of mentor matches with rationale

### 3. Portfolio Analyst Agent
- **Input:** Cohort milestone data, KPI snapshots
- **Process:** Trend analysis, anomaly detection, growth projection
- **Output:** Dashboard metrics, alerts, investor-ready summaries

## Data Flow

1. Accelerator staff submits or receives application
2. Orchestrator triggers Scorer Agent
3. Score + structured profile stored in Firestore
4. Cohort accepted → Mentor Matcher runs automatically
5. Weekly: Portfolio Analyst generates cohort health report

## Security & Compliance
- All API keys stored in GCP Secret Manager
- Firestore security rules enforced per role (admin / founder / mentor)
- No PII stored in AI model requests (data is anonymized before scoring)
