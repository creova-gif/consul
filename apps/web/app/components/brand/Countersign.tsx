/**
 * Consul mark — The Countersign. Two co-signing arc strokes with a deliberate
 * gap at the spine: attested blue = founder signature, ink = agent countersignature.
 * Canonical export: apps/web/brand/countersign.svg (keep in sync).
 * Rules: never close the gap, never gradient the strokes, never recolor
 * outside the semantic contract, never rotate.
 */

interface CountersignProps {
  size?: number;
  tone?: 'night' | 'day';
}

export default function Countersign({ size = 24, tone = 'night' }: CountersignProps) {
  const stroke = tone === 'day' ? 'var(--consul-day-ink)' : undefined;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M38 13.5 A17 17 0 0 0 24 7 C14.6 7 7 14.6 7 24"
        stroke={stroke ?? 'var(--consul-attested)'}
        strokeWidth="3.5"
        strokeLinecap="square"
      />
      <path
        d="M38 34.5 A17 17 0 0 1 24 41 C14.6 41 7 33.4 7 24"
        stroke={stroke ?? 'var(--consul-ink)'}
        strokeWidth="3.5"
        strokeLinecap="square"
      />
    </svg>
  );
}
