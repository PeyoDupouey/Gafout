import { useRef, useState } from 'preact/hooks';
import { scoreModel, type BilanCategory, type BilanItem } from '../../lib/bilan/catalog';
import { categoryStates, dependencyScore } from '../../lib/analysis/score';
import { summarize } from '../../lib/analysis/summary';
import type { EntryStatus, Inventory } from '../../lib/core/types';
import { migrationBoard, type Move } from '../../lib/bilan/progress';
import type { GuideIndex } from '../../lib/guides';
import { LogoTile, UsageIcon } from '../ui/Visual';
import { ToastRegion, type Toast } from './Toast';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  catalog: BilanCategory[];
  guides: GuideIndex;
  inventory: Inventory;
  message: Toast | null;
  onStatus: (id: string, status: EntryStatus) => void;
  onTarget: (id: string, target: string | null) => void;
  onEdit: () => void;
  onExport: () => void;
  onBackup: () => void;
  onRestore: (file: File) => void;
  onClear: () => void;
}

type Tab = 'bilan' | 'migrations' | 'alternatives';

const TABS: { id: Tab; label: string }[] = [
  { id: 'bilan', label: 'Bilan' },
  { id: 'migrations', label: 'Migrations' },
  { id: 'alternatives', label: 'Alternatives' },
];
const STATUSES: { id: EntryStatus; label: string }[] = [
  { id: 'todo', label: 'À faire' },
  { id: 'in_progress', label: 'En cours' },
  { id: 'migrated', label: 'Migré' },
];
const EXT = 'noopener noreferrer external';
/** Les liens du bilan s'ouvrent dans un nouvel onglet : le tableau de bord reste ouvert. */
const NEW_TAB = { target: '_blank' } as const;

interface Row {
  service: BilanItem;
  category: BilanCategory;
  status: EntryStatus;
  target?: string;
}

