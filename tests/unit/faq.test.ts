import { describe, expect, it } from 'vitest';
import { dataFaq } from '../../src/lib/alternatives/faq';

const alt = (name: string, pricing: 'free' | 'freemium' | 'paid' | null, jurisdiction: string | null) => ({ name, pricing, jurisdiction });

describe('FAQ calculée depuis les données', () => {
  it('liste les alternatives gratuites et européennes, par ordre alphabétique', () => {
    const faq = dataFaq('Gmail', [alt('Tuta', 'freemium', 'DE'), alt('Posteo', 'paid', 'DE'), alt('Proton Mail', 'freemium', 'CH'), alt('Mailo', 'freemium', 'FR')]);
    expect(faq[0]!.question).toBe('Existe-t-il une alternative gratuite à Gmail ?');
    expect(faq[0]!.answer).toContain('Mailo, Proton Mail et Tuta');
    expect(faq[0]!.answer).not.toContain('Posteo');
    expect(faq[1]!.question).toBe('Existe-t-il une alternative européenne à Gmail ?');
    expect(faq[1]!.answer).toContain('Mailo, Posteo et Tuta');
    expect(faq[1]!.answer).not.toContain('Proton'); // Suisse : hors Union européenne
  });
  it('répond honnêtement quand il n’y en a pas, et ignore les infos non vérifiées', () => {
    const faq = dataFaq('Amazon', [alt('Les Libraires', null, null)]);
    expect(faq[0]!.answer).toMatch(/^Pas parmi les alternatives vérifiées/);
    expect(faq[1]!.answer).toMatch(/^Pas parmi les alternatives vérifiées/);
  });
});
