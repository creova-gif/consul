/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        // CDS type roles — Paper board 03 (display/body/data)
        display: ['var(--font-cds-display)'],
        sans: ['var(--font-cds-body)'],
        mono: ['var(--font-cds-data)'],
      },
      colors: {
        brand: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        consul: {
          void: 'var(--consul-void)',
          ground: 'var(--consul-ground)',
          panel: 'var(--consul-panel)',
          raised: 'var(--consul-raised)',
          hairline: 'var(--consul-hairline)',
          muted: 'var(--consul-muted)',
          secondary: 'var(--consul-secondary)',
          ink: 'var(--consul-ink)',
          attested: 'var(--consul-attested)',
          pending: 'var(--consul-pending)',
          rejected: 'var(--consul-rejected)',
          settled: 'var(--consul-settled)',
          agent: 'var(--consul-agent)',
          'agent-ink': 'var(--consul-agent-ink)',
          'day-paper': 'var(--consul-day-paper)',
          'day-ink': 'var(--consul-day-ink)',
          'day-attested': 'var(--consul-day-attested)',
          'day-pending': 'var(--consul-day-pending)',
          'day-rejected': 'var(--consul-day-rejected)',
          'day-settled': 'var(--consul-day-settled)',
        },
      },
    },
  },
  plugins: [],
};
