import type { BilanCategory } from '../../lib/bilan/catalog';
import type { Inventory, ServiceId } from '../../lib/core/types';
import { choiceOf, type InventoryChoice } from '../../lib/sources/manual';

interface Props {
  catalog: BilanCategory[];
  inventory: Inventory;
  onChoose: (id: ServiceId, choice: InventoryChoice) => void;
  onDone: () => void;
}

const OPTIONS: { value: InventoryChoice; label: string }[] = [
  { value: 'uses', label: "Je l'utilise" },
  { value: 'left', label: "Je l'ai déjà quitté" },
  { value: null, label: "Je ne l'utilise pas" },
];

export function InventoryStep({ catalog, inventory, onChoose, onDone }: Props) {
  const count = Object.keys(inventory.entries).length;
  return (
    <div class="inventory">
      <header class="inventory__intro">
        <h1 tabIndex={-1}>Fais ton inventaire</h1>
        <p class="intro">
          Pour chaque service, dis-nous si tu l'utilises. Tout reste sur ton appareil, et tu pourras
          changer d'avis à tout moment.
        </p>
      </header>

      <div class="inventory__categories">
      {catalog.map((category) => (
        <section class="inventory__category" key={category.id} aria-labelledby={`cat-${category.id}`}>
          <h2 id={`cat-${category.id}`} class="inventory__category-title">{category.label}</h2>
          <div class="inventory__grid">
            {category.services.map((service) => {
              const current = choiceOf(inventory, service.id);
              return (
                <fieldset class={`choice-card choice-card--${current ?? 'none'}`} key={service.id}>
                  <legend class="choice-card__name">{service.name}</legend>
                  <div class="choice-card__options">
                    {OPTIONS.map((option) => (
                      <label class="choice-option" key={option.label}>
                        <input
                          type="radio"
                          name={`choix-${service.id}`}
                          checked={current === option.value}
                          onChange={() => onChoose(service.id, option.value)}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </section>
      ))}
      </div>

      <div class="inventory__footer">
        <p class="label" aria-live="polite">
          {count === 0 ? 'Aucun service coché pour le moment.' : `${count} service${count > 1 ? 's' : ''} dans ton inventaire.`}
        </p>
        <button type="button" class="btn btn--primary" onClick={onDone}>
          Voir mon bilan
        </button>
      </div>
    </div>
  );
}
