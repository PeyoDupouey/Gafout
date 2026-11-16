import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { alternativeSchema, categorySchema, guideSchema, serviceSchema } from './lib/core/schema';

// Chaque fichier JSON est validé au build : une donnée invalide bloque la construction.
export const collections = {
  categories: defineCollection({ loader: file('src/data/categories.json'), schema: categorySchema }),
  services: defineCollection({ loader: file('src/data/services.json'), schema: serviceSchema }),
  alternatives: defineCollection({ loader: file('src/data/alternatives.json'), schema: alternativeSchema }),
  // Guides : un fichier MDX par migration (frontmatter en JSON, qui est du YAML valide).
  guides: defineCollection({ loader: glob({ pattern: '*.mdx', base: './src/content/guides' }), schema: guideSchema }),
};
