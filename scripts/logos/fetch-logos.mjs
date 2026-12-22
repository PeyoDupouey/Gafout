/**
 * Télécharge, nettoie et vérifie les logos listés dans manifest.json, puis les écrit dans
 * src/assets/logos/<id>.svg avec un fichier CREDITS.md (source et licence de chaque logo).
 *
 * Sécurité : les SVG sont insérés tels quels dans les pages. On retire donc tout script,
 * gestionnaire d'événement et style (bloqué par notre CSP), et on préfixe les identifiants.
 *
 * Usage : npm run logos            (tous)
 *         npm run logos -- gmail    (un seul)
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { optimize } from 'svgo';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const ROOT = new URL('../../', import.meta.url);
const OUT = new URL('src/assets/logos/', ROOT);
const UA = 'GafoutLogoFetcher/1.0 (projet etudiant open source)';
const manifest = JSON.parse(await readFile(new URL('scripts/logos/manifest.json', ROOT), 'utf8'));
delete manifest._comment;
const only = process.argv.slice(2);

const sets = {
  logos: { data: require('@iconify-json/logos/icons.json'), license: 'CC0 1.0', credit: 'SVG Logos (gilbarbara/logos)' },
  selfhst: { data: require('@iconify-json/selfhst/icons.json'), license: 'CC BY 4.0', credit: 'selfh.st/icons' },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = promisify(execFile);

/** Télécharge avec fetch, et repli sur curl (qui suit le proxy du système, présent aussi sous Windows). */
async function get(url, asText = true) {
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (res.ok) return asText ? res.text() : Buffer.from(await res.arrayBuffer());
    } catch {
      try {
        const { stdout } = await run('curl', ['-sfL', '-A', UA, url], { encoding: 'buffer', maxBuffer: 20 * 1024 * 1024 });
        return asText ? stdout.toString('utf8') : stdout;
      } catch {
        /* nouvel essai plus bas */
      }
    }
    await sleep(2000 * (i + 1));
  }
  throw new Error(`échec du téléchargement : ${url}`);
}

/** Plugin svgo : style="mask-type:alpha" devient l'attribut mask-type="alpha" (accepté par la CSP). */
const maskTypeToAttribute = {
  name: 'maskTypeToAttribute',
  fn: () => ({
    element: {
      enter(node) {
        const style = node.attributes.style;
        if (!style) return;
        const match = style.match(/mask-type:\s*(alpha|luminance);?/);
        if (!match) return;
        node.attributes['mask-type'] = match[1];
        const rest = style.replace(match[0], '').trim();
        if (rest) node.attributes.style = rest;
        else delete node.attributes.style;
      },
    },
  }),
};

/**
 * Plugin svgo : retire les déclarations de style sans effet visuel laissées par les éditeurs (Inkscape…),
 * comme marker:none ou font-variant-*:normal. Toute autre déclaration reste, et le logo est alors refusé.
 */
const HARMLESS = /^(marker(-start|-mid|-end)?:none|font-[a-z-]+:normal|font-variation-settings:normal|inline-size:0|isolation:auto|mix-blend-mode:normal|shape-(margin|padding):0|text-decoration-(color|line|style):[^;]+|text-indent:0|text-orientation:mixed|text-transform:none|white-space:normal|solid-(color|opacity):[^;]+|color-interpolation(-filters)?:[^;]+|enable-background:[^;]+|overflow:visible|display:inline|visibility:visible|text-align:start|line-height:normal|block-progression:tb|-inkscape-[a-z-]+:[^;]+)$/;
const dropHarmlessStyles = {
  name: 'dropHarmlessStyles',
  fn: () => ({
    element: {
      enter(node) {
        const style = node.attributes.style;
        if (!style) return;
        const rest = style
          .split(';')
          .map((d) => d.trim())
          .filter((d) => d && !HARMLESS.test(d.replace(/\s+/g, '')));
        if (rest.length) node.attributes.style = rest.join(';');
        else delete node.attributes.style;
      },
    },
  }),
};

function fromIconify(setName, name) {
  const { data } = sets[setName];
  const icon = data.icons[name] ?? (data.aliases?.[name] && data.icons[data.aliases[name].parent]);
  if (!icon) throw new Error(`${setName}:${name} introuvable`);
  const w = icon.width ?? data.width ?? 16;
  const h = icon.height ?? data.height ?? 16;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.left ?? 0} ${icon.top ?? 0} ${w} ${h}">${icon.body}</svg>`;
}

