import { defineConfig } from '@playwright/test';

// Les tests tournent sur le site construit (`astro build` puis `astro preview`),
// donc sur exactement ce qui sera mis en ligne.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4321',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    // --ignore-lock : force le premier plan (Astro 7 passe en arrière-plan s'il détecte un agent IA).
    // exec : le serveur remplace le shell, Playwright peut donc l'arrêter en fin de tests.
    command: 'node node_modules/astro/bin/astro.mjs build && exec node node_modules/astro/bin/astro.mjs preview --port 4321 --ignore-lock',
    url: 'http://localhost:4321',
    // Jamais de réutilisation : un serveur resté actif servirait un ancien build.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
