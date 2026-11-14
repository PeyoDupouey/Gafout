import { useRef, useState } from 'preact/hooks';
import type { BilanService } from '../../lib/bilan/catalog';
import { dependencyScore } from '../../lib/analysis/score';
import { summarize } from '../../lib/analysis/summary';
import type { EntryStatus, Inventory, InventoryEntry, ServiceId } from '../../lib/core/types';
import { AssistantPanel } from './AssistantPanel';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  services: BilanService[];
  inventory: Inventory;
  message: string;
  onStatus: (id: ServiceId, status: EntryStatus) => void;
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

interface Row {
  service: BilanService;
  entry: InventoryEntry;
}

export function Dashboard({ services, inventory, message, onStatus, onEdit, onExport, onClear }: Props) {
  const [tab, setTab] = useState<Tab>('bilan');
  const [filter, setFilter] = useState<Filter>('all');
  const [confirming, setConfirming] = useState(false);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ bilan: null, migrations: null, alternatives: null });

  const rows: Row[] = services.flatMap((service) => {
    const entry = inventory.entries[service.id];
    return entry ? [{ service, entry }] : [];
  });
  const summary = summarize(inventory, services);
  const score = dependencyScore(inventory, services);

  // Onglets ARIA : flèches gauche/droite, Début, Fin.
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

        {rows.length === 0 && (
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
              <div
                class="progress"
                role="progressbar"
                aria-label="Dépendance GAFAM"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={score ?? 0}
              >
                <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                  <rect class="progress__track" width="100" height="8" rx="4" />
                  <rect class="progress__bar" width={score ?? 0} height="8" rx="4" />
                </svg>
              </div>
            </li>
          </ul>

          <section class="services" aria-labelledby="tes-services">
            <div class="services__head">
              <h2 id="tes-services">Tes services</h2>
              <div class="filters" role="group" aria-label="Filtrer les services">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    class="filter"
                    aria-pressed={filter === f.id}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <ul class="service-list">
              {rows
                .filter(({ entry }) =>
                  filter === 'all' ? true : filter === 'migrated' ? entry.status === 'migrated' : entry.status !== 'migrated',
                )
                .map(({ service, entry }) => (
                  <ServiceRow key={service.id} service={service} status={entry.status} />
                ))}
            </ul>
          </section>
        </div>

        <div role="tabpanel" id="panneau-migrations" aria-labelledby="onglet-migrations" hidden={tab !== 'migrations'} class="panel">
          <h2>Tes migrations</h2>
          <p class="panel__lead">Indique où tu en es pour chaque service : ton score se met à jour tout de suite.</p>
          <ul class="service-list">
            {rows.map(({ service, entry }) => (
              <li key={service.id} class="migration-row">
                <span class="migration-row__name">{service.name}</span>
                <div class="segmented" role="radiogroup" aria-label={`Statut de ${service.name}`}>
                  {STATUSES.map((s) => (
                    <label key={s.id} class="segmented__option">
                      <input
                        type="radio"
                        name={`statut-${service.id}`}
                        checked={entry.status === s.id}
                        onChange={() => onStatus(service.id, s.id)}
                      />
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
          <ul class="service-list">
            {rows
              .filter(({ entry }) => entry.status !== 'migrated')
              .map(({ service }) => (
                <li key={service.id} class="row alt-row">
                  <span>
                    <strong>{service.name}</strong>
                    {service.recommended ? ` : on te recommande ${service.recommended.name}` : ''}
                  </span>
                  <a class="link" href={service.alternativesUrl}>
                    Comparer les alternatives à {service.name}
                  </a>
                </li>
              ))}
          </ul>
        </div>

        <div class="dashboard__actions cluster">
          <button type="button" class="btn btn--secondary btn--compact" onClick={onEdit}>
            Modifier mon inventaire
          </button>
          <button type="button" class="btn btn--secondary btn--compact" onClick={onExport} disabled={rows.length === 0}>
            Exporter en CSV
          </button>
          <button type="button" class="btn btn--secondary btn--compact btn--danger-text" onClick={() => setConfirming(true)}>
            Tout effacer
          </button>
        </div>
      </div>

      <AssistantPanel />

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

function ServiceRow({ service, status }: { service: BilanService; status: EntryStatus }) {
  const title = service.recommended ? `${service.name} → ${service.recommended.name}` : service.name;
  const meta = [service.category, service.guide ? `environ ${service.guide.durationMinutes} min` : null].filter(Boolean).join(' · ');
  return (
    <li class="row service-row">
      <div class="service-row__text">
        <span class="service-row__title">{title}</span>
        <span class="service-row__meta">{meta}</span>
      </div>
      <div class="service-row__action">
        {status === 'migrated' ? (
          <>
            <span class="pill pill--migrated">Migré</span>
            <a class="link" href={`/suppression-compte-rgpd?service=${service.id}`}>
              Demande de suppression RGPD
            </a>
          </>
        ) : (
          <>
            {status === 'in_progress' && <span class="pill pill--in-progress">En cours</span>}
            {service.guide ? (
              <a class="link" href={service.guide.url}>
                {status === 'in_progress' ? 'Continuer le guide' : 'Commencer le guide'}
              </a>
            ) : (
              <a class="link" href={service.alternativesUrl}>
                Voir les alternatives
              </a>
            )}
          </>
        )}
      </div>
    </li>
  );
}
