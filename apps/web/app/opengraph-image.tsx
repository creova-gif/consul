import { ImageResponse } from 'next/og';


// Board 10 — SOCIAL / OG CARD spec: night register, mark + tagline + one
// proof line, dashed [SIMULATED], mono footer. No gradients, no mockups.
export const runtime = 'edge';
export const alt = 'Consul — Own your intelligence.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OG() {
  const [grotesk, mono] = await Promise.all([
    fetch(new URL('./space-grotesk-latin-700-normal.woff', import.meta.url)).then((r) => r.arrayBuffer()),
    fetch(new URL('./jetbrains-mono-latin-600-normal.woff', import.meta.url)).then((r) => r.arrayBuffer()),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          background: '#08090D',
          display: 'flex',
          flexDirection: 'column',
          padding: 64,
          fontFamily: 'JetBrains Mono',
        }}
      >
        {/* Top row: mark + wordmark | [ SIMULATED ] */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {/* Countersign — two co-signing arcs, spine gap open right */}
            <div style={{ display: 'flex', position: 'relative', width: 56, height: 56 }}>
              <div style={{ position: 'absolute', top: 0, left: 0, width: 56, height: 28, overflow: 'hidden', display: 'flex' }}>
                <div style={{ width: 56, height: 56, borderRadius: 28, border: '4px solid #22D3EE', borderRightColor: 'transparent', boxSizing: 'border-box' }} />
              </div>
              <div style={{ position: 'absolute', bottom: 0, left: 0, width: 56, height: 28, overflow: 'hidden', display: 'flex' }}>
                <div style={{ position: 'absolute', top: -28, left: 0, width: 56, height: 56, borderRadius: 28, border: '4px solid #F2F1EC', borderRightColor: 'transparent', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ fontFamily: 'Space Grotesk', fontSize: 34, fontWeight: 700, color: '#F2F1EC', letterSpacing: '-0.02em' }}>
              Consul
            </div>
          </div>
          <div
            style={{
              fontSize: 16,
              letterSpacing: '0.08em',
              color: '#8A8D98',
              border: '1px dashed #8A8D98',
              padding: '6px 12px',
            }}
          >
            [ SIMULATED ]
          </div>
        </div>

        {/* Tagline */}
        <div
          style={{
            fontFamily: 'Space Grotesk',
            fontSize: 96,
            fontWeight: 700,
            color: '#F2F1EC',
            letterSpacing: '-0.02em',
            lineHeight: 1.08,
            marginTop: 96,
            display: 'flex',
          }}
        >
          Own your intelligence.
        </div>

        {/* Footer: proof line + signatures */}
        <div
          style={{
            marginTop: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 20,
            color: '#8A8D98',
            letterSpacing: '0.06em',
          }}
        >
          <div>consul.fo · sovereign founder OS</div>
          <div style={{ color: '#22D3EE' }}>2 OF 2 SIGNED</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Space Grotesk', data: grotesk, weight: 700, style: 'normal' },
        { name: 'JetBrains Mono', data: mono, weight: 600, style: 'normal' },
      ],
    }
  );
}
