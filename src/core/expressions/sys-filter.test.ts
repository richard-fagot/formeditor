import { describe, expect, it } from 'vitest';
import { evaluate, extractReferences, filterReferences, renameReference, sourcePath } from './index';

const ctx = {
  ud: 'racine',
  beneficiaire: 'amicale',
  sys: {
    ud: 'UDSP 31',
    amicales: [
      { ud: 'UDSP 31', amicale: 'A31' },
      { ud: 'UDSP 32', amicale: 'A32' },
      { ud: 'UDSP 31', amicale: 'B31', sys: { ud: 'UDSP 32' } },
    ],
  },
};

describe('EVO-031 : références dans un filtre', () => {
  it('EVO-031-005 — un nom nu du filtre désigne un champ de l’élément', () => {
    expect(evaluate("sys.amicales[ud = 'UDSP 32'].amicale", ctx)).toBe('A32');
  });

  it('EVO-031-006 — `sys.<nom>` dans un filtre désigne la variable système, pas un champ `sys` de l’élément', () => {
    expect(evaluate('sys.amicales[ud = sys.ud].amicale', ctx)).toEqual(['A31', 'B31']);
    expect(evaluate('(sys.amicales)[ud = sys.ud].amicale', ctx)).toEqual(['A31', 'B31']);
    // Hors filtre : inchangé.
    expect(evaluate('sys.ud', ctx)).toBe('UDSP 31');
    expect(evaluate("sys.ud = 'UDSP 31'", ctx)).toBe(true);
    // Références : `sys.ud` est un chemin racine, jamais prolongé par le chemin filtré.
    expect(extractReferences('sys.amicales[ud = sys.ud]')).toEqual([['sys', 'amicales'], ['sys', 'amicales', 'ud'], ['sys', 'ud']]);
    expect(filterReferences('sys.amicales[ud = sys.ud]')).toEqual([{ path: ['sys', 'amicales', 'ud'], name: 'ud', base: ['sys', 'amicales'] }]);
    expect(renameReference('sys.amicales[ud = sys.ud]', ['sys', 'ud'], 'udsp')).toBe('sys.amicales[ud = sys.udsp]');
  });

  it('EVO-031-007 — `$$.<clé>` dans un filtre désigne la réponse à la question', () => {
    expect(evaluate("sys.amicales[$$.beneficiaire = 'amicale' and ud = sys.ud].amicale", ctx)).toEqual(['A31', 'B31']);
    expect(evaluate('sys.amicales[ud = $$.ud]', ctx)).toBeUndefined();
  });

  it('source d’une entrée dynamique : chemin de tête, filtre retiré', () => {
    expect(sourcePath('sys.amicales[ud = sys.ud]')).toEqual(['sys', 'amicales']);
    expect(sourcePath('victimes')).toEqual(['victimes']);
    expect(sourcePath('$count(victimes)')).toBeUndefined();
    expect(sourcePath('sys.amicales[')).toBeUndefined();
  });
});
