/**
 * Logos officiels en couleurs, stockés dans src/assets/logos/ (voir scripts/logos/ et CREDITS.md).
 * Ils sont servis comme fichiers du site (balise <img>) : mis en cache par le navigateur,
 * chargés à la demande, et sans alourdir le HTML ni les données de l'îlot du bilan.
 * Les marques restent la propriété de leurs détenteurs ; elles servent à identifier les services.
 */
const urls = import.meta.glob('../assets/logos/*.svg', { query: '?url', import: 'default', eager: true }) as Record<
  string,
  string
>;

const byId = new Map(Object.entries(urls).map(([path, url]) => [path.split('/').pop()!.replace(/\.svg$/, ''), url]));

export interface LogoData {
  /** Adresse du fichier SVG servi par le site. */
  src: string;
}

export function getLogo(id: string): LogoData | null {
  const src = byId.get(id);
  return src ? { src } : null;
}

/** Initiales pour une pastille quand aucun logo n'est disponible : « Outlook » → « Ou ». */
export function initials(name: string): string {
  const words = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
  const w = words[0] ?? '?';
  return w.charAt(0).toUpperCase() + w.charAt(1).toLowerCase();
}
