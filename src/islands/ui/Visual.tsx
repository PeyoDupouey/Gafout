/** Versions Preact des tuiles de logo et des icônes d'usage (mêmes rendus que les composants Astro). */
import type { LogoData } from '../../lib/logos';
import { USAGE_ICONS } from '../../lib/usage-icons';

interface LogoProps {
  logo: LogoData | null;
  initials: string;
  size?: 24 | 28 | 32 | 40 | 48;
  shape?: 'rounded' | 'round';
}

export function LogoTile({ logo, initials, size = 40, shape = 'rounded' }: LogoProps) {
  return (
    <span class={`brand-logo logo-${size}${shape === 'round' ? ' brand-logo--round' : ''}`} aria-hidden="true">
      {logo ? (
        <img class="brand-logo__img" src={logo.src} alt="" width={size} height={size} loading="lazy" decoding="async" />
      ) : (
        <span class="brand-logo__initials">{initials}</span>
      )}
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
