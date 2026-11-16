/** Versions Preact des tuiles de logo et des icônes d'usage (mêmes rendus que les composants Astro). */
import type { LogoData } from '../../lib/logos';
import { USAGE_ICONS } from '../../lib/usage-icons';

export function LogoTile({ logo, initials, size = 40 }: { logo: LogoData | null; initials: string; size?: number }) {
  const inner = Math.round(size * 0.55);
  return (
    <span class="brand-logo" aria-hidden="true">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} focusable="false">
        <rect x="0.5" y="0.5" width={size - 1} height={size - 1} rx={size * 0.28} fill="#fff" stroke="var(--line)" />
        {logo ? (
          <svg x={(size - inner) / 2} y={(size - inner) / 2} width={inner} height={inner} viewBox="0 0 24 24">
            <path d={logo.path} fill={logo.color} />
          </svg>
        ) : (
          <text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-size={size * 0.36} font-weight="700" fill="var(--ink-soft)">
            {initials}
          </text>
        )}
      </svg>
    </span>
  );
}

export function UsageIcon({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <span class="usage-icon" aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 48 48" focusable="false">
        <circle cx="24" cy="24" r="24" fill="var(--brand-soft)" />
        <g transform="translate(12 12)">
          <path d={USAGE_ICONS[name] ?? USAGE_ICONS.mail} fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </g>
      </svg>
    </span>
  );
}
