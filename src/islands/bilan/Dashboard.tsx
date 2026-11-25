/**
 * Tableau de bord du bilan, sur une seule page (plus d'onglets) :
 * 1. le bilan en un coup d'œil, 2. la prochaine étape, 3. une carte par service qui réunit
 * tout (remplacer par, statut, alternatives, guide, pourquoi le quitter, RGPD), 4. les outils.
 * Liens internes dans la même page ; seuls les sites officiels s'ouvrent dans un nouvel onglet.
 */
import { useRef, useState } from 'preact/hooks';
import { scoreModel, type BilanCategory, type BilanItem } from '../../lib/bilan/catalog';
import { dependencyScore } from '../../lib/analysis/score';
import { migrationBoard } from '../../lib/bilan/progress';
import { nextStep } from '../../lib/bilan/next';
import { orderForService } from '../../lib/alternatives/closest';
import type { EntryStatus, Inventory } from '../../lib/core/types';
import type { GuideIndex } from '../../lib/guides';
import { LogoTile } from '../ui/Visual';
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
  onBackup: () => void;
  onRestore: (file: File) => void;
  onClear: () => void;
}

type Filter = 'all' | EntryStatus;

const STATUSES: { id: EntryStatus; label: string }[] = [
  { id: 'todo', label: 'À faire' },
  { id: 'in_progress', label: 'En cours' },
  { id: 'migrated', label: 'Migré' },
];
const ORDER: Record<EntryStatus, number> = {
  in_progress: 0,
  todo: 1,
  migrated: 2,
};
const EXTERNAL = {
  target: '_blank',
  rel: 'noopener noreferrer external',
} as const;

interface Row {
  service: BilanItem;
  category: BilanCategory;
  status: EntryStatus;
  target: BilanItem | null;
  guide: string | null;
}

