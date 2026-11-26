# Contributing to Gafout

> **En français :** le plus simple pour proposer une alternative est le
> [formulaire anonyme](https://gafout.com/suggerer-une-alternative). Pour contribuer directement, ouvre une
> pull request sur `src/data/alternatives.json` (+ sa traduction dans `src/data/en/alternatives.json`) en suivant
> les règles ci-dessous. Chaque ajout est relu par un humain avant publication.

Thanks for helping! Gafout lists privacy-friendly alternatives to Big Tech services, for non-experts.
Everything on the site is **sourced**: we would rather show “Not verified” than guess.

## The easiest way: the anonymous form

Suggest an alternative at https://gafout.com/en/suggest-an-alternative. No account, no email: we check it
against [our 4 criteria](https://gafout.com/en/our-criteria) and add it with its sources.

## Adding an alternative with a pull request

All the data lives in JSON files under `src/data/`:

| File | What it holds |
|---|---|
| `alternatives.json` | Every alternative (French texts) |
| `en/alternatives.json` | English texts for each alternative, keyed by `id` |
| `categories.json` | The uses (email, maps, browser…) an alternative can belong to |
| `services.json` | The Big Tech services being replaced |
| `excluded.json` | Services we studied and ruled out, with the reason |

### 1. Add the entry to `src/data/alternatives.json`

```json
{
  "id": "example-maps",
  "name": "Example Maps",
  "url": "https://example.org/",
  "categories": ["cartes"],
  "logo": "example-maps",
  "pricing": "free",
  "openSource": true,
  "jurisdiction": "DE",
  "hostingCountry": "device",
  "summary": "One plain sentence for non-experts, in French.",
  "sources": ["https://example.org/", "https://example.org/privacy"],
  "verifiedAt": "2026-11-26",
  "tradeoffs": {
    "gains": ["What you gain compared with the Big Tech service"],
    "losses": ["What you lose"]
  }
}
```

Rules (checked by the tests):

- **Official sources only.** Every URL in `sources` must be on the same domain as `url`.
- **Never guess.** If you can't find the price, the country or the licence on an official page, use `null`:
  the site then shows “Not verified”.
- `pricing`: `free`, `freemium` or `paid`. `openSource`: `true`, `false` or `"partial"` (public code under a
  non-free licence, or only part of the code published).
- `jurisdiction`: the publisher's country (ISO code) or `community`. `hostingCountry`: a country code, a list,
  or `device`, `self-hosted`, `choice`, `worldwide`.
- `tradeoffs`: up to 4 gains and 4 losses, 110 characters max each.
- An imperfect but much less intrusive alternative gets `caveats` (the problem explained, with a source).
- **No alternative is “recommended”**: they are always shown in alphabetical order.

### 2. Add the English texts to `src/data/en/alternatives.json`

```json
"example-maps": {
  "summary": "The same sentence in English.",
  "tradeoffs": { "gains": ["…"], "losses": ["…"] }
}
```

Same number of gains, losses and caveats as the French entry.

### 3. Add the logo

Add a line to `scripts/logos/manifest.json` (for example `"example-maps": "selfhst:example-maps"`, an icon from
SVG Logos, selfh.st/icons, Simple Icons or an official PNG), then run:

```bash
npm run logos -- example-maps
```

### 4. Check, then open the pull request

```bash
npm ci
npm test
npm run build
```

A human reviews every pull request against our criteria before anything is published.

## Code

Gafout is built with Astro (static site) and TypeScript, with Preact only for the check-up and the GDPR letter
generator. See the [README](README.md) for the commands. Constraints: no data collection, no third-party
scripts, strict Content Security Policy, and every new page or alternative needs its English version.

By contributing, you agree that your contribution is published under the [AGPL-3.0](LICENSE) licence.
