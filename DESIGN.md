# Consul Design System & Token Specification
> **Version:** 1.0.0  
> **Status:** Active & Formalized  
> **Standard:** Evil Martians Developer Tooling Guidelines & Figma Design System Spec  
> **Architecture:** Obsidian Sovereign Developer Engine (High Density, Local-First, Keyboard-Driven)

---

## 1. Core Philosophy & Guiding Principles

Consul is an autonomous venture copilot and executive orchestration operating system built for technical founders. It adheres to three foundational tenets:

1. **Density Over Airiness (Devs in Mind):**  
   We reject gratuitous whitespace, oversized marketing cards, and redundant illustrations. Real founders review run-rate, cap table covenants, pull request attestation, and agent logs simultaneously. Data density must resemble Bloomberg Terminal or Linear, not a consumer SaaS landing page.
2. **Deterministic State Transparency:**  
   Every computation, validation score, and agent execution must disclose its provenance:
   - Local Deterministic Engine (Zero cloud latency, offline resilient)
   - Hosted Frontier Reasoning (Gemini 2.5 Flash / Claude 3.5 Sonnet)
   - Simulated / Synthetic Stress Test (Explicitly badged; never masquerading as real traffic)
3. **Keyboard-First Sovereign Velocity:**  
   Every primary route, quick action, and configuration modal is accessible via `⌘K` command palette with zero mouse dependency. Arrow navigation must smoothly scroll active items into view (`scrollIntoView({ block: 'nearest' })`).

---

## 2. Color Token Architecture (Obsidian Dark)

Consul runs on a strict 4-tier dark elevation hierarchy with high-contrast text and deliberate accent roles.

### 2.1 Surface Elevation Hierarchy

| Token | CSS Variable | Hex Value | Usage / Role |
| :--- | :--- | :--- | :--- |
| `surface-canvas` | `--bg-primary` | `#030712` | Root viewport background (Gray 950) |
| `surface-layer-1` | `--bg-secondary` | `#0b0f19` | Topbar navigation, sidebar hubs, table headers |
| `surface-layer-2` | `--bg-tertiary` | `#111827` | Cards, modals, drawers, command palette |
| `surface-layer-3` | `--bg-elevated` | `#1f2937` | Input backgrounds, dropdowns, selected item hovers |

### 2.2 Border & Separator Tokens

| Token | CSS Variable | Value | Purpose |
| :--- | :--- | :--- | :--- |
| `border-subtle` | `--border-subtle` | `rgba(255, 255, 255, 0.08)` | Default card borders, list dividers |
| `border-muted` | `--border-muted` | `rgba(255, 255, 255, 0.12)` | Active section boundaries, table outlines |
| `border-hover` | `--border-hover` | `rgba(255, 255, 255, 0.18)` | Hovered cards, focus-adjacent elements |
| `border-focus` | `--border-focus` | `#06b6d4` | Interactive input focus ring (`2px solid`) |

### 2.3 Semantic & Status Tokens

| Role | Token | Hex | WCAG Contrast (on `#030712`) | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Accent Primary** | `cyan-400` | `#22d3ee` | **11.4:1 (AAA)** | Primary actions, key metrics, active tab indicators |
| **Accent Secondary**| `indigo-400` | `#818cf8` | **7.8:1 (AAA)** | Navigation hubs, secondary badges, founder mode tag |
| **Success / Safe** | `emerald-400`| `#34d399` | **10.5:1 (AAA)**| IRS 83(b) compliant, test pass, treasury solvency |
| **Warning / Alert** | `amber-400`  | `#fbbf24` | **12.1:1 (AAA)**| Runway < 6 months, 83(b) deadline approaching (< 7d) |
| **Danger / Breach** | `rose-400`   | `#fb7185` | **7.5:1 (AAA)** | SAFTE covenant breach, build failure, unvested cliff |

---

## 3. Typography & Monospace Ratio

Consul strictly pairs a clean geometric Sans for human reading with an ultra-crisp Monospace for code, hashes, and financial metrics.

