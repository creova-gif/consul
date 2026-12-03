/**
 * Consul agent sigil — monogram seal per the brand kit (board 06 — Agents).
 * Agents are documents, not faces: a two-letter JetBrains Mono monogram in an
 * ink hairline square. Ink means WHO, never WHAT STATE.
 */

interface SigilProps {
  /** Agent role/name — the monogram is derived deterministically from it. */
  name: string;
  /** Square size in px. Below 24 the monogram still holds per the sigil ladder. */
  size?: number;
  /** Delegated/live presence — renders the ink 8% fill. */
  active?: boolean;
}

function monogram(name: string): string {
  const words = name.trim().split(/[\s&/-]+/).filter(Boolean);
  if (words.length === 0) return '??';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function Sigil({ name, size = 40, active = false }: SigilProps) {
  const fontSize = Math.max(6.5, size * 0.34);
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center shrink-0 select-none"
      style={{
        width: size,
        height: size,
        border: '1px solid var(--consul-agent)',
        background: active ? 'rgba(27, 26, 23, 0.08)' : 'var(--consul-panel)',
      }}
    >
      <span
        style={{
          fontFamily: "'JetBrains Mono', ui-monospace, monospace",
          fontWeight: 700,
          fontSize,
          lineHeight: 1,
          color: 'var(--consul-agent-ink)',
        }}
      >
        {monogram(name)}
      </span>
    </span>
  );
}
