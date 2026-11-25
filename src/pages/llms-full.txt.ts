import type { APIRoute } from 'astro';
import { alternatives, categories } from '../lib/core/catalog-data';
import { llmsFullTxt } from '../lib/seo/files';

export const GET: APIRoute = ({ site }) => {
  const usages = categories
    .map((c) => ({
      id: c.id,
      label: c.label,
      alternatives: alternatives
        .filter((a) => a.categories.includes(c.id))
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
        .map((a) => ({ ...a, caveats: Boolean(a.caveats) })),
    }))
    .filter((u) => u.alternatives.length);
  return new Response(llmsFullTxt(site!.href, { usages }), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
