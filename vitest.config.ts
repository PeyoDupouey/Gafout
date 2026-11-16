/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// getViteConfig permet aux tests d'importer les modules Astro (ex. astro/zod).
export default getViteConfig({
  build: { assetsInlineLimit: 0 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
