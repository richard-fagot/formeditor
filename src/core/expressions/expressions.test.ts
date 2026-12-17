import { describe, expect, it } from 'vitest';
import {
  checkSyntax, evaluate, evaluateCondition, extractReferences, filterReferences, renameReference,
  interpolate, templateReferences, renameInTemplate, resolveLabel, formatValue,
} from './index';

const env = { today: '2026-10-10' };
const ctx = {
  type_sinistre: 'vol',
  canaux: ['email', 'telephone'],
  victimes: [{ prenom: 'Ana', hospitalise: true }, { prenom: 'Léo', hospitalise: false }],
  tiers: { nom: 'Dupont' },
  sys: { sinistres: [{ id: 'S1', nature: 'Vol' }], plafond: 5000 },
};

describe('évaluation', () => {
  it('évalue égalités, contient, dénombrement, filtres, sous-champs', () => {
    expect(evaluateCondition("type_sinistre = 'vol'", ctx)).toBe(true);
    expect(evaluateCondition("'telephone' in canaux", ctx)).toBe(true);
    expect(evaluate('$count(victimes[hospitalise])', ctx)).toBe(1);
    expect(evaluate('victimes[1].prenom', ctx)).toBe('Léo');
    expect(evaluate("$count(sys.sinistres[nature = 'Vol'])", ctx)).toBe(1);
    expect(evaluate('tiers.nom', ctx)).toBe('Dupont');
    expect(evaluateCondition('$exists(inconnu)', ctx)).toBe(false);
  });
  it('fournit les fonctions de date', () => {
    expect(evaluate('$today()', {}, env)).toBe('2026-10-10');
    expect(evaluate("$addDays('2026-02-27', 3)", {})).toBe('2026-03-02');
    expect(evaluate("$daysBetween('2026-01-01', '2026-01-31')", {})).toBe(30);
    expect(evaluate("$age('2000-10-11')", {}, env)).toBe(25);
    expect(evaluate("$age('2000-10-10')", {}, env)).toBe(26);
    expect(evaluateCondition("'2026-01-01' < $today()", {}, env)).toBe(true);
  });
  it('considère une condition en erreur ou non booléenne comme fausse', () => {
    expect(evaluateCondition('a = ', ctx)).toBe(false);
    expect(evaluateCondition('inconnu.x > 3', ctx)).toBe(false);
  });
  it('EVO-014 : condition sur une réponse vide ou invalide évaluée à faux, sans erreur', () => {
    expect(() => evaluateCondition('$number(age) >= 18', { age: 'abc' })).not.toThrow();
    expect(evaluateCondition('$number(age) >= 18', { age: 'abc' })).toBe(false);
    expect(evaluateCondition('age >= 18', {})).toBe(false);
    expect(evaluateCondition('age + 1 > 18', { age: 'abc' })).toBe(false);
    expect(evaluateCondition("situation = 'marie'", {})).toBe(false);
    expect(evaluateCondition("$contains(nom, 'a')", { nom: 5 })).toBe(false);
  });
  it('signale les erreurs de syntaxe avec leur position', () => {
    expect(checkSyntax("type_sinistre = 'vol'")).toBeUndefined();
    expect(checkSyntax('a = ')).toMatchObject({ position: 4 });
  });
});

describe('références', () => {
  it('extrait les chemins racines ; un nom dans un filtre prolonge le chemin filtré', () => {
    expect(extractReferences("$count(victimes[hospitalise].nom) > 0 and sys.plafond = 1 and tiers.nom = 'x'"))
      .toEqual([['victimes', 'nom'], ['victimes', 'hospitalise'], ['sys', 'plafond'], ['tiers', 'nom']]);
    expect(extractReferences('sys.x[champ > 1 and a.b = 2][autre]')).toEqual([['sys', 'x'], ['sys', 'x', 'champ'], ['sys', 'x', 'a', 'b'], ['sys', 'x', 'autre']]);
    expect(extractReferences('(sys.x)[champ]')).toEqual([['sys', 'x']]);
    expect(extractReferences('sys.x[nature = $$.type_sinistre]')).toEqual([['sys', 'x'], ['sys', 'x', 'nature'], ['type_sinistre']]);
    expect(renameReference('sys.x[nature = $$.type_sinistre]', ['type_sinistre'], 'type')).toBe('sys.x[nature = $$.type]');
    expect(filterReferences('sys.x[champ > 1].autre and a.b')).toEqual([{ path: ['sys', 'x', 'champ'], name: 'champ', base: ['sys', 'x'] }]);
    expect(extractReferences("'t' in canaux ? a : b")).toEqual([['canaux'], ['a'], ['b']]);
    expect(extractReferences('temoins[0].nom')).toEqual([['temoins', 'nom']]);
    expect(extractReferences('a = ')).toEqual([]);
    expect(extractReferences('$exists(x.y) and z', { skipExists: true })).toEqual([['z']]);
  });
  it('renomme un segment de chemin racine', () => {
    expect(renameReference("type = 'a' and $count(type) > 1 and x.type = 1", ['type'], 'nature'))
      .toBe("nature = 'a' and $count(nature) > 1 and x.type = 1");
    expect(renameReference('tiers.nom & victimes[nom = "x"].nom', ['tiers', 'nom'], 'nom_famille'))
      .toBe('tiers.nom_famille & victimes[nom = "x"].nom');
    expect(renameReference('a = ', ['a'], 'b')).toBe('a = ');
  });
  it('renomme un nom placé dans un filtre, une seule fois par occurrence', () => {
    expect(renameReference('$count(sys.x[champ > 1 and champ < 5].champ)', ['sys', 'x', 'champ'], 'c2'))
      .toBe('$count(sys.x[c2 > 1 and c2 < 5].c2)');
    expect(renameReference('sys.x[champ > 1][a = 2]', ['sys', 'x'], 'y')).toBe('sys.y[champ > 1][a = 2]');
    expect(renameReference('victimes[nom = "x"].nom', ['tiers', 'nom'], 'z')).toBe('victimes[nom = "x"].nom');
  });
});

