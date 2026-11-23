import { describe, expect, it } from 'vitest';
import alternatives from '../../src/data/alternatives.json';
import services from '../../src/data/services.json';
import { serviceSchema } from '../../src/lib/core/schema';
import { orderForService } from '../../src/lib/alternatives/closest';

type Closest = { id: string; reason: string }[];
const svc = (id: string) => services.find((s) => s.id === id) as { id: string; category: string; closest?: Closest };

describe('« Le plus proche » (réseaux sociaux)', () => {
  it('chaque correspondance pointe vers une alternative existante du même usage', () => {
    for (const s of services as { id: string; category: string; closest?: Closest }[]) {
      expect(() => serviceSchema.parse(s), s.id).not.toThrow();
      for (const c of s.closest ?? []) {
        const alt = alternatives.find((a) => a.id === c.id);
        expect(alt, `${s.id} → ${c.id}`).toBeTruthy();
        expect(alt!.categories, `${s.id} → ${c.id}`).toContain(s.category);
      }
    }
  });

  it('X → Bluesky, Reddit → Lemmy, TikTok → Loops, Pinterest → Pinry', () => {
    expect(svc('x').closest?.[0]?.id).toBe('bluesky');
    expect(svc('reddit').closest?.[0]?.id).toBe('lemmy');
    expect(svc('tiktok').closest?.[0]?.id).toBe('loops');
    expect(svc('pinterest').closest?.[0]?.id).toBe('pinry');
  });

  it('place les plus proches en tête, dans leur ordre, puis le reste par ordre alphabétique', () => {
    const alts = [{ name: 'Zeta', id: 'z' }, { name: 'Alpha', id: 'a' }, { name: 'Mastodon', id: 'mastodon' }, { name: 'Bluesky', id: 'bluesky' }];
    const ordered = orderForService(alts, [{ id: 'bluesky', reason: 'x' }, { id: 'mastodon', reason: 'y' }]);
    expect(ordered.map((a) => a.id)).toEqual(['bluesky', 'mastodon', 'a', 'z']);
    expect(orderForService(alts, undefined).map((a) => a.id)).toEqual(['a', 'bluesky', 'mastodon', 'z']);
  });
});
