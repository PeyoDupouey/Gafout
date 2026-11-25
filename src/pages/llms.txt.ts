import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { alternatives, categories, services } from '../lib/core/catalog-data';
import { llmsTxt } from '../lib/seo/files';

export const GET: APIRoute = async ({ site }) => {
  const altsFor = (category: string) => alternatives.filter((a) => a.categories.includes(category)).length;
  const usages = categories.filter((c) => altsFor(c.id) > 0).map((c) => ({ id: c.id, label: c.label }));
  const serviceLinks = services.filter((s) => altsFor(s.category) > 0).map((s) => ({ id: s.id, name: s.name, count: altsFor(s.category) }));
  const guides = (await getCollection('guides')).map((g) => ({ slug: g.id, title: g.data.title }));
  return new Response(llmsTxt(site!.href, { usages, guides, services: serviceLinks }), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