### 3.1 Typeface Families
- **Primary Interface Font:** `Inter`, `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, `Roboto`, `sans-serif`
- **Telemetry & Financial Monospace:** `JetBrains Mono`, `ui-monospace`, `Menlo`, `Consolas`, `monospace`

### 3.2 Type Hierarchy & Scale

| Style / Element | Size | Weight | Line Height | Tracking | Font Family |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Hero** | `2.25rem` (36px) | `800` (Extrabold) | `1.15` | `-0.025em` | Sans |
| **Page Headline** | `1.50rem` (24px) | `700` (Bold) | `1.25` | `-0.02em` | Sans |
| **Section Header**| `1.125rem` (18px)| `600` (Semibold) | `1.35` | `-0.01em` | Sans |
| **Body Default**  | `0.875rem` (14px)| `400` (Regular) | `1.50` | `0` | Sans |
| **Caption / Meta**| `0.75rem` (12px) | `500` (Medium) | `1.40` | `+0.01em` | Sans |
| **Micro Badge**   | `0.6875rem` (11px)| `700` (Bold) | `1.0` | `+0.05em` (Caps) | Monospace / Sans |
| **Metric Value**  | `1.25rem` (20px) | `700` (Bold) | `1.1` | `0` | Monospace |
| **Telemetry Log** | `0.75rem` (12px) | `400` (Regular) | `1.45` | `0` | Monospace |

---

## 4. Spacing, Layout & 8px Grid

All margins, paddings, and component dimensions adhere to a base 8px grid with 4px sub-grid allowances for dense developer UI widgets.

```
4px   (0.25rem) : Micro gap, badge padding, border radiuses
8px   (0.50rem) : Compact button padding, item list spacing
12px  (0.75rem) : Standard form field inner padding, menu item gaps
16px  (1.00rem) : Standard card padding, hub navbar gap
24px  (1.50rem) : Workspace container margins, hero section vertical gap
32px  (2.00rem) : Major dashboard section separators
48px  (3.00rem) : Viewport boundary padding
```

### 4.1 Border Radii Standards
- **Buttons & Tags:** `rounded-lg` (`8px`)
- **Cards & Modals:** `rounded-2xl` (`16px`)
- **Pills & Status Chips:** `rounded-full` (`9999px`)
- **Nested Inner Badges:** `rounded-md` (`6px`)

---

## 5. Interaction States & Transitions

### 5.1 Hover & Active Feedback
- **Default Transition:** `transition-colors duration-150 ease-out`
- **Interactive Cards:** Subtle border shift from `border-white/10` to `border-cyan-500/40` with `bg-slate-900/60` background.
- **Buttons:**
  - Primary Cyan: `bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-sm shadow-cyan-500/20`
  - Secondary Slate: `bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700`

### 5.2 Accessibility & Motion Standards
- **Focus Rings:** All interactive elements must exhibit `focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2`.
- **Prefers Reduced Motion:** Strict CSS override:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, ::before, ::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```

---

## 6. The 4 Navigation Hubs

Consul organizes all startup operations under 4 primary hubs in the global header:

1. **Executive Suite (`/dashboard/workforce`)**  
   Garry Tan "Workforce Made of Markdown" agent orchestration, Standup reviews, and Founder/Board alignment.
2. **Validation & Discovery (`/dashboard/validation`)**  
   Market TAM, customer discovery notes, deterministic offline scoring, and Mom Test red-teaming.
3. **Treasury & Covenants (`/dashboard/treasury`)**  
   Runway burn rate, IRS 83(b) compliance counter, and SAFE legal covenants.
4. **Connected Rails (`/dashboard/integrations`)**  
   GitHub, Linear, Stripe, Mercury, and Frontier AI provider API credentials vault.

---

## 7. The Design Decision Register (gstack Review Passes)

The following architectural and interface decisions were ratified through the 7-pass design review protocol:

| Pass | Dimension | Initial Score | Final Score | Key Decision & Architectural Implementation |
| :--- | :--- | :--- | :--- | :--- |
| **Pass 1** | **Information Architecture** | **4/10** | **9/10** | Consolidated cluttered 15-item navbar into 4 Core Functional Hubs + Workspace Switcher (`Acme Studio / Founder Mode`). Offloaded deep navigation to `⌘K`. Removed external outbound video links in favor of sovereign in-app markdown inspectors. |
| **Pass 2** | **Interaction State Coverage** | **3/10** | **9/10** | Implemented multi-stage provider save states (`saving` spinner $\rightarrow$ green checkmark `saved` confirmation $\rightarrow$ error retry). Added IRS Section 83(b) 30-day countdown timer to stock issuance. Replaced silent mock fallbacks with an explicit `Offline Deterministic Evaluator Active (Local-First Core)` banner. |
| **Pass 3** | **User Journey & Emotional Arc** | **5/10** | **9/10** | Converted Founder/Accelerator toggle into a live reactive state that dynamically adapts headline copy, value propositions, and metrics. Added 3 Archetype Presets (`B2B Enterprise SaaS`, `HealthTech & BioTech`, `ClimateTech & Hardware`) with progressive DAG step animation. |
| **Pass 4** | **AI Slop Risk & Hard Rules** | **5/10** | **9/10** | Added keyboard auto-scroll tracking (`scrollIntoView({ block: 'nearest' })`) to command palette results. Linked quick actions directly to sub-tab deep-links with query parameters (e.g. `?tab=STANDUP`, `?tab=RED_TEAM`). |
| **Pass 5** | **Typography & Token Rigor** | **5/10** | **9.5/10** | Codified root `DESIGN.md` establishing the 4-tier Obsidian Dark color system, typography scale, 8px spacing grid, and WCAG AA contrast matrix. |
| **Pass 6** | **Responsive & Accessibility** | **6/10** | **9.5/10** | Added fixed mobile bottom navigation dock for the 4 core hubs with full touch accessibility and viewport safe padding (`pb-24`). Enforced global `prefers-reduced-motion` compliance. |
| **Pass 7** | **Decision Register** | **—** | **10/10** | Ratified all design decisions into this living specification to maintain visual consistency across all future agent contributions. |

