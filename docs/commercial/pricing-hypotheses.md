# Pricing & Monetization Hypotheses — Consul

2026-11-30 · hypotheses to validate in pilot; not committed pricing

## Cost structure (why this pricing is viable)

- Inference is **BYOK-first**: customer keys for claude/gemini/nvidia → Consul COGS ≈ hosting + sqlite only. Platform-managed keys can be a premium tier.
- Infra target: single-node container + sqlite WAL → near-zero marginal cost at pilot scale.

## Proposed tiers

| Tier | Price hypothesis | Includes | Rationale |
|---|---|---|---|
| **Solo** | $29/mo (or $290/yr) | 1 seat, all agents, vault, sessions (solo), BYOK | Under Notion/Linear team pricing; founder tools tolerate $30 |
| **Team** | $19/seat/mo (min 3) | + org invites, role tiers, shared sessions, comments, handoff | Multiplayer is the wedge — seat pricing aligns with value |
| **Studio** | $199/mo flat | + multi-venture portfolio, priority support, managed model keys option | Venture studios pay for portfolio ops, not seats |
| **Free** | $0 | 1 seat, simulation provider only, 3 sessions/mo | Activation funnel; honest `simulated` labels keep trust |

## Usage metering (B33 design notes)

- Meter: run count, token spend (already logged in `token_telemetry`), session-hours.
- Entitlements map: free→simulation-only + caps; paid→live providers, unlimited sessions, vault quorum configs.
- BYOK users never hit inference limits (their keys, their spend) — metered only on platform-key usage.

## Monetization risks

- Free tier abuse via public intake (mitigated: rate-limited + simulation-scored already).
- Seat pricing resentment if solo founders invite co-founders → team tier min-3 handles.
- Enterprise/on-prem demand (sqlite makes self-host trivially possible — license/support, not SaaS lock-in).

## Validation plan

- Van Westendorp-style interviews with 10 pilot founders; test $19/$29/$49 solo anchors.
- Watch: trial→paid conversion, BYOK attach rate, team-seat expansion (land solo, expand to team).
