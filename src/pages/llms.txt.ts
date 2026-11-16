import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { alternatives, categories } from '../lib/core/catalog-data';
import { llmsTxt } from '../lib/seo/files';

export const GET: APIRoute = async ({ site }) => {
  const usages = categories.filter((c) => alternatives.some((a) => a.categories.includes(c.id))).map((c) => ({ id: c.id, label: c.label }));
  const guides = (await getCollection('guides')).map((g) => ({ slug: g.id, title: g.data.title }));
  return new Response(llmsTxt(site!.href, { usages, guides }), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