async function fromCommons(file) {
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&titles=${encodeURIComponent('File:' + file)}`;
  const page = Object.values(JSON.parse(await get(api)).query.pages)[0];
  const info = page.imageinfo?.[0];
  if (!info) throw new Error(`commons:${file} introuvable`);
  const meta = info.extmetadata ?? {};
  return {
    svg: await get(info.url),
    license: meta.LicenseShortName?.value ?? 'voir la page Commons',
    credit: `Wikimedia Commons, ${page.title}`,
    page: info.descriptionurl,
  };
}

/** Logo matriciel (PNG/JPEG) de Commons : vignette de 256 px intégrée dans un SVG. */
async function fromCommonsImage(file) {
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=256&titles=${encodeURIComponent('File:' + file)}`;
  const page = Object.values(JSON.parse(await get(api)).query.pages)[0];
  const info = page.imageinfo?.[0];
  if (!info) throw new Error(`commonsimg:${file} introuvable`);
  const mime = info.mime === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  // thumb.wikimedia.org n'est pas toujours joignable : les mêmes vignettes sont servies par upload.wikimedia.org.
  const bytes = await get((info.thumburl ?? info.url).replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/'), false);
  const w = info.thumbwidth ?? info.width;
  const h = info.thumbheight ?? info.height;
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" href="data:${mime};base64,${bytes.toString('base64')}"/></svg>`,
    license: info.extmetadata?.LicenseShortName?.value ?? 'voir la page Commons',
    credit: `Wikimedia Commons, ${page.title}`,
    page: info.descriptionurl,
  };
}

async function fromPng(url) {
  const png = await get(url, false);
  // Dimensions lues dans l'en-tête PNG (bloc IHDR : largeur puis hauteur, octets 16 à 23).
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" href="data:image/png;base64,${png.toString('base64')}"/></svg>`;
}

/** Logos affichés à 64 px au plus : une image intégrée plus grande que 128 px (écran 2x) ne fait qu'alourdir la page. */
const MAX_RASTER = 128;
async function shrinkRaster(svg) {
  const match = svg.match(/data:image\/(?:png|jpeg);base64,([A-Za-z0-9+/=]+)/);
  if (!match) return svg;
  const input = Buffer.from(match[1], 'base64');
  // Logo recadré : seule la partie visible doit tenir dans la limite, sinon le symbole devient flou.
  const side = (re) => Math.max(...svg.match(re).slice(1).map(Number));
  const max = Math.round((MAX_RASTER * side(/<image\b[^>]*?width="([\d.]+)"[^>]*?height="([\d.]+)"/)) / side(/viewBox="\S+ \S+ (\S+) (\S+)"/));
  const small = await sharp(input).resize(max, max, { fit: 'inside', withoutEnlargement: true }).png({ palette: true, effort: 10 }).toBuffer();
  // Le viewBox et la taille de <image> ne changent pas : seule l'image source est plus légère.
  return small.length < input.length ? svg.replace(match[0], `data:image/png;base64,${small.toString('base64')}`) : svg;
}

/** Crédits déjà écrits : relancer un seul logo met à jour sa ligne sans perdre les autres. */
async function readCredits() {
  const text = await readFile(new URL('CREDITS.md', OUT), 'utf8').catch(() => '');
  return new Map([...text.matchAll(/^\| ([a-z0-9-]+) \|.*$/gm)].map((m) => [m[1], m[0]]));
}

