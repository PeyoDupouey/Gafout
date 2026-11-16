import type { BilanCategory, BilanItem } from '../../lib/bilan/catalog';
import { useRef } from 'preact/hooks';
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

function Tile({ item, checked, onChange, small = false }: { item: BilanItem; checked: boolean; onChange: (on: boolean) => void; small?: boolean }) {
  return (
    <label class={`tile${small ? ' tile--small' : ''}${checked ? ' tile--checked' : ''}`}>
      <input type="checkbox" class="tile__input" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      <LogoTile logo={item.logo} initials={item.initials} size={small ? 32 : 40} />
      <span class="tile__name">{item.name}</span>
      <span class="tile__check" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 20 20">
          <path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
    </label>
  );
}

export function InventoryStep({ catalog, inventory, onService, onAlternative, onDone, onRestore, message }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const services = Object.keys(inventory.entries).length;
  const alternatives = Object.keys(inventory.alternatives).length;
  return (
    <div class="inventory">
      <header class="inventory__intro">
        <h1 tabIndex={-1}>Fais ton inventaire</h1>
        <p class="intro">
          Coche les services que tu utilises, usage par usage. Tu utilises déjà une alternative ? Coche-la aussi : elle
          compte dans ton score. Tout reste sur ton appareil.
        </p>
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
        {catalog.map((category) => {
          const usedAlternatives = category.alternatives.filter((a) => inventory.alternatives[a.id]).length;
          return (
            <section class="usage-card" key={category.id} aria-labelledby={`usage-${category.id}`}>
              <div class="usage-card__head">
                <UsageIcon name={category.icon} size={40} />
                <h2 id={`usage-${category.id}`}>{category.label}</h2>
              </div>
              <fieldset class="usage-card__group">
                <legend class="label">Ce que tu utilises</legend>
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
                        <Tile key={a.id} item={a} small checked={Boolean(inventory.alternatives[a.id])} onChange={(on) => onAlternative(a.id, on)} />
                      ))}
                    </div>
                  </fieldset>
                </details>
              )}
            </section>
          );
        })}
      </div>

      <div class="inventory__footer">
        <p class="label" aria-live="polite">
          {services + alternatives === 0
            ? 'Rien de coché pour le moment.'
            : `${services} service${services > 1 ? 's' : ''} GAFAM et ${alternatives} alternative${alternatives > 1 ? 's' : ''} cochés.`}
        </p>
        <button type="button" class="btn btn--primary" onClick={onDone}>
          Voir mon bilan
        </button>
      </div>
    </div>
  );
}
