/** Dessine le pack dans un canvas, avec les polices et les logos du site. Rien ne quitte le navigateur. */
import { EXIT_COLOR, EXIT_PATH, EXIT_VIEWBOX } from '../brand/exit-sign';
import { WORDMARK } from '../brand/wordmark';
import { packLayout, type Format, type PackItem, type packItems } from './pack';

export interface PackTexts {
  title: string;
  accent: string;
  replaces: (service: string) => string;
  cta: string;
}

const SANS = '"Instrument Sans", system-ui, sans-serif';
const SERIF = '"Instrument Serif", Georgia, serif';
const INK = '#17142b';
const SOFT = '#4a4663';
const BRAND = '#6a4cf5';

const cache = new Map<string, Promise<HTMLImageElement | null>>();
/** Un SVG sans largeur ni hauteur n'est pas dessiné par Firefox dans un canvas : on les ajoute depuis son viewBox. */
async function fetchLogo(src: string): Promise<HTMLImageElement | null> {
  try {
    const doc = new DOMParser().parseFromString(await (await fetch(src)).text(), 'image/svg+xml');
    const svg = doc.documentElement;
    const [, , w, h] = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
    if (w && h) {
      const k = 256 / Math.max(w, h);
      svg.setAttribute('width', String(w * k));
      svg.setAttribute('height', String(h * k));
    }
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(doc))}`;
    await img.decode();
    return img;
  } catch {
    return null; // logo illisible : on dessine les initiales
  }
}
const loadLogo = (src: string) => {
  if (!cache.has(src)) cache.set(src, fetchLogo(src));
  return cache.get(src)!;
};

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLogo(ctx: CanvasRenderingContext2D, item: PackItem, img: HTMLImageElement | null, x: number, cy: number, size: number) {
  if (img?.width && img.height) {
    const k = size / Math.max(img.width, img.height);
    ctx.drawImage(img, x + (size - img.width * k) / 2, cy - (img.height * k) / 2, img.width * k, img.height * k);
    return;
  }
  ctx.fillStyle = '#ede9ff';
  roundRect(ctx, x, cy - size / 2, size, size, size / 4);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `700 ${size * 0.42}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(item.initials, x + size / 2, cy + size * 0.15);
  ctx.textAlign = 'left';
}

function drawWordmark(ctx: CanvasRenderingContext2D, x: number, y: number, height: number) {
  const k = height / WORDMARK.height;
  const { letters, sign } = WORDMARK;
  const [vx, vy, vw] = EXIT_VIEWBOX.split(' ').map(Number) as [number, number, number];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = INK;
  ctx.fill(new Path2D(letters));
  ctx.translate(sign.x, sign.y);
  ctx.scale(sign.size / vw, sign.size / vw);
  ctx.translate(-vx, -vy);
  ctx.fillStyle = EXIT_COLOR;
  roundRect(ctx, vx, vy, vw, vw, 16);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fill(new Path2D(EXIT_PATH));
  ctx.restore();
}

/** `isCurrent` : si un autre choix est arrivé pendant le chargement des logos, on abandonne ce dessin. */
export async function drawPack(canvas: HTMLCanvasElement, items: ReturnType<typeof packItems>, format: Format, t: PackTexts, isCurrent: () => boolean): Promise<boolean> {
  const l = packLayout(items.length, format);
  const [logos] = await Promise.all([
    Promise.all(items.map(({ service, alt }) => Promise.all([service, alt].map((x) => (x.logo ? loadLogo(x.logo.src) : null))))),
    ...[`700 60px ${SANS}`, `500 24px ${SANS}`, `italic 400 66px ${SERIF}`].map((f) => document.fonts.load(f).catch(() => [])),
  ]);
  const ctx = canvas.getContext('2d');
  if (!ctx || !isCurrent()) return false;
  canvas.width = l.width;
  canvas.height = l.height;
  ctx.fillStyle = '#f4f3fa';
  ctx.fillRect(0, 0, l.width, l.height);

  ctx.fillStyle = INK;
  ctx.font = `700 68px ${SANS}`;
  const first = `${t.title} `;
  const firstWidth = ctx.measureText(first).width;
  ctx.fillText(first, l.pad, l.titleY);
  ctx.fillStyle = BRAND;
  ctx.font = `italic 400 76px ${SERIF}`;
  ctx.fillText(t.accent, l.pad + firstWidth, l.titleY);

  items.forEach(({ service, alt }, i) => {
    const { x, y, w, h } = l.cards[i]!;
    const [from, to] = logos[i]!;
    const cy = y + h / 2;
    const small = w < 600;
    ctx.save();
    ctx.shadowColor = 'rgb(23 20 43 / 0.08)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fff';
    roundRect(ctx, x, y, w, h, 28);
    ctx.fill();
    ctx.restore();

    const inner = x + (small ? 20 : 32);
    const fromSize = small ? 44 : 60;
    const toSize = small ? 60 : 80;
    // L'ancien service est estompé : c'est l'alternative qu'on montre.
    ctx.globalAlpha = 0.5;
    drawLogo(ctx, service, from ?? null, inner, cy, fromSize);
    ctx.globalAlpha = 1;
    const ax = inner + fromSize + (small ? 10 : 20);
    const aw = small ? 20 : 32;
    ctx.strokeStyle = BRAND;
    ctx.lineWidth = small ? 3 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, cy);
    ctx.lineTo(ax + aw, cy);
    ctx.moveTo(ax + aw - 8, cy - 8);
    ctx.lineTo(ax + aw, cy);
    ctx.lineTo(ax + aw - 8, cy + 8);
    ctx.stroke();
    const tx = ax + aw + (small ? 12 : 20);
    drawLogo(ctx, alt, to ?? null, tx, cy, toSize);

    const textX = tx + toSize + (small ? 16 : 28);
    const max = x + w - 20 - textX;
    ctx.fillStyle = INK;
    ctx.font = `700 ${small ? 28 : 40}px ${SANS}`;
    ctx.fillText(fit(ctx, alt.name, max), textX, cy - (small ? 1 : 2));
    ctx.fillStyle = SOFT;
    ctx.font = `500 ${small ? 20 : 26}px ${SANS}`;
    ctx.fillText(fit(ctx, t.replaces(service.name), max), textX, cy + (small ? 27 : 36));
  });

  const markHeight = 58;
  drawWordmark(ctx, l.pad, l.footerY - 42, markHeight);
  ctx.fillStyle = INK;
  ctx.font = `600 28px ${SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText(t.cta, l.width - l.pad, l.footerY);
  ctx.textAlign = 'left';
  return true;
}
