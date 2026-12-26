# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Solo founders and venture cohorts running companies of one — technical and
non-technical — who need institutional leverage (finance, legal, growth,
capital) without hiring a team. Secondary: venture studios / cohort operators
managing multiple founder companies.

## Product Purpose

Consul is an agentic co-founder and business execution platform: a sovereign
operating system where the founder's workforce is inspectable markdown
directive files, an autonomous resolver decomposes goals into execution DAGs,
and a red-team co-founder challenges assumptions with evidence. Success means
the product compounds in usefulness as the venture's knowledge graph,
hypotheses, experiments, and approved executions accumulate.

## Positioning

Accumulated venture intelligence + verified execution, not chat personality.
The moat is the venture knowledge graph (hypotheses → experiments → evidence →
decision gates → vault-approved executions → compounding metrics), which a
generic AI assistant cannot replicate because it holds no persistent,
org-scoped business state.

## Operating Context

- Web dashboard (Next.js) + Express API; founder console with command palette.
- Agents execute via resolver runtime with per-agent budgets, permissions, and
  human-in-the-loop vault approval for consequential external actions.
- Integrations: Stripe billing + revenue sync, Resend email, pluggable LLM
  providers (Anthropic/OpenAI/Gemini/NVIDIA) with per-org BYOK.
- Deploy: Vercel (web) + GCP VM running the API container; SQLite persistence.

## Capabilities and Constraints

- Modules: cofounder, workforce, goals, risks, meetings, documents, research,
  finance, deal pipeline, vault (HITL approvals), intel (venture KG,
  hypothesis engine, playbooks, benchmarks), billing, orgs/invites.
- Executions of kinds charge/email/publish/post/api_call require vault
  approval before results are accepted (409 enforced).
- Benchmarks are opt-in and k-anonymous (k=5); contribution payloads are
  aggregate-only by construction.
- Constraint: no customer data reuse without explicit authorization; data
  stays exportable (lawful data rights directive).
- Undecided: live LLM provider key for production agent reasoning; verified
  sending domain for invite email; per-org Stripe connector credentials (BYOK).

## Brand Commitments

- Name: Consul; mark uses a classical column/temple motif.
- Voice: sovereign, institutional, adversarial-but-fair co-founder; not a
  sycophantic chatbot.
- License: MIT (open source); README describes an open-core ambition with a
  commercial hosted layer — license header vs README wording is unresolved.

## Evidence on Hand

- Product spec: `PROJECT_SPEC.md`, `docs/MOAT.md`,
  `docs/strategy/moat_register.yaml`, `docs/product/compounding-venture-intelligence.md`.
- Design governance: `DESIGN.md`, `docs/design/`.
- Live deployment: https://consul-puce-five.vercel.app + GCP-hosted API.
- Test suite: `apps/api/src/__tests__/` (~140 tests).

## Product Principles

1. Compounding intelligence beats conversational novelty — every interaction
   should leave the venture graph smarter.
2. Verified execution over confident advice — consequential actions require
   evidence and human approval.
3. Sovereignty — founders own their data, agents, and workflows.
4. Honest uncertainty — flag unsupported assumptions; never fabricate
   validation.
5. Markdown-native workforce — inspectable, version-controlled agent directives.

## Accessibility & Inclusion

No established standard recorded; WCAG-conscious component work is expected
per repo conventions but no formal requirement is documented.
