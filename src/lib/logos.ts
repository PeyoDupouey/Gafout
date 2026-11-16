/**
 * Logos de marques issus de Simple Icons (licence CC0), utilisés au build pour produire
 * des SVG inline : aucun fichier ni service externe n'est chargé par le navigateur.
 * Les marques restent la propriété de leurs détenteurs ; elles servent ici à identifier
 * les services cités.
 */
import * as icons from 'simple-icons';

export interface LogoData {
  title: string;
  /** Tracé SVG (viewBox 0 0 24 24). */
  path: string;
  /** Couleur de la marque, ou l'encre du site si elle est illisible sur fond blanc. */
  color: string;
}

const INK = '#0B1533';

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Contraste minimal de 3:1 sur blanc (WCAG, éléments graphiques). */
function readableOnWhite(hex: string): string {
  const contrast = 1.05 / (luminance(hex) + 0.05);
  return contrast >= 3 ? `#${hex}` : INK;
}

export function getLogo(slug: string): LogoData | null {
  const key = `si${slug.charAt(0).toUpperCase()}${slug.slice(1)}` as keyof typeof icons;
  const icon = icons[key] as { title: string; path: string; hex: string } | undefined;
  if (!icon || typeof icon !== 'object' || !('path' in icon)) return null;
  return { title: icon.title, path: icon.path, color: readableOnWhite(icon.hex) };
}

/** Initiales pour une pastille quand le logo n'est pas disponible : « Outlook » → « Ou ». */
export function initials(name: string): string {
  const words = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
  const w = words[0] ?? '?';
  return w.charAt(0).toUpperCase() + w.charAt(1).toLowerCase();
}
