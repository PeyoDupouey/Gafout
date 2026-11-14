/**
 * Prépare, au moment du build, les données dont l'îlot du bilan a besoin : services
 * groupés par catégorie, alternative recommandée et guide. L'îlot reçoit ce résultat
 * en props et n'a donc pas à embarquer tout le catalogue ni sa validation.
 */
import type { Alternative, Category, Service } from '../core/schema';
import type { ServiceId } from '../core/types';

/** Résumé d'un guide (frontmatter MDX, phase 4). */
export interface GuideSummary {
  slug: string;
  from: ServiceId;
  to: string;
  durationMinutes: number;
}

export interface BilanService {
  id: ServiceId;
  name: string;
  weight: number;
  /** Libellé de la catégorie, ex. « Messagerie ». */
  category: string;
  recommended: { id: string; name: string } | null;
  guide: { url: string; durationMinutes: number } | null;
  alternativesUrl: string;
}

export interface BilanCategory {
  id: string;
  label: string;
  services: BilanService[];
}

interface Input {
  categories: Category[];
  services: Service[];
  alternatives: Pick<Alternative, 'id' | 'name'>[];
  guides: GuideSummary[];
}

export function buildBilanCatalog({ categories, services, alternatives, guides }: Input): BilanCategory[] {
  const altById = new Map(alternatives.map((a) => [a.id, a]));
  return categories
    .map((category) => ({
      id: category.id,
      label: category.label,
      services: services
        .filter((s) => s.category === category.id)
        .map((s): BilanService => {
          const first = s.alternatives.map((id) => altById.get(id)).find((a) => a !== undefined);
          const guide = first ? guides.find((g) => g.from === s.id && g.to === first.id) : undefined;
          return {
            id: s.id,
            name: s.name,
            weight: s.weight,
            category: category.label,
            recommended: first ? { id: first.id, name: first.name } : null,
            guide: guide ? { url: `/guides/${guide.slug}`, durationMinutes: guide.durationMinutes } : null,
            alternativesUrl: `/alternatives/${s.id}`,
          };
        }),
    }))
    .filter((c) => c.services.length > 0);
}
