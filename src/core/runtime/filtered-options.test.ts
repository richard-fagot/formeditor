import { describe, expect, it } from 'vitest';
import type { ChoiceEntry, SingleChoiceQuestion } from '../model';
import { choiceOptions, dynamicSources } from './index';

const amicales = [
  { ud: 'UDSP 31', amicale: 'Amicale de Toulouse', code: 't' },
  { ud: 'UDSP 32', amicale: 'Amicale d’Auch', code: 'a' },
  { ud: 'UDSP 31', amicale: 'Amicale de Muret', code: 'm' },
];
const q = (options: ChoiceEntry[]): SingleChoiceQuestion => ({ id: 'q', key: 'amicale', label: { fr: 'Amicale' }, type: 'single', options });
const ctx = (ud: string, extra: Record<string, unknown> = {}) => ({ ...extra, sys: { ud, amicales } });
const values = (question: SingleChoiceQuestion, c: Record<string, unknown>) => choiceOptions(question, c).map((o) => o.value);
const filtered = q([{ from: 'sys.amicales[ud = sys.ud]', label: 'amicale', value: 'amicale' }]);

describe('EVO-031 : options d’une entrée dynamique filtrée', () => {
  it('EVO-031-001 — seuls les éléments pour lesquels le filtre vaut vrai, dans l’ordre de la source', () => {
    expect(values(filtered, ctx('UDSP 31'))).toEqual(['Amicale de Toulouse', 'Amicale de Muret']);
    expect(values(filtered, ctx('UDSP 32'))).toEqual(['Amicale d’Auch']);
  });

  it('EVO-031-002 — aucun élément retenu : aucune option, sans erreur', () => {
    expect(values(filtered, ctx('UDSP 99'))).toEqual([]);
    const withStatic = q([{ from: 'sys.amicales[ud = sys.ud]', label: 'amicale' }, { value: 'x', label: { fr: 'X' } }]);
    expect(values(withStatic, ctx('UDSP 99'))).toEqual(['x']);
  });

  it('EVO-031-003 — « Libellé affiché » et « Valeur retenue » évalués sur chaque élément retenu', () => {
    const e = q([{ from: 'sys.amicales[ud = sys.ud]', label: "amicale & ' (' & ud & ')'", value: 'code' }]);
    expect(choiceOptions(e, ctx('UDSP 31')).map((o) => [o.value, o.label])).toEqual([
      ['t', 'Amicale de Toulouse (UDSP 31)'], ['m', 'Amicale de Muret (UDSP 31)'],
    ]);
  });

  it('EVO-031-004 — condition d’affichage fausse : aucun élément, quel que soit le filtre', () => {
    const e = q([{ from: 'sys.amicales[ud = sys.ud]', value: 'code', when: "beneficiaire = 'amicale'" }]);
    expect(values(e, ctx('UDSP 31', { beneficiaire: 'moi' }))).toEqual([]);
    expect(values(e, ctx('UDSP 31', { beneficiaire: 'amicale' }))).toEqual(['t', 'm']);
  });

  it('EVO-031-007 — `$$.<clé>` dans le filtre lit la réponse à la question', () => {
    const e = q([{ from: 'sys.amicales[ud = $$.ud_choisie]', value: 'code' }]);
    expect(values(e, ctx('UDSP 31', { ud_choisie: 'UDSP 32' }))).toEqual(['a']);
  });

  it('EVO-031-008 — réponse ou variable système citée par le filtre changée : options recalculées', () => {
    const e = q([{ from: 'sys.amicales[ud = $$.ud_choisie or ud = sys.ud]', value: 'code' }]);
    expect(values(e, ctx('UDSP 32', { ud_choisie: 'x' }))).toEqual(['a']);
    expect(values(e, ctx('UDSP 32', { ud_choisie: 'UDSP 31' }))).toEqual(['t', 'a', 'm']);
    expect(values(e, ctx('UDSP 99', { ud_choisie: 'UDSP 31' }))).toEqual(['t', 'm']);
  });

  it('EVO-031-037 — entrée dynamique sans filtre : toutes les options, comme avant', () => {
    expect(values(q([{ from: 'sys.amicales', value: 'code' }]), ctx('UDSP 31'))).toEqual(['t', 'a', 'm']);
    expect(values(q([{ from: 'sys.liste' }]), { sys: { liste: ['A', 'B'] } })).toEqual(['A', 'B']);
  });

  it('EVO-031-034 — débogage : source de chaque entrée dynamique et nombre d’éléments retenus', () => {
    const e = q([{ from: 'sys.amicales[ud = sys.ud]' }, { group: { fr: 'G' }, options: [{ from: 'sys.amicales' }] }]);
    expect(dynamicSources(e, ctx('UDSP 31'))).toEqual([{ from: 'sys.amicales[ud = sys.ud]', count: 2 }, { from: 'sys.amicales', count: 3 }]);
    expect(dynamicSources(e, ctx('UDSP 99'))[0]!.count).toBe(0);
    const s = { id: 's', key: 's', label: { fr: 'S' }, type: 'structure' as const, fields: [{ ...e, id: 'f', key: 'f' }] };
    expect(dynamicSources(s, ctx('UDSP 32'))).toEqual([{ from: 'sys.amicales[ud = sys.ud]', count: 1 }, { from: 'sys.amicales', count: 3 }]);
  });
});