function clean(id, svg) {
  const { data } = optimize(svg, {
    multipass: true,
    plugins: [
      'preset-default',
      { name: 'inlineStyles', params: { onlyMatchedOnce: false } },
      'convertStyleToAttrs',
      maskTypeToAttribute,
      dropHarmlessStyles,
      'removeStyleElement',
      'removeScripts',
      'removeDimensions',
      { name: 'removeAttrs', params: { attrs: ['on.*', 'class', 'data-.*'] } },
      { name: 'prefixIds', params: { prefix: `logo-${id}` } },
    ],
  });
  const problems = [];
  if (/<script/i.test(data)) problems.push('script');
  if (/\son[a-z]+=/i.test(data)) problems.push('gestionnaire d’événement');
  if (/\sstyle=|<style/i.test(data)) problems.push('style (bloqué par la CSP)');
  if (/(href|src)="(?!#|data:image\/(png|jpeg);base64,)/i.test(data)) problems.push('référence externe');
  if (!/viewBox=/.test(data)) problems.push('viewBox absent');
  if (problems.length) throw new Error(`${id} : ${problems.join(', ')}`);
  return data;
}

await mkdir(OUT, { recursive: true });
const credits = await readCredits();
const failures = [];
for (const [id, from] of Object.entries(manifest)) {
  if (only.length && !only.includes(id)) continue;
  // « source|viewBox=x y w h » : recadre le logo (ex. garder le symbole d'un logo avec texte).
  const [source, crop] = from.split('|viewBox=');
  const [kind, ...rest] = source.split(':');
  const ref = rest.join(':');
  try {
    let svg, license, credit, page;
    if (kind === 'logos' || kind === 'selfhst') {
      svg = fromIconify(kind, ref);
      ({ license, credit } = sets[kind]);
      page = kind === 'logos' ? 'https://github.com/gilbarbara/logos' : 'https://selfh.st/icons/';
    } else if (kind === 'commons') {
      ({ svg, license, credit, page } = await fromCommons(ref));
      await sleep(8000);
    } else if (kind === 'commonsimg') {
      ({ svg, license, credit, page } = await fromCommonsImage(ref));
      await sleep(8000);
    } else if (kind === 'url') {
      svg = await get(ref);
      license = 'logo officiel publié sur le site de la marque';
      credit = new URL(ref).host;
      page = ref;
    } else if (kind === 'simpleicons') {
      // Logo officiel monochrome, dans la couleur de la marque (Simple Icons, CC0).
      const icon = require('simple-icons')[`si${ref.charAt(0).toUpperCase()}${ref.slice(1)}`];
      if (!icon) throw new Error(`simpleicons:${ref} introuvable`);
      svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${icon.hex}" d="${icon.path}"/></svg>`;
      license = 'CC0 1.0';
      credit = 'Simple Icons';
      page = 'https://simpleicons.org/';
    } else if (kind === 'drawn') {
      // Dessin original de Gafout (quand aucune source libre n'est disponible), versionné dans le dépôt.
      svg = await readFile(new URL(`drawn/${ref}.svg`, import.meta.url), 'utf8');
      license = 'dessin original de Gafout (AGPL-3.0, comme le code), d’après l’icône de la marque';
      credit = 'Gafout';
      page = `scripts/logos/drawn/${ref}.svg`;
    } else if (kind === 'png') {
      svg = await fromPng(ref);
      license = 'icône officielle de l’application';
      credit = new URL(ref).host;
      page = ref;
    } else throw new Error(`source inconnue : ${from}`);
    if (crop) {
      // Recadrage : remplace le viewBox, ou l'ajoute (et retire largeur/hauteur fixes) s'il n'y en a pas.
      svg = /viewBox="/.test(svg)
        ? svg.replace(/viewBox="[^"]*"/, `viewBox="${crop}"`)
        : String(svg).replace(/<svg\b([^>]*?)\s(?:width|height)="[^"]*"\s(?:width|height)="[^"]*"/, '<svg$1').replace(/<svg\b/, `<svg viewBox="${crop}"`);
    }
    await writeFile(new URL(`${id}.svg`, OUT), await shrinkRaster(clean(id, svg)));
    credits.set(id, `| ${id} | ${credit} | ${license} | ${page} |`);
    console.log(`✓ ${id} | ${credit} | ${license} | ${page}`);
  } catch (e) {
    failures.push(`${id} (${from}) : ${e.message}`);
    console.log(`✗ ${id} : ${e.message}`);
  }
}
// Un logo retiré du manifeste perd son crédit ; l'ordre suit le manifeste.
const rows = Object.keys(manifest).flatMap((id) => credits.get(id) ?? []);
await writeFile(
  new URL('CREDITS.md', OUT),
  `# Logos\n\nLes marques et logos appartiennent à leurs propriétaires ; ils servent ici à identifier les services cités.\n\n| Logo | Source | Licence | Lien |\n|---|---|---|---|\n${rows.join('\n')}\n`,
);
if (failures.length) {
  console.log(`\n${failures.length} échec(s) :\n${failures.join('\n')}`);
  process.exitCode = 1;
}
