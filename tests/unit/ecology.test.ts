import { describe, expect, it } from 'vitest';
import alternatives from '../../src/data/alternatives.json';
import { alternativeSchema } from '../../src/lib/core/schema';
import { CERTIFIERS } from '../../src/lib/alternatives/ecology';

const domain = (u: string) => new URL(u).hostname.split('.').slice(-2).join('.');
const withBadge = alternatives.filter((a) => 'ecology' in a && a.ecology);

describe('badge « Engagement écologique »', () => {
  it('existe, et chaque badge explique l’engagement avec au moins une source', () => {
    expect(withBadge.length).toBeGreaterThanOrEqual(4);
    for (const a of withBadge) expect(() => alternativeSchema.parse(a), a.id).not.toThrow();
  });

  it('« certifié » exige une source chez l’organisme certificateur ; « déclaré » cite le site officiel', () => {
    for (const a of withBadge) {
      const eco = (a as { ecology: { level: string; sources: string[] } }).ecology;
      if (eco.level === 'certified') expect(eco.sources.some((s) => CERTIFIERS.includes(domain(s))), a.id).toBe(true);
      else expect(eco.sources.every((s) => domain(s) === domain(a.url)), a.id).toBe(true);
    }
  });

  it('Ecosia est certifiée (B Corp) même si elle reste « avec réserves »', () => {
    const ecosia = alternatives.find((a) => a.id === 'ecosia') as { ecology?: { level: string }; caveats?: unknown[] };
    expect(ecosia.ecology?.level).toBe('certified');
    expect(ecosia.caveats?.length).toBeGreaterThan(0);
  });

  it('refuse un badge sans source', () => {
    const base = alternatives.find((a) => a.id === 'tuta')!;
    expect(() => alternativeSchema.parse({ ...base, ecology: { level: 'declared', text: 'Serveurs alimentés en énergie verte.', sources: [] } })).toThrow();
  });
});