---

## 8. Obsidian Neo-SaaS Component Library (Reference Designs Specification)

Directly inspired by top-tier modern developer and AI SaaS interfaces (Raycast, Linear, ComfyUI, Efferd):

1. **`RadialSpeedometer` (`RadialSpeedometer.tsx`):**
   - 34-tick segmented arc with gradient color interpolation (`#818cf8` $\rightarrow$ `#22d3ee` $\rightarrow$ `#10b981`).
   - Center status pulsing readout for total capital solvency & runway months.
   - Category legend dots and detail drawer trigger.

2. **`RevenueAreaChart` (`RevenueAreaChart.tsx`):**
   - Smooth Bézier area curve with vertical gradient fill and subtle dashed reference grid.
   - Interactive date nodes with floating dual-metric pill tooltip (`MRR $92K | Burn $38K`).
   - Timeline axis filters (`Apr 16 – May 15, 2026`).

3. **`AiInsightsCard` (`AiInsightsCard.tsx`):**
   - Top actionable Co-Founder chat trigger.
   - High-contrast quote highlighting key financial runway improvements.
   - Multi-segment progress bar with 3-way split allocation (Unused, Used, Reserved).

4. **`NodeGraphCanvas` (`NodeGraphCanvas.tsx`):**
   - Dot-grid dark canvas (`bg-dot-grid`) with live SVG laser flow connecting lines (`laser-line`).
   - Interactive agent node cards with assigned role, avatar emoji, execution status, and metrics.
   - Collaborative live agent cursors: Paul (CFO), Mario (Red-Team), Kate (Legal).
   - Isometric 3D Compliance Audit wireframe widget and bottom floating glass toolbar (Zoom, Run DAG, Reset).

5. **`IndexedFeedCard` (`IndexedFeedCard.tsx`):**
   - High-density numbered item cards (`01`, `02`, `03`, `04`) with large subtle numerals.
   - Author avatar with active pulse presence indicator, time tags, and immediate review action triggers.

6. **`EqualizerBarChart` (`EqualizerBarChart.tsx`):**
   - Segmented vertical equalizer bars simulating real-time agent task throughput and velocity.

---

## 9. Luxury Dark SaaS App Shell Architecture

Directly mirroring the unified app shell patterns from **Efferd LLC** and **Al Raihan**:

1. **`AppSidebar` (`AppSidebar.tsx`):**
   - Pinned permanent desktop left sidebar (`w-64`) with matte dark obsidian background (`#0A0C12`).
   - Workspace Context Switcher with active green pulse beacon (`Acme Studio / Founder Mode`).
   - Grouped navigation routes: `Platform` (Dashboard, Executive Suite, Validation, Treasury, Workforce DAG, Rails) and `Venture Tools` (Data Room, Cap Table, Dual-Sig Vault).
   - Bottom Sovereign What's New card and User Profile pill (`Justin M., Solo Founder`).

2. **`AppTopBar` (`AppTopBar.tsx`):**
   - Frosted glass sticky header (`h-16`, `#08090D/80`, `backdrop-blur-md`).
   - Integrated universal `CommandPalette` trigger (`⌘K`).
   - Telemetry status beacons: UN SDG 8 Living Wage compliance pill, pulse notification bell, and BYOK settings trigger.

3. **`OverviewDonutCard` (`OverviewDonutCard.tsx`):**
   - Multi-segment SVG circular progress ring tracking ARR Expansion, Founder Equity Retained, and Unused Runway.
   - Real-time delta chips (`+12.5%`, `+3.4%`, `+6.2%`).

4. **`MetricSparklineTile` (`MetricSparklineTile.tsx`):**
   - High-density squircle badge paired with cubic Bézier mini SVG sparklines (Net Burn reduction & Cap Table dilution shield).



