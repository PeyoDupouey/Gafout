import { useRef } from 'preact/hooks';
import type { BilanCategory, BilanItem } from '../../lib/bilan/catalog';
import type { Inventory } from '../../lib/core/types';
import { LogoTile, UsageIcon } from '../ui/Visual';
import { ToastRegion, type Toast } from './Toast';

interface Props {
  catalog: BilanCategory[];
  inventory: Inventory;
  onService: (id: string, on: boolean) => void;
  onAlternative: (id: string, on: boolean) => void;
  onDone: () => void;
  onRestore: (file: File) => void;
  message: Toast | null;
}

/** Une case à cocher en forme d'icône d'appli : logo, nom dessous, coche dans le coin. */
function Tile({ item, checked, onChange }: { item: BilanItem; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label class={`tile${checked ? ' tile--checked' : ''}`} title={item.name}>
      <input type="checkbox" class="tile__input" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      <LogoTile logo={item.logo} initials={item.initials} size={48} />
      <span class="tile__name">{item.name}</span>
      <span class="tile__check" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 20 20">
          <path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
    </label>
  );
}

function UsageCard({ category, inventory, onService, onAlternative }: { category: BilanCategory } & Pick<Props, 'inventory' | 'onService' | 'onAlternative'>) {
  const checkedServices = category.services.filter((s) => inventory.entries[s.id]).length;
  const usedAlternatives = category.alternatives.filter((a) => inventory.alternatives[a.id]).length;
  const count = checkedServices + usedAlternatives;
  return (
    <section class="usage-card" aria-labelledby={`usage-${category.id}`}>
      <div class="usage-card__head">
        <UsageIcon name={category.icon} size={32} />
        <h2 id={`usage-${category.id}`}>{category.label}</h2>
        {count > 0 && <span class="usage-card__count">{count} coché{count > 1 ? 's' : ''}</span>}
      </div>
      <fieldset class="usage-card__group">
        <legend class="visually-hidden">Ce que tu utilises pour {category.possessive}</legend>
        <div class="tiles">
          {category.services.map((s) => (
            <Tile key={s.id} item={s} checked={Boolean(inventory.entries[s.id])} onChange={(on) => onService(s.id, on)} />
          ))}
        </div>
      </fieldset>
      {category.alternatives.length > 0 && (
        <details class="usage-card__alts" open={usedAlternatives > 0}>
          <summary class="label">
            J’utilise déjà une alternative{usedAlternatives > 0 ? ` (${usedAlternatives})` : ''}
          </summary>
          <fieldset class="usage-card__group">
            <legend class="visually-hidden">Alternatives déjà utilisées pour {category.possessive}</legend>
            <div class="tiles">
              {category.alternatives.map((a) => (
                <Tile key={a.id} item={a} checked={Boolean(inventory.alternatives[a.id])} onChange={(on) => onAlternative(a.id, on)} />
              ))}
            </div>
          </fieldset>
        </details>
      )}
    </section>
  );
}

export function InventoryStep({ catalog, inventory, onService, onAlternative, onDone, onRestore, message }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const services = Object.keys(inventory.entries).length;
  const alternatives = Object.keys(inventory.alternatives).length;
  const primary = catalog.filter((c) => c.primary);
  const others = catalog.filter((c) => !c.primary);
  const othersUsed = others.some(
    (c) => c.services.some((s) => inventory.entries[s.id]) || c.alternatives.some((a) => inventory.alternatives[a.id]),
  );
  const cardProps = { inventory, onService, onAlternative };

  return (
    <div class="inventory">
      <header class="inventory__intro">
        <h1 tabIndex={-1}>
          Fais ton <span class="serif">inventaire</span>
        </h1>
        <p class="intro">Touche les services que tu utilises. Les plus courants d’abord, le reste est un peu plus bas. Tout reste sur ton appareil.</p>
        <p class="label inventory__restore">
          Tu as déjà une sauvegarde ?{' '}
          <button type="button" class="link link--button" onClick={() => file.current?.click()}>
            Reprendre mon bilan depuis un fichier
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            class="visually-hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              if (f) onRestore(f);
              e.currentTarget.value = '';
            }}
          />
        </p>
        <ToastRegion message={message} />
      </header>

      <div class="inventory__grid">
        {primary.map((c) => (
          <UsageCard key={c.id} category={c} {...cardProps} />
        ))}
      </div>

      {others.length > 0 && (
        <details class="inventory__more" open={othersUsed}>
          <summary>
            <span class="inventory__more-title">Autres usages ({others.length})</span>
            <span class="inventory__more-list">{others.map((c) => c.label).join(', ')}</span>
          </summary>
          <div class="inventory__grid">
            {others.map((c) => (
              <UsageCard key={c.id} category={c} {...cardProps} />
            ))}
          </div>
        </details>
      )}

      <div class="inventory__footer">
        <p class="label" aria-live="polite">
          {services + alternatives === 0
            ? 'Rien de coché pour l’instant.'
            : `${services + alternatives} coché${services + alternatives > 1 ? 's' : ''}`}
        </p>
        <button type="button" class="btn btn--primary" onClick={onDone}>
          Voir mon bilan
        </button>
      </div>
    </div>
  );
}