describe('interpolation et libellés', () => {
  it('remplace les {expressions}, gère les accolades doublées', () => {
    expect(interpolate('Bonjour {tiers.nom} ({$count(victimes)}) {{x}}', ctx)).toBe('Bonjour Dupont (2) {x}');
    expect(interpolate('Vide : [{inconnu}]', ctx)).toBe('Vide : []');
    expect(interpolate('{canaux}', ctx)).toBe('email, telephone');
  });
  it('extrait et renomme les références des gabarits', () => {
    expect(templateReferences('De {tiers.nom} le {date}')).toEqual([['tiers', 'nom'], ['date']]);
    expect(renameInTemplate('De {tiers.nom} {{tiers.nom}}', ['tiers'], 'tiers2')).toBe('De {tiers2.nom} {{tiers.nom}}');
  });
  it('résout langue, variante et interpolation', () => {
    const label = {
      variants: [{ when: "type_sinistre = 'vol'", text: { fr: 'Valeur volée chez {tiers.nom}' } }],
      otherwise: { fr: 'Montant', en: 'Amount' },
    };
    expect(resolveLabel(label, { lang: 'en', defaultLang: 'fr' }, ctx)).toBe('Valeur volée chez Dupont');
    expect(resolveLabel(label, { lang: 'en', defaultLang: 'fr' }, { type_sinistre: 'x' })).toBe('Amount');
    expect(resolveLabel({ fr: 'Seul' }, { lang: 'en', defaultLang: 'fr' }, {})).toBe('Seul');
  });
  it('formate les valeurs', () => {
    expect(formatValue(null)).toBe('');
    expect(formatValue(3.5)).toBe('3.5');
    expect(formatValue({ a: 1 })).toBe('{"a":1}');
  });
});

describe('référence au groupe de la sélection (EVO-003)', () => {
  const g = {
    lien: 'conjoint', lien_group: 'SC',
    liens: ['conjoint', 'conjoint'], liens_group: ['SC', 'AA'],
    decl: { lien: 'enfant', lien_group: 'Ayant droit' },
    victime: { lien: 'conjoint', lien_group: 'SC' },
    temoins: [{ lien: 'a', lien_group: 'SC' }, { lien: 'b', lien_group: 'AA' }],
    autre: { groupe: { x: 1 } },
  };
  it('`cle.groupe` lit `cle_group` (question, alias de bloc, champ de structure, occurrences)', () => {
    expect(evaluate('lien.groupe', g)).toBe('SC');
    expect(evaluateCondition("lien.groupe = 'SC'", g)).toBe(true);
    expect(evaluate('liens.groupe', g)).toEqual(['SC', 'AA']);
    expect(evaluateCondition("'AA' in liens.groupe", g)).toBe(true);
    expect(evaluate('decl.lien.groupe', g)).toBe('Ayant droit');
    expect(evaluate('victime.lien.groupe', g)).toBe('SC');
    expect(evaluate('temoins.lien.groupe', g)).toEqual(['SC', 'AA']);
    expect(evaluate("$count(temoins[lien.groupe = 'SC'])", g)).toBe(1);
    expect(evaluate('$$.lien.groupe', g)).toBe('SC');
  });
  it('un indice ou un filtre sur la question est conservé : `liens[1].groupe` lit `liens_group[1]`', () => {
    expect(evaluate('liens[0].groupe', g)).toBe('SC');
    expect(evaluate('liens[1].groupe', g)).toBe('AA');
    expect(evaluate('liens [1] . groupe', g)).toBe('AA');
    expect(evaluate('temoins[1].lien.groupe', g)).toBe('AA');
    expect(evaluate("temoins[lien = 'a'].lien.groupe", g)).toBe('SC');
  });
  it('seule une étape finale `groupe` est réécrite', () => {
    expect(evaluate('autre.groupe.x', g)).toBe(1);
  });
  it('interpolation, références et renommage gardent l’écriture `.groupe`', () => {
    expect(interpolate('Groupe : {lien.groupe}', g)).toBe('Groupe : SC');
    expect(extractReferences("lien.groupe = 'SC'")).toEqual([['lien', 'groupe']]);
    expect(renameReference("lien.groupe = 'SC' and lien = 'x'", ['lien'], 'qualite')).toBe("qualite.groupe = 'SC' and qualite = 'x'");
    expect(checkSyntax('lien.groupe')).toBeUndefined();
  });
});
