import { useRef, useState } from 'preact/hooks';
import { scoreModel, type BilanCategory, type BilanItem } from '../../lib/bilan/catalog';
import { categoryStates, dependencyScore } from '../../lib/analysis/score';
import { summarize } from '../../lib/analysis/summary';
import type { EntryStatus, Inventory } from '../../lib/core/types';
import { LogoTile, UsageIcon } from '../ui/Visual';
import { AssistantPanel } from './AssistantPanel';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  catalog: BilanCategory[];
  inventory: Inventory;
  message: string;
  onStatus: (id: string, status: EntryStatus) => void;
  onEdit: () => void;
  onExport: () => void;
  onClear: () => void;
}

type Tab = 'bilan' | 'migrations' | 'alternatives';
type Filter = 'all' | 'todo' | 'migrated';

const TABS: { id: Tab; label: string }[] = [
  { id: 'bilan', label: 'Bilan' },
  { id: 'migrations', label: 'Migrations' },
  { id: 'alternatives', label: 'Alternatives' },
];
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'todo', label: 'À faire' },
  { id: 'migrated', label: 'Migrés' },
];
const STATUSES: { id: EntryStatus; label: string }[] = [
  { id: 'todo', label: 'À faire' },
  { id: 'in_progress', label: 'En cours' },
  { id: 'migrated', label: 'Migré' },
];
const EXT = 'noopener noreferrer external';

interface Row {
  service: BilanItem;
  category: BilanCategory;
  status: EntryStatus;
}

