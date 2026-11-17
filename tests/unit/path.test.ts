import { describe, expect, it } from 'vitest';
import { publicPath } from '../../src/lib/seo/path';

describe('adresse publique des pages', () => {
  it('retire l’extension .html et garde l’accueil en /', () => {
    expect(publicPath('/alternatives/gmail.html')).toBe('/alternatives/gmail');
    expect(publicPath('/alternatives/gmail')).toBe('/alternatives/gmail');
    expect(publicPath('/index.html')).toBe('/');
    expect(publicPath('/')).toBe('/');
  });
});
