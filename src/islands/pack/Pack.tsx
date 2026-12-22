/** « Mon pack » : on choisit ses remplacements (ou on reprend le bilan), l'image se dessine en direct, puis on la partage. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Lang } from '../../i18n/routes';
import { loadInventory } from '../../lib/storage/local';
import { MAX_PACK, choose, packFromInventory, packItems, type Format, type Pack as PackData, type PackCategory } from '../../lib/pack/pack';
import { drawPack } from '../../lib/pack/draw';
import { LogoTile, UsageIcon } from '../ui/Visual';

const FR = {
  choices: 'Tes applis',
  fromBilan: 'On a repris les migrations en cours ou terminées de ton bilan. Enlève ce que tu ne veux pas montrer.',
  none: 'Rien',
  insteadOf: (s: string) => `remplace ${s}`,
  see: (n: number) => `Voir mon image (${n} appli${n > 1 ? 's' : ''})`,
  insteadOfFor: (u: string) => `${u} : service quitté`,
  more: 'Autres usages',
  full: `${MAX_PACK} applis au maximum, pour que l’image reste lisible.`,
  image: 'Ton image',
  empty: 'Choisis une première appli : ton image apparaît ici.',
  formats: { square: 'Carré', story: 'Story' },
  formatLabel: 'Format de l’image',
  alt: (list: string) => `Mon pack sans GAFAM : ${list}.`,
  share: 'Partager',
  download: 'Télécharger l’image',
  failed: 'L’image n’a pas pu être créée dans ce navigateur. Une capture d’écran marche aussi.',
  file: 'mon-pack-gafout',
  shareText: 'Mon pack sans GAFAM. Fais le tien : https://gafout.com/mon-pack',
  texts: { title: 'Mon pack', accent: 'sans GAFAM', replaces: (s: string) => `remplace ${s}`, cta: 'Fais le tien : gafout.com/mon-pack' },
};
const EN: typeof FR = {
  choices: 'Your apps',
  fromBilan: 'We picked up the switches in progress or done from your check-up. Remove anything you would rather not show.',
  none: 'None',
  insteadOf: (s: string) => `replaces ${s}`,
  see: (n: number) => `See my image (${n} app${n > 1 ? 's' : ''})`,
  insteadOfFor: (u: string) => `${u}: service you left`,
  more: 'Other uses',
  full: `${MAX_PACK} apps at most, so the image stays readable.`,
  image: 'Your image',
  empty: 'Pick a first app: your image appears here.',
  formats: { square: 'Square', story: 'Story' },
  formatLabel: 'Image format',
  alt: (list: string) => `My pack without Big Tech: ${list}.`,
  share: 'Share',
  download: 'Download the image',
  failed: 'The image could not be created in this browser. A screenshot works too.',
  file: 'my-pack-gafout',
  shareText: 'My pack without Big Tech. Make yours: https://gafout.com/en/my-pack',
  texts: { title: 'My pack', accent: 'without Big Tech', replaces: (s: string) => `replaces ${s}`, cta: 'Make yours: gafout.com/en/my-pack' },
};

export default function Pack({ catalog, lang }: { catalog: PackCategory[]; lang: Lang }) {
  const t = lang === 'en' ? EN : FR;
  const [pack, setPack] = useState<PackData>({});
  const [fromBilan, setFromBilan] = useState(false);
  const [format, setFormat] = useState<Format>('square');
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef(0);

  useEffect(() => {
    const start = packFromInventory(catalog, loadInventory());
    if (Object.keys(start).length === 0) return;
    setPack(start);
    setFromBilan(true);
  }, []);

  const items = packItems(catalog, pack);
  // Le fichier est prêt avant le clic : Safari refuse le partage s'il faut d'abord attendre l'image.
  useEffect(() => {
    const mine = ++turn.current;
    setFile(null);
    setFailed(false);
    if (!canvas.current || items.length === 0) return;
    const isCurrent = () => mine === turn.current;
    drawPack(canvas.current, items, format, t.texts, isCurrent)
      .then((done) => {
        if (!done) return;
        canvas.current?.toBlob((blob) => {
          if (!isCurrent()) return;
          if (blob) setFile(new File([blob], `${t.file}.png`, { type: 'image/png' }));
          else setFailed(true);
        }, 'image/png');
      })
      .catch(() => isCurrent() && setFailed(true));
  }, [pack, format]);

  const canShare = file !== null && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  const share = () => {
    // L'annulation par la personne lève une erreur : rien à signaler.
    if (file) navigator.share({ files: [file], text: t.shareText }).catch(() => {});
  };
  const download = () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const full = items.length >= MAX_PACK;
  const row = (c: PackCategory) => {
    const mine = pack[c.id];
    const alt = c.alternatives.find((a) => a.id === mine?.alt);
    return (
      <li key={c.id} class="pack-row">
        {alt ? <LogoTile logo={alt.logo} initials={alt.initials} size={40} /> : <UsageIcon name={c.icon} size={40} />}
        <label class="pack-row__label" for={`pack-${c.id}`}>
          {c.label}
        </label>
        <div class="pack-row__fields">
          <select id={`pack-${c.id}`} class="field__input" value={mine?.alt ?? ''} disabled={full && !mine} onChange={(e) => setPack(choose(pack, catalog, c.id, { alt: e.currentTarget.value }))}>
            <option value="">{t.none}</option>
            {c.alternatives.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          {mine && c.services.length > 1 && (
              <select class="field__input pack-row__from" aria-label={t.insteadOfFor(c.label)} value={mine.service} onChange={(e) => setPack(choose(pack, catalog, c.id, { service: e.currentTarget.value }))}>
                {c.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t.insteadOf(s.name)}
                  </option>
                ))}
              </select>
          )}
        </div>
      </li>
    );
  };
  const others = catalog.filter((c) => !c.primary);

  return (
    <div class="pack">
      <section class="card pack-choices" aria-labelledby="pack-choix">
        <h2 id="pack-choix">{t.choices}</h2>
        {fromBilan && <p class="pack-note">{t.fromBilan}</p>}
        <ul>{catalog.filter((c) => c.primary).map(row)}</ul>
        <details open={fromBilan && others.some((c) => pack[c.id])}>
          <summary>{t.more}</summary>
          <ul>{others.map(row)}</ul>
        </details>
        <p class="pack-note" role="status">
          {full ? t.full : ''}
        </p>
        {items.length > 0 && (
          <a class="btn btn--secondary pack-see" href="#pack-image">
            {t.see(items.length)}
          </a>
        )}
      </section>

      <section class="pack-image" aria-labelledby="pack-image">
        <h2 id="pack-image">{t.image}</h2>
        {items.length === 0 && <p class="pack-empty">{t.empty}</p>}
        <div hidden={items.length === 0}>
          <canvas ref={canvas} width={1080} height={1080} class={`pack-canvas pack-canvas--${format}`} role="img" aria-label={t.alt(items.map((i) => `${i.service.name} → ${i.alt.name}`).join(', '))} />
          <div class="pack-formats" role="group" aria-label={t.formatLabel}>
            {(['square', 'story'] as const).map((f) => (
              <button key={f} type="button" class="pack-format" aria-pressed={format === f} onClick={() => setFormat(f)}>
                {t.formats[f]}
              </button>
            ))}
          </div>
          <div class="pack-actions">
            {canShare && (
              <button type="button" class="btn btn--primary" onClick={share}>
                {t.share}
              </button>
            )}
            <button type="button" class={`btn ${canShare ? 'btn--secondary' : 'btn--primary'}`} disabled={!file} onClick={download}>
              {t.download}
            </button>
          </div>
          {failed && <p role="alert">{t.failed}</p>}
        </div>
      </section>
    </div>
  );
}