export function Dashboard({ catalog, inventory, message, onStatus, onEdit, onExport, onClear }: Props) {
  const [tab, setTab] = useState<Tab>('bilan');
  const [filter, setFilter] = useState<Filter>('all');
  const [confirming, setConfirming] = useState(false);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ bilan: null, migrations: null, alternatives: null });

  const model = scoreModel(catalog);
  const rows: Row[] = catalog.flatMap((category) =>
    category.services.flatMap((service) => {
      const entry = inventory.entries[service.id];
      return entry ? [{ service, category, status: entry.status }] : [];
    }),
  );
  const summary = summarize(inventory, model);
  const score = dependencyScore(inventory, model);
  const states = categoryStates(inventory, model);
  const dependentCategories = catalog.filter((c) => states[c.id] === 'dependent');
  const empty = rows.length === 0 && summary.alternatives === 0;

  function onTabKey(event: KeyboardEvent, index: number) {
    const keys: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = TABS[(keys[event.key]! + TABS.length) % TABS.length]!;
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  }

  return (
    <div class="dashboard">
      <div class="dashboard__main">
        <div class="dashboard__header">
          <div class="tabs" role="tablist" aria-label="Sections du bilan">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                type="button"
                role="tab"
                id={`onglet-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`panneau-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                class="tabs__tab"
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onTabKey(e, i)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p class="eyebrow">Tes données restent sur ton appareil</p>
        </div>

        <h1 tabIndex={-1} class="dashboard__title">Ton bilan</h1>

        <div class="toast-region" role="status">
          {message && <span class="toast">{message}</span>}
        </div>

        {empty && (
          <div class="card empty">
            <p>Ton inventaire est vide pour le moment. Coche les services que tu utilises pour obtenir ton bilan.</p>
          </div>
        )}

        <div role="tabpanel" id="panneau-bilan" aria-labelledby="onglet-bilan" hidden={tab !== 'bilan'} class="panel">
          <ul class="summary">
            <SummaryCard label="Services GAFAM" value={String(summary.total)} />
            <SummaryCard label="À remplacer" value={String(summary.toReplace)} tone="brand" />
            <SummaryCard label="Déjà migrés" value={String(summary.migrated)} tone="success" />
            <li class="card card--sm lift summary-card">
              <p class="summary-card__label">Dépendance GAFAM</p>
              <p class="summary-card__value num">{score === null ? '–' : `${score} %`}</p>
              <div class="progress" role="progressbar" aria-label="Dépendance GAFAM" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score ?? 0}>
                <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                  <rect class="progress__track" width="100" height="8" rx="4" />
                  <rect class="progress__bar" width={score ?? 0} height="8" rx="4" />
                </svg>
              </div>
            </li>
          </ul>
          {summary.alternatives > 0 && (
            <p class="label dashboard__alts-note">
              Bravo : tu utilises déjà {summary.alternatives} alternative{summary.alternatives > 1 ? 's' : ''}, c’est compté dans ton score.
            </p>
          )}

          <section class="services" aria-labelledby="tes-services">
            <div class="services__head">
              <h2 id="tes-services">Tes services</h2>
              <div class="filters" role="group" aria-label="Filtrer les services">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" class="filter" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <ul class="service-list">
              {rows
                .filter(({ status }) => (filter === 'all' ? true : filter === 'migrated' ? status === 'migrated' : status !== 'migrated'))
                .map((row) => (
                  <ServiceRow key={row.service.id} {...row} />
                ))}
            </ul>
          </section>
        </div>

        <div role="tabpanel" id="panneau-migrations" aria-labelledby="onglet-migrations" hidden={tab !== 'migrations'} class="panel">
          <h2>Tes migrations</h2>
          <p class="panel__lead">Indique où tu en es pour chaque service : ton score se met à jour tout de suite.</p>
          <ul class="service-list">
            {rows.map(({ service, status }) => (
              <li key={service.id} class="migration-row">
                <span class="migration-row__name">
                  <LogoTile logo={service.logo} initials={service.initials} size={32} />
                  {service.name}
                </span>
                <div class="segmented" role="radiogroup" aria-label={`Statut de ${service.name}`}>
                  {STATUSES.map((s) => (
                    <label key={s.id} class={`segmented__option segmented__option--${s.id}`}>
                      <input type="radio" name={`statut-${service.id}`} checked={status === s.id} onChange={() => onStatus(service.id, s.id)} />
                      <span>{s.label}</span>
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div role="tabpanel" id="panneau-alternatives" aria-labelledby="onglet-alternatives" hidden={tab !== 'alternatives'} class="panel">
          <h2>Tes alternatives</h2>
          <p class="panel__lead">Pour chaque usage qui dépend encore des GAFAM, voici des alternatives. À toi de choisir celle qui te convient.</p>
          {dependentCategories.length === 0 && <p class="card card--sm">Aucun usage ne dépend des GAFAM dans ton inventaire. Bien joué !</p>}
          <ul class="alt-groups">
            {dependentCategories.map((c) => (
              <li key={c.id} class="card card--sm alt-group">
                <div class="alt-group__head">
                  <UsageIcon name={c.icon} size={40} />
                  <h3>{c.label}</h3>
                  <a class="link alt-group__compare" href={c.alternativesUrl}>Comparer</a>
                </div>
                {c.alternatives.length === 0 ? (
                  <p class="panel__lead">Pas encore d’alternative vérifiée pour cet usage.</p>
                ) : (
                  <ul class="chips">
                    {c.alternatives.map((a) => (
                      <li key={a.id}>
                        <a class="chip" href={a.url} rel={EXT}>
                          <LogoTile logo={a.logo} initials={a.initials} size={28} shape="round" />
                          <span>{a.name}</span>
                          <span class="visually-hidden"> (site officiel)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div class="dashboard__actions cluster">
          <button type="button" class="btn btn--secondary btn--compact" onClick={onEdit}>Modifier mon inventaire</button>
          <button type="button" class="btn btn--secondary btn--compact" onClick={onExport} disabled={empty}>Exporter en CSV</button>
          <button type="button" class="btn btn--secondary btn--compact btn--danger-text" onClick={() => setConfirming(true)}>Tout effacer</button>
        </div>
      </div>

      <AssistantPanel services={rows.map(({ service }) => ({ id: service.id, name: service.name }))} />

      <ConfirmDialog
        open={confirming}
        title="Effacer ton bilan ?"
        text="Ton inventaire et tes statuts seront supprimés de ce navigateur. Cette action est définitive."
        confirmLabel="Oui, tout effacer"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          onClear();
        }}
      />
    </div>
  );
}

function SummaryCard({ label, value, tone }: { label: string; value: string; tone?: 'brand' | 'success' }) {
  return (
    <li class="card card--sm lift summary-card">
      <p class="summary-card__label">{label}</p>
      <p class={`summary-card__value num${tone ? ` summary-card__value--${tone}` : ''}`}>{value}</p>
    </li>
  );
}

function ServiceRow({ service, category, status }: Row) {
  const count = category.alternatives.length;
  return (
    <li class="row service-row">
      <LogoTile logo={service.logo} initials={service.initials} size={40} />
      <div class="service-row__text">
        <span class="service-row__title">{service.name}</span>
        <span class="service-row__meta">
          {category.label}
          {count > 0 ? ` · ${count} alternative${count > 1 ? 's' : ''}` : ''}
        </span>
      </div>
      {status !== 'migrated' && count > 0 && (
        <span class="mini-logos" aria-hidden="true">
          {category.alternatives.slice(0, 4).map((a) => (
            <LogoTile key={a.id} logo={a.logo} initials={a.initials} size={24} />
          ))}
        </span>
      )}
      <div class="service-row__action">
        {status === 'migrated' ? (
          <>
            <span class="pill pill--migrated">Migré</span>
            <a class="link" href={`/suppression-compte-rgpd?service=${service.id}`}>Demande de suppression RGPD</a>
          </>
        ) : (
          <>
            {status === 'in_progress' && <span class="pill pill--in-progress">En cours</span>}
            <a class="link" href={category.alternativesUrl}>
              Voir les alternatives<span class="visually-hidden"> à {service.name}</span>
            </a>
          </>
        )}
      </div>
    </li>
  );
}
