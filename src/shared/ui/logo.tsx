/**
 * Marca IronForge — porte do logo do app mobile (`ironforge/src/shared/ui/logo.tsx`):
 * tile verde-floresta (brand-500) com hexágono branco envolvendo um halter.
 * Identidade fixa, sem prop de cor; tudo derivado de `size` para escalar sem asset.
 * Branco via `currentColor` (`text-white`) para não fixar hex no markup.
 */
export interface LogoProps {
  size?: number;
  className?: string;
}

function hexagonPoints(cx: number, cy: number, r: number): string {
  // pointy-top: vértices a -90°, -30°, 30°, 90°, 150°, 210°
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 90);
    pts.push(
      `${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`,
    );
  }
  return pts.join(" ");
}

export function Logo({ size = 36, className = "" }: LogoProps) {
  const c = size / 2;
  const radius = size * 0.4;
  const stroke = size * 0.072;
  const round = size * 0.208;

  // Halter: barra horizontal + duas anilhas verticais
  const barW = size * 0.34;
  const barH = size * 0.085;
  const plateW = size * 0.085;
  const plateH = size * 0.26;
  const rx = size * 0.025;

  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center bg-brand-500 text-white ${className}`}
      style={{ width: size, height: size, borderRadius: round }}
    >
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        fill="none"
      >
        <polygon
          points={hexagonPoints(c, c, radius)}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinejoin="round"
        />
        <rect
          x={c - barW / 2}
          y={c - barH / 2}
          width={barW}
          height={barH}
          rx={rx}
          fill="currentColor"
        />
        <rect
          x={c - barW / 2 - plateW / 2}
          y={c - plateH / 2}
          width={plateW}
          height={plateH}
          rx={rx}
          fill="currentColor"
        />
        <rect
          x={c + barW / 2 - plateW / 2}
          y={c - plateH / 2}
          width={plateW}
          height={plateH}
          rx={rx}
          fill="currentColor"
        />
      </svg>
    </span>
  );
}
