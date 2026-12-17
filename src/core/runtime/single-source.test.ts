import { describe, expect, it } from 'vitest';
import type { ChoiceEntry, SingleChoiceQuestion } from '../model';
import { choiceOptions } from './index';

// EVO-032 : une source à valeur unique donne une option (sa valeur telle quelle) ; vide : aucune.
const q = (options: ChoiceEntry[]): SingleChoiceQuestion => ({ id: 'q', key: 'proprietaire_bien', label: { fr: 'Propriétaire' }, type: 'single', options });
const opts = (from: string, ctx: Record<string, unknown>) => choiceOptions(q([{ from }]), ctx).map((o) => [o.value, o.label]);

describe('EVO-032 : options d’une source à valeur unique', () => {
  it('EVO-032-005 — valeur renseignée : une seule option, valeur et libellé identiques', () => {
    expect(opts('sys.ud', { sys: { ud: 'UDSP 31' } })).toEqual([['UDSP 31', 'UDSP 31']]);
    expect(opts('nom_amicale', { nom_amicale: 'Amicale de Muret' })).toEqual([['Amicale de Muret', 'Amicale de Muret']]);
    expect(opts('montant', { montant: 1200 })).toEqual([['1200', '1200']]);
    expect(opts('date_sinistre', { date_sinistre: '2026-12-01' })).toEqual([['2026-12-01', '2026-12-01']]);
  });

  it('EVO-032-006 — réponse choix unique : le libellé de l’option est la valeur choisie, non son libellé', () => {
    // Le contexte contient la valeur de l'option choisie (`amicale`), jamais son libellé (« Amicale »).
    expect(opts('responsable', { responsable: 'amicale' })).toEqual([['amicale', 'amicale']]);
  });

  it('EVO-032-007 — source vide, non renseignée ou « Ne sais pas » : aucune option', () => {
    expect(opts('nom_amicale', { nom_amicale: '' })).toEqual([]);
    expect(opts('nom_amicale', {})).toEqual([]);
    expect(opts('sys.ud', { sys: {} })).toEqual([]);
    // « Ne sais pas » sur un choix unique : réponse `null`, marqueur `responsable_nsp` (EVO-006).
    expect(opts('responsable', { responsable: null, responsable_group: 'NSP', responsable_nsp: true })).toEqual([]);
  });

  it('EVO-032-022 — réponse choix unique « Autre » : aucune option', () => {
    expect(opts('responsable', { responsable: 'other', responsable_other: 'Mairie' })).toEqual([]);
  });
});