export function Dashboard({ catalog, guides, inventory, message, onStatus, onTarget, onEdit, onExport, onBackup, onRestore, onClear }: Props) {
  const [tab, setTab] = useState<Tab>('bilan');
  const [confirming, setConfirming] = useState(false);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ bilan: null, migrations: null, alternatives: null });

  const model = scoreModel(catalog);
  const rows: Row[] = catalog.flatMap((category) =>
    category.services.flatMap((service) => {
      const entry = inventory.entries[service.id];
      return entry ? [{ service, category, status: entry.status, target: entry.target }] : [];
    }),
  );
  const summary = summarize(inventory, model);
  const score = dependencyScore(inventory, model);
  const states = categoryStates(inventory, model);
  const dependentCategories = catalog.filter((c) => states[c.id] === 'dependent');
  const board = migrationBoard(inventory, catalog);
  const restoreInput = useRef<HTMLInputElement>(null);

  /** Depuis le tableau de suivi : ouvre l'onglet Migrations sur le choix d'alternative du service. */
  function chooseFor(id: string) {
    setTab('migrations');
    requestAnimationFrame(() => document.getElementById(`cible-${id}`)?.focus());
  }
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

        <h1 tabIndex={-1} class="dashboard__title">Ton <span class="serif">bilan</span></h1>
        <ToastRegion message={message} />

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

          {board.total > 0 && (
            <section class="board" aria-labelledby="ton-suivi">
              <div class="board__head">
                <h2 id="ton-suivi">Ton suivi de migration</h2>
                <p class="label board__progress-text">
                  <span class="num">{board.freed}</span> usage{board.freed > 1 ? 's' : ''} libéré{board.freed > 1 ? 's' : ''} sur{' '}
                  <span class="num">{board.total}</span>
                </p>
              </div>
              <div class="progress progress--success" role="progressbar" aria-label="Usages libérés" aria-valuemin={0} aria-valuemax={board.total} aria-valuenow={board.freed}>
                <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                  <rect class="progress__track" width="100" height="8" rx="4" />
                  <rect class="progress__bar" width={(board.freed / board.total) * 100} height="8" rx="4" />
                </svg>
              </div>
              <p class="panel__lead">Tu peux avancer à ton rythme : tout est gardé dans ce navigateur, tu retrouveras ton suivi en revenant.</p>

              <div class="board__columns">
                <BoardColumn tone="migrated" title="C’est fait" moves={board.done} empty="Ta première migration apparaîtra ici." onChoose={chooseFor} guides={guides} />
                <BoardColumn tone="in-progress" title="En cours" moves={board.inProgress} empty="Choisis une alternative pour commencer." onChoose={chooseFor} guides={guides} />
                <BoardColumn tone="todo" title="À faire" moves={board.todo} empty="Plus rien à commencer, bravo !" onChoose={chooseFor} guides={guides} />
              </div>

              {board.remaining.length > 0 && (
                <div class="board__remaining">
                  <h3 class="label">Il te reste à libérer</h3>
                  <ul class="chips">
                    {board.remaining.map((c) => (
                      <li key={c.id}>
                        <a class="chip" href={c.alternativesUrl} {...NEW_TAB}>
                          <UsageIcon name={c.icon} size={28} />
                          <span>{c.label}</span>
                          <span class="visually-hidden"> : voir les alternatives</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </div>

        <div role="tabpanel" id="panneau-migrations" aria-labelledby="onglet-migrations" hidden={tab !== 'migrations'} class="panel">
          <h2>Tes migrations</h2>
          <p class="panel__lead">
            Pour chaque service, choisis l’alternative qui te tente, puis indique où tu en es. Ton suivi et ton score se mettent à jour tout de
            suite.
          </p>
          <ul class="migration-list">
            {rows.map(({ service, category, status, target }) => {
              const chosen = category.alternatives.find((a) => a.id === target) ?? null;
              return (
                <li key={service.id} class="migration-row">
                  <div class="migration-row__move">
                    <LogoTile logo={service.logo} initials={service.initials} size={40} />
                    <span class="move__arrow" aria-hidden="true">→</span>
                    {chosen ? (
                      <LogoTile logo={chosen.logo} initials={chosen.initials} size={40} shape="round" />
                    ) : (
                      <span class="move__placeholder" aria-hidden="true">?</span>
                    )}
                    <span class="migration-row__name">
                      <span class="migration-row__label" title={service.name}>{service.name}</span>
                      <span class="migration-row__meta">{category.label}</span>
                    </span>
                  </div>
                  <div class="migration-row__controls">
                    {category.alternatives.length > 0 ? (
                      <div class="field migration-row__field">
                        <label class="field__label" for={`cible-${service.id}`} title={`Remplacer ${service.name} par`}>
                          Remplacer {service.name} par
                        </label>
                        <select
                          id={`cible-${service.id}`}
                          class="field__input field__input--compact"
                          value={chosen?.id ?? ''}
                          onChange={(e) => onTarget(service.id, e.currentTarget.value || null)}
                        >
                          <option value="">Pas encore choisi</option>
                          {category.alternatives.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.reserved ? `${a.name} (avec réserves)` : a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <p class="label migration-row__meta">Pas encore d’alternative vérifiée pour cet usage.</p>
                    )}
                    <div class="segmented" role="radiogroup" aria-label={`Statut de ${service.name}`}>
                      {STATUSES.map((s) => (
                        <label key={s.id} class={`segmented__option segmented__option--${s.id}`}>
                          <input type="radio" name={`statut-${service.id}`} checked={status === s.id} onChange={() => onStatus(service.id, s.id)} />
                          <span>{s.label}</span>
                        </label>
                      ))}
                    </div>
                    <a class="btn btn--soft" href={category.alternativesUrl} {...NEW_TAB}>
                      Voir les alternatives<span class="visually-hidden"> à {service.name}</span>
                    </a>
                    {chosen && guides[service.id]?.some((g) => g.to === chosen.id) && (
                      <a class="link label" href={`/guides/${service.id}-vers-${chosen.id}`} {...NEW_TAB}>
                        Suivre le guide<span class="visually-hidden"> {service.name} vers {chosen.name}</span>
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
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
                  <a class="link alt-group__compare" href={c.alternativesUrl} {...NEW_TAB}>Comparer</a>
                </div>
                {c.note && <p class="alt-group__note">{c.note}</p>}
                {c.alternatives.length === 0 ? (
                  <p class="panel__lead">Pas encore d’alternative vérifiée pour cet usage.</p>
                ) : (
                  <ul class="chips">
                    {c.alternatives.map((a) => (
                      <li key={a.id}>
                        <a class="chip" href={a.url} target="_blank" rel={EXT}>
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
          <button type="button" class="btn btn--secondary btn--compact" onClick={onBackup} disabled={empty}>Sauvegarder dans un fichier</button>
          <button type="button" class="btn btn--secondary btn--compact" onClick={() => restoreInput.current?.click()}>Reprendre une sauvegarde</button>
          <input
            ref={restoreInput}
            type="file"
            accept="application/json,.json"
            class="visually-hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) onRestore(file);
              e.currentTarget.value = '';
            }}
          />
          <button type="button" class="btn btn--secondary btn--compact btn--danger-text" onClick={() => setConfirming(true)}>Tout effacer</button>
        </div>
      </div>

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

const TONE_LABEL = { migrated: 'Migré', 'in-progress': 'En cours', todo: 'À faire' } as const;

function BoardColumn({ tone, title, moves, empty, onChoose, guides }: { tone: keyof typeof TONE_LABEL; title: string; moves: Move[]; empty: string; onChoose: (id: string) => void; guides: GuideIndex }) {
  return (
    <section class={`board-col board-col--${tone}${moves.length === 0 ? ' board-col--empty' : ''}`} aria-label={`${title} (${moves.length})`}>
      <h3 class="board-col__title">
        <span class={`pill pill--${tone}`}>{title}</span>
        <span class="num board-col__count" aria-hidden="true">{moves.length}</span>
      </h3>
      {moves.length === 0 ? (
        <p class="label board-col__empty">{empty}</p>
      ) : (
        <ul class="board-col__list">
          {moves.map((m) => (
            <MoveCard key={m.service.id} move={m} onChoose={onChoose} guides={guides} />
          ))}
        </ul>
      )}
    </section>
  );
}

function MoveCard({ move: { service, category, target, status }, onChoose, guides }: { move: Move; onChoose: (id: string) => void; guides: GuideIndex }) {
  const guide = target ? guides[service.id]?.find((g) => g.to === target.id) : undefined;
  return (
    <li class="move">
      <div class="move__logos">
        <LogoTile logo={service.logo} initials={service.initials} size={32} />
        <span class="move__arrow" aria-hidden="true">→</span>
        {target ? <LogoTile logo={target.logo} initials={target.initials} size={32} shape="round" /> : <span class="move__placeholder move__placeholder--sm" aria-hidden="true">?</span>}
      </div>
      <p class="move__title" title={target ? `${service.name} → ${target.name}` : service.name}>
        {service.name}
        {target && (
          <>
            <span aria-hidden="true"> → </span>
            <span class="visually-hidden"> vers </span>
            {target.name}
          </>
        )}
      </p>
      <p class="move__meta">{category.label}</p>
      <div class="move__actions">
        {status === 'migrated' ? (
          <a class="link" href={`/suppression-compte-rgpd?service=${service.id}`} target="_blank">
            Demande de suppression RGPD<span class="visually-hidden"> pour {service.name}</span>
          </a>
        ) : (
          <>
          <a class="btn btn--soft" href={category.alternativesUrl} target="_blank">
            Voir les alternatives<span class="visually-hidden"> à {service.name}</span>
          </a>
          {guide && (
            <a class="link" href={`/guides/${guide.slug}`} target="_blank">
              Suivre le guide<span class="visually-hidden"> {service.name} vers {target!.name}</span>
            </a>
          )}
          <button type="button" class="link link--button" onClick={() => onChoose(service.id)}>
            {target ? 'Changer mon choix' : 'Indiquer mon choix'}
            <span class="visually-hidden"> pour {service.name}</span>
          </button>
          <a class="link move__why" href={`/alternatives/${service.id}#pourquoi`} target="_blank">
            Pourquoi le quitter ?<span class="visually-hidden"> ({service.name})</span>
          </a>
          </>
        )}
      </div>
    </li>
  );
}