export function Dashboard({ catalog, guides, inventory, message, onStatus, onTarget, onEdit, onBackup, onRestore, onClear }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [confirming, setConfirming] = useState(false);
  const restoreInput = useRef<HTMLInputElement>(null);

  const model = scoreModel(catalog);
  const score = dependencyScore(inventory, model);
  const board = migrationBoard(inventory, catalog);
  const next = nextStep(inventory, catalog);
  // La ligne de la prochaine étape est dépliée d'office ; les autres se déplient au clic.
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(next ? [next.service.id] : []));
  const toggle = (id: string, isOpen: boolean) =>
    setOpenIds((prev) => {
      if (prev.has(id) === isOpen) return prev;
      const copy = new Set(prev);
      if (isOpen) copy.add(id);
      else copy.delete(id);
      return copy;
    });
  const guideFor = (serviceId: string, targetId: string | undefined) => (targetId && guides[serviceId]?.find((g) => g.to === targetId)?.slug) || null;

  const rows: Row[] = catalog
    .flatMap((category) =>
      category.services.flatMap((service) => {
        const entry = inventory.entries[service.id];
        if (!entry) return [];
        const target = category.alternatives.find((a) => a.id === entry.target) ?? null;
        return [
          {
            service,
            category,
            status: entry.status,
            target,
            guide: guideFor(service.id, target?.id),
          },
        ];
      }),
    )
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.category.weight - a.category.weight);
  const counts: Record<Filter, number> = {
    all: rows.length,
    todo: rows.filter((r) => r.status === 'todo').length,
    in_progress: rows.filter((r) => r.status === 'in_progress').length,
    migrated: rows.filter((r) => r.status === 'migrated').length,
  };
  const visible = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const usedAlternatives = catalog
    .flatMap((c) => c.alternatives)
    .filter((a, i, all) => inventory.alternatives[a.id] && all.findIndex((x) => x.id === a.id) === i);
  const empty = rows.length === 0 && usedAlternatives.length === 0;
  const nextGuide = next ? guideFor(next.service.id, next.target?.id) : null;

  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'Tous' },
    { id: 'todo', label: 'À faire' },
    { id: 'in_progress', label: 'En cours' },
    { id: 'migrated', label: 'Migrés' },
  ];

  return (
    <div class="dashboard">
      <header class="dash-head">
        <div class="dash-head__title">
          <h1 tabIndex={-1}>
            Ton <span class="serif">bilan</span>
          </h1>
          <p class="eyebrow">Tes données restent sur ton appareil</p>
        </div>
        <button type="button" class="btn btn--secondary btn--compact" onClick={onEdit}>
          Modifier mon inventaire
        </button>
      </header>

      <ToastRegion message={message} />

      {empty ? (
        <div class="card dash-empty">
          <p>Ton inventaire est vide pour le moment. Coche les services que tu utilises pour obtenir ton bilan.</p>
          <button type="button" class="btn btn--primary" onClick={onEdit}>
            Faire mon inventaire
          </button>
        </div>
      ) : (
        <>
          <div class="dash-grid">
            <aside class="dash-side">
              <section class="overview" aria-labelledby="coup-doeil">
                <h2 id="coup-doeil" class="visually-hidden">
                  Ton bilan en un coup d’œil
                </h2>
                <div class="overview__score">
                  <p class="overview__label">Ta dépendance aux GAFAM</p>
                  <p class="overview__value num">{score === null ? '–' : `${score} %`}</p>
                  <div class="progress" role="progressbar" aria-label="Dépendance aux GAFAM" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score ?? 0}>
                    <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                      <rect class="progress__track" width="100" height="8" rx="4" />
                      <rect class="progress__bar" width={score ?? 0} height="8" rx="4" />
                    </svg>
                  </div>
                  <ul class="overview__stats">
                    <li class="stat stat--todo">
                      <span class="stat__value num">{counts.todo}</span>
                      <span class="stat__label">à faire</span>
                    </li>
                    <li class="stat stat--in-progress">
                      <span class="stat__value num">{counts.in_progress}</span>
                      <span class="stat__label">en cours</span>
                    </li>
                    <li class="stat stat--migrated">
                      <span class="stat__value num">{counts.migrated}</span>
                      <span class="stat__label">migré{counts.migrated > 1 ? 's' : ''}</span>
                    </li>
                    <li class="stat">
                      <span class="stat__value num">
                        {board.freed}/{board.total}
                      </span>
                      <span class="stat__label">usages libérés</span>
                    </li>
                  </ul>
                  <a class="link overview__how" href="/comment-on-calcule-ton-score">
                    Comment c’est calculé ?
                  </a>
                </div>
              </section>
              {next ? (
                <section class="next" aria-labelledby="prochaine-etape">
                  <div class="next__logos" aria-hidden="true">
                    <LogoTile logo={next.service.logo} initials={next.service.initials} size={48} />
                    <span class="move__arrow">→</span>
                    {next.target ? (
                      <LogoTile logo={next.target.logo} initials={next.target.initials} size={48} shape="round" />
                    ) : (
                      <span class="move__placeholder">?</span>
                    )}
                  </div>
                  <div class="next__text">
                    <h2 id="prochaine-etape" class="next__kicker">
                      Ta prochaine étape
                    </h2>
                    <p class="next__title">
                      {next.started && next.target ? `Termine : ${next.service.name} → ${next.target.name}` : `Remplacer ${next.service.name}`}
                    </p>
                    <p class="next__why">
                      {next.started
                        ? 'Tu l’as commencée : c’est le moment de la finir.'
                        : next.weight >= 3
                          ? `${next.category.label} pèse lourd dans ton score : c’est par là que tu gagnes le plus.`
                          : `C’est l’usage qui pèse le plus dans ton score parmi ceux qui restent.`}
                    </p>
                  </div>
                  <div class="next__actions">
                    {nextGuide ? (
                      <a class="btn btn--primary" href={`/guides/${nextGuide}`}>
                        Suivre le guide
                      </a>
                    ) : (
                      <a class="btn btn--primary" href={`/alternatives/${next.service.id}`}>
                        Voir les alternatives
                        <span class="visually-hidden"> à {next.service.name}</span>
                      </a>
                    )}
                  </div>
                </section>
              ) : (
                rows.length > 0 && (
                  <section class="next next--done" aria-labelledby="prochaine-etape">
                    <div class="next__text">
                      <h2 id="prochaine-etape" class="next__kicker">
                        Bravo !
                      </h2>
                      <p class="next__title">Tous tes services cochés sont migrés.</p>
                      <p class="next__why">Pense à demander la suppression de tes anciens comptes (bouton sur chaque carte).</p>
                    </div>
                  </section>
                )
              )}
            </aside>
            <div class="dash-main">
              {rows.length > 0 && (
                <section class="services" aria-labelledby="tes-services">
                  <div class="services__head">
                    <h2 id="tes-services">Tes migrations</h2>
                    <div class="filters" role="group" aria-label="Filtrer les services">
                      {FILTERS.map((f) => (
                        <button key={f.id} type="button" class="filter" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                          {f.label} <span class="num">{counts[f.id]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {visible.length === 0 ? (
                    <p class="services__empty">Aucun service dans cette catégorie.</p>
                  ) : (
                    <ul class="svc-list">
                      {visible.map((r) => (
                        <ServiceCard
                          key={r.service.id}
                          row={r}
                          onStatus={onStatus}
                          onTarget={onTarget}
                          open={openIds.has(r.service.id)}
                          onToggle={(o) => toggle(r.service.id, o)}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {usedAlternatives.length > 0 && (
                <section class="already" aria-labelledby="deja">
                  <h2 id="deja">Tu utilises déjà</h2>
                  <p class="label already__note">Bien joué : ces alternatives comptent dans ton score.</p>
                  <ul class="chips">
                    {usedAlternatives.map((a) => (
                      <li key={a.id}>
                        <a class="chip" href={a.url} {...EXTERNAL}>
                          <LogoTile logo={a.logo} initials={a.initials} size={28} shape="round" />
                          <span>{a.name}</span>
                          <span class="visually-hidden"> (site officiel)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </>
      )}

      <section class="tools" aria-labelledby="outils">
        <h2 id="outils">Tes outils</h2>
        <div class="cluster">
          <button type="button" class="btn btn--secondary btn--compact" onClick={onBackup} disabled={empty}>
            Sauvegarder dans un fichier
          </button>
          <button type="button" class="btn btn--secondary btn--compact" onClick={() => restoreInput.current?.click()}>
            Reprendre une sauvegarde
          </button>
          <button type="button" class="btn btn--secondary btn--compact btn--danger-text" onClick={() => setConfirming(true)}>
            Tout effacer
          </button>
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
        </div>
      </section>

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

const TONE: Record<EntryStatus, string> = {
  todo: 'todo',
  in_progress: 'in-progress',
  migrated: 'migrated',
};
const STATUS_LABEL: Record<EntryStatus, string> = {
  todo: 'À faire',
  in_progress: 'En cours',
  migrated: 'Migré',
};

/** Une carte par service : tout ce qu'il faut pour le remplacer, au même endroit. */
function ServiceCard({
  row: { service, category, status, target, guide },
  onStatus,
  onTarget,
  open,
  onToggle,
}: { row: Row; open: boolean; onToggle: (open: boolean) => void } & Pick<Props, 'onStatus' | 'onTarget'>) {
  return (
    <li class={`svc svc--${TONE[status]}`}>
      <details class="svc__details" open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
        <summary class="svc__summary">
          <span class="svc__logos" aria-hidden="true">
            <LogoTile logo={service.logo} initials={service.initials} size={32} />
            <span class="move__arrow">→</span>
            {target ? <LogoTile logo={target.logo} initials={target.initials} size={32} shape="round" /> : <span class="move__placeholder">?</span>}
          </span>
          <span class="svc__title">
            <h3 title={service.name}>
              {service.name}
              {target && <span class="svc__target"> → {target.name}</span>}
            </h3>
            <span class="svc__cat">{category.label}</span>
          </span>
          <span class={`pill pill--${TONE[status]}`}>{STATUS_LABEL[status]}</span>
          <span class="svc__chevron" aria-hidden="true" />
        </summary>
        <div class="svc__body">
          {category.alternatives.length > 0 ? (
            <div class="field svc__field">
              <label class="field__label" for={`cible-${service.id}`} title={`Remplacer ${service.name} par`}>
                Remplacer {service.name} par
              </label>
              <select
                id={`cible-${service.id}`}
                class="field__input field__input--compact"
                value={target?.id ?? ''}
                onChange={(e) => onTarget(service.id, e.currentTarget.value || null)}
              >
                <option value="">Pas encore choisi</option>
                {orderForService(category.alternatives, service.closest?.map((id) => ({ id, reason: '' }))).map((a) => (
                  <option key={a.id} value={a.id}>
                    {service.closest?.includes(a.id) ? `★ ${a.name} (le plus proche)` : a.name}
                    {a.reserved ? ' (avec réserves)' : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p class="label svc__none">Pas encore d’alternative vérifiée pour cet usage.</p>
          )}

          {target?.tradeoffs && (
            <div class="tradeoffs">
              <p class="tradeoffs__title">
                {target.name} par rapport à {service.name}
              </p>
              <ul class="tradeoffs__list tradeoffs__list--gains" aria-label="Ce que tu gagnes">
                {target.tradeoffs.gains.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              {target.tradeoffs.losses.length > 0 && (
                <ul class="tradeoffs__list tradeoffs__list--losses" aria-label="Ce que tu perds">
                  {target.tradeoffs.losses.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Parrainage : seulement APRÈS le choix de l'alternative, pour ne jamais influencer ce choix. */}
          {target?.referral && (
            <div class="referral">
              <p>
                <strong>Tu as choisi {target.name}.</strong> Si tu prends une offre payante, le lien de parrainage du
                porteur de Gafout te donne 20 $ de crédit Proton (et lui en donne autant). Ça ne change rien à nos fiches.{' '}
                <a class="link" href="/nos-criteres#parrainage">
                  Pourquoi ?
                </a>
              </p>
              <a class="btn btn--secondary btn--compact" href={target.referral} target="_blank" rel="noopener noreferrer external sponsored">
                Ouvrir {target.name} avec le parrainage
              </a>
            </div>
          )}

          <div class="segmented" role="radiogroup" aria-label={`Statut de ${service.name}`}>
            {STATUSES.map((s) => (
              <label key={s.id} class={`segmented__option segmented__option--${s.id}`}>
                <input type="radio" name={`statut-${service.id}`} checked={status === s.id} onChange={() => onStatus(service.id, s.id)} />
                <span>{s.label}</span>
              </label>
            ))}
          </div>

          <div class="svc__links">
            {status === 'migrated' ? (
              <a class="btn btn--soft" href={`/suppression-compte-rgpd?service=${service.id}`}>
                Supprimer mon compte {service.name}
              </a>
            ) : guide ? (
              <a class="btn btn--soft" href={`/guides/${guide}`}>
                Suivre le guide
                <span class="visually-hidden">
                  {' '}
                  {service.name} vers {target!.name}
                </span>
              </a>
            ) : (
              <a class="btn btn--soft" href={`/alternatives/${service.id}`}>
                Voir les alternatives
                <span class="visually-hidden"> à {service.name}</span>
              </a>
            )}
            <a class="link svc__why" href={`/alternatives/${service.id}#pourquoi`}>
              Pourquoi le quitter ?<span class="visually-hidden"> ({service.name})</span>
            </a>
          </div>
        </div>
      </details>
    </li>
  );
}
