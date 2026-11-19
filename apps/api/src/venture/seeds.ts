// Venture seed data — extracted from the dashboard pages where it previously
// lived as client-side constants. Used only for first-boot hydration of the
// venture_entities table (each row is stamped source: 'seed').

export const COVENANT_SEEDS = [
    {
      id: 'COV_MIN_CASH_BUFFER',
      name: 'Minimum Cash Runway Covenant',
      type: 'FINANCIAL',
      threshold: '>= 3.0 Months Runway',
      current: '6.0 months ($24,000 cash in bank)',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_BURN_MULTIPLE',
      name: 'Capital Efficiency Burn Multiple',
      type: 'FINANCIAL',
      threshold: '<= 2.0x Net Burn / Net New ARR',
      current: '1.33x (Healthy Series A target zone)',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_FOUNDER_SALARY',
      name: 'Seed-Stage Founder Compensation Cap',
      type: 'NEGATIVE',
      threshold: '<= $4,000 / month cash salary',
      current: '$3,000 / month',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_SENIOR_DEBT',
      name: 'Unapproved Senior Debt Restriction',
      type: 'NEGATIVE',
      threshold: 'Zero unapproved liens or loans > $25k',
      current: '$0 senior debt',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_FOUNDER_VESTING',
      name: 'Standard Founder Equity Vesting',
      type: 'AFFIRMATIVE',
      threshold: '4-Year Vesting / 1-Year Cliff (83b filed)',
      current: 'Executed across all co-founders',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_SDG8_LIVING_WAGE',
      name: 'UN SDG 8 Decent Work Living Wage',
      type: 'SDG_IMPACT',
      threshold: '>= 120% Regional Statutory Minimum Wage',
      current: '100% of staff verified with living wages',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
  ];

export const INVESTOR_DEAL_SEEDS = [
  {
    id: 'd1',
    startupName: 'TalentGrid East Africa',
    tagline: 'Automated skill verification and apprenticeship marketplace for decent work',
    sector: 'Future of Work / EdTech',
    askUSD: 250000,
    mrrUSD: 4800,
    momGrowthPct: 22.5,
    sdg8Jobs: 42,
    useOfFunds: ['Scale regional tech employer network', 'Expand mobile escrow contracts'],
    matchedFunds: [
      { name: 'FutureWork Africa Fund', matchPct: 95, thesisNote: 'Focus on SDG 8 decent work upskilling' },
      { name: 'Catalyst Seed Ventures', matchPct: 89, thesisNote: 'B2B marketplaces in emerging markets' },
    ],
    blurb: 'TalentGrid has demonstrated 22.5% MoM growth with strong unit economics, creating 42 verified living-wage jobs in East Africa.',
  },
  {
    id: 'd2',
    startupName: 'AgroLogix Africa',
    tagline: 'Cold-chain IoT logistics micro-hubs for smallholder produce cooperatives',
    sector: 'AgriTech & Clean Energy',
    askUSD: 350000,
    mrrUSD: 8200,
    momGrowthPct: 15.0,
    sdg8Jobs: 48,
    useOfFunds: ['Manufacture 12 solar cooling micro-hubs', 'Expand cooperative IoT sensor telemetry'],
    matchedFunds: [
      { name: 'ClimateResilience Ventures', matchPct: 93, thesisNote: 'Clean energy hardware & agricultural value chain' },
      { name: 'Impact Horizon Fund', matchPct: 88, thesisNote: 'SDG 8 rural employment expansion' },
    ],
    blurb: 'AgroLogix reduces post-harvest loss by 40% for 320+ cooperative farmers, backed by verified $8.2k MRR on Cloud Run.',
  },
  {
    id: 'd3',
    startupName: 'SkillForge Africa',
    tagline: 'Decent work passports & micro-escrow for certified industrial artisans',
    sector: 'Vocational HR Tech',
    askUSD: 200000,
    mrrUSD: 5200,
    momGrowthPct: 18.2,
    sdg8Jobs: 24,
    useOfFunds: ['Digital certification app launch', 'Artisan micro-stipend escrow guarantees'],
    matchedFunds: [
      { name: 'Novastar Seed Fund', matchPct: 91, thesisNote: 'Mass market livelihood formalization' },
    ],
    blurb: 'SkillForge guarantees living wages for 24+ certified industrial artisans with verified digital contracts.',
  },
];

export const DATAROOM_SLIDE_SEEDS = [
    {
      slideNumber: 1,
      title: 'The Hair-on-Fire Problem',
      subtitle: 'Youth unemployment vs. 4-month tech hiring drag in Africa',
      bulletPoints: [
        'Youth unemployment exceeds 35% in East and West Africa.',
        'Regional tech scale-ups spend 4+ months screening junior candidates with 40% first-year turnover.',
        'Unverified resumes and lack of real-world Git/testing evaluations cause costly engineering churn.',
      ],
      keyMetricOrHighlight: '4-Month Hiring Drag',
      tag: 'Problem',
    },
    {
      slideNumber: 2,
      title: 'The Solution: TalentGrid Copilot',
      subtitle: 'Automated skill verification and living-wage apprenticeship contracts',
      bulletPoints: [
        'Automated technical assessment testbench on GCP Cloud Run evaluating real pull requests.',
        'Living-wage milestone micro-stipends disbursed directly over M-Pesa.',
        'Guaranteed quality: Employers trial verified talent with zero hiring risk.',
      ],
      keyMetricOrHighlight: '72-Hr Placement SLA',
      tag: 'Solution',
    },
    {
      slideNumber: 3,
      title: 'Market Opportunity',
      subtitle: 'Rapidly expanding tech workforce across Sub-Saharan Africa',
      bulletPoints: [
        'TAM: $3.8B African developer hiring and upskilling market by 2030.',
        'SAM: $520M high-growth tech hubs (Kenya, Nigeria, Rwanda, Ghana, South Africa).',
        'SOM: $45M immediate addressable beachhead across 250 verified startup employers.',
      ],
      keyMetricOrHighlight: '$3.8B TAM by 2030',
      tag: 'Market',
    },
    {
      slideNumber: 4,
      title: 'Secret Sauce & Technical Moat',
      subtitle: 'Autonomous AI orchestration & verified SDG 8 wage escrow',
      bulletPoints: [
        'Proprietary multi-agent rubric evaluating codebase contributions automatically.',
        'Integrated mobile money smart-contracts ensuring instant, transparent wage settlement.',
        'Portable developer proof-of-work passports verified on immutable ledgers.',
      ],
      keyMetricOrHighlight: 'Autonomous Testbench',
      tag: 'Tech Moat',
    },
    {
      slideNumber: 5,
      title: 'Business Model & Unit Economics',
      subtitle: 'Employer placement subscription + 12% milestone take rate',
      bulletPoints: [
        'Annual employer enterprise SaaS license: $2,400 / year.',
        '12% transactional take rate on gross apprenticeship contract values.',
        '84% gross margins with LTV:CAC exceeding 4.2x.',
      ],
      keyMetricOrHighlight: '84% Gross Margin (4.2x LTV:CAC)',
      tag: 'Economics',
    },
    {
      slideNumber: 6,
      title: 'Traction & Growth Velocity',
      subtitle: '22.5% MoM revenue expansion and 42 verified SDG 8 placements',
      bulletPoints: [
        'Current MRR: $4,800 (+22.5% MoM growth over past 4 months).',
        '1,200 vetted developers on waiting list; 42 active employer contracts.',
        '100% on-time payment track record via automated M-Pesa escrow.',
      ],
      keyMetricOrHighlight: '$4,800 MRR (+22.5% MoM)',
      tag: 'Traction',
    },
    {
      slideNumber: 7,
      title: 'Go-To-Market & Distribution Wedge',
      subtitle: 'University tech clubs expanding into corporate tech partnerships',
      bulletPoints: [
        'Exclusive talent pipelines across 14 top regional university computer science departments.',
        'Direct integration with African tech accelerators and innovation hubs.',
        'Viral candidate referral coefficient (K-factor: 1.35).',
      ],
      keyMetricOrHighlight: '14 University Pipelines',
      tag: 'Distribution',
    },
    {
      slideNumber: 8,
      title: 'Competitive Moat & Defensibility',
      subtitle: 'Localized rails and verified proof-of-work reputation',
      bulletPoints: [
        'Traditional recruiters lack automated code assessment testbenches.',
        'Global platforms (Upwork, Toptal) lack localized Mobile Money payout rails and AfCFTA compliance.',
        'High network density: Top companies hire exclusively through vetted TalentGrid cohorts.',
      ],
      keyMetricOrHighlight: 'Network Density Moat',
      tag: 'Competition',
    },
    {
      slideNumber: 9,
      title: 'Founding Team',
      subtitle: 'Experienced operators in African tech ecosystems',
      bulletPoints: [
        'Kato Mukasa (CEO): Ex-Andela Operations Lead, 6 years building talent marketplaces.',
        'Grace Njeri (CTO): Senior ML Engineer, M.S. Computer Science, built scaled fintech pipelines.',
        'Advisory Board includes Former Techstars Managing Director and Google Africa Lead.',
      ],
      keyMetricOrHighlight: '10+ Yrs Combined Experience',
      tag: 'Team',
    },
    {
      slideNumber: 10,
      title: 'The Ask & 18-Month Runway',
      subtitle: 'Raising ${{targetRaise}} Seed Round to scale across 3 countries',
      bulletPoints: [
        '45% Engineering & Automated Code Evaluation AI models on GCP Cloud Run.',
        '35% Employer acquisition and Pan-African expansion (Kenya, Nigeria, Rwanda).',
        '20% Regulatory licensing and escrow treasury reserves.',
        'Milestone target: Reach $35k MRR and 350 active placements within 14 months.',
      ],
      keyMetricOrHighlight: '${{targetRaise}} Seed Round',
      tag: 'The Ask',
    },
  ];

export const DATAROOM_DILIGENCE_SEEDS = [
    {
      category: 'CORPORATE_LEGAL',
      title: 'Delaware C-Corp & Regional Subsidiaries',
      status: 'READY',
      detail: 'Clean cap table, 4-year vesting with 1-year cliff on 83(b) elections.',
    },
    {
      category: 'IP_TECH',
      title: 'IP Assignment & Source Repository Security',
      status: 'READY',
      detail: '100% of IP and proprietary agent prompts assigned to corporate entity.',
    },
    {
      category: 'FINANCIALS',
      title: '24-Month Operating Financial Model & Burn Projections',
      status: 'READY',
      detail: 'Unit economics, monthly P&L, and Cloud Run server costs mapped to scale.',
    },
    {
      category: 'REGULATORY',
      title: 'Data Protection Officer Registration & AfCFTA Compliance',
      status: 'READY',
      detail: 'Kenya ODPC & Nigeria NDPR registered; local Cloud SQL backup snapshots.',
    },
    {
      category: 'CUSTOMER_PROOF',
      title: 'Signed Master Service Agreements (MSAs)',
      status: 'READY',
      detail: '8 enterprise employers under contract guaranteeing placement volume.',
    },
  ];

export const CAPTABLE_SCENARIO_SEED = {
  safeRaise: 350000,
  valCap: 4000000,
  esopPool: 10,
  acceleratorPct: 7,
  simulateSeriesA: true,
  seriesAPreMoney: 15000000,
  seriesARaise: 3000000,
};
