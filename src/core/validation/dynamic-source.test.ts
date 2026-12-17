import { describe, expect, it } from 'vitest';
import { exampleWorkspace } from '../../../tests/reference/example';
import type { Workspace } from '../model';
import { checkWorkspace, describeIssue } from './index';

/** Source de l'entrée dynamique de `sinistre_lie` (n_lien) remplacée par `from` (EVO-031). */
const withSource = (from: string, edit?: (w: Workspace) => void) => {
  const w = structuredClone(exampleWorkspace());
  const n = w.questionnaires[0]!.nodes.find((x) => x.id === 'n_lien') as unknown as { options: { from?: string }[] };
  n.options[0]!.from = from;
  edit?.(w);
  return w;
};
const found = (w: Workspace) => checkWorkspace(w).filter((i) => i.nodeId === 'n_lien' && i.property === 'options[0].from');
const codes = (w: Workspace) => found(w).map((i) => `${i.code}:${i.params.ref ?? i.params.source}`);

describe('EVO-031 : vérifications de la source d’une entrée dynamique', () => {
  it('EVO-031-013 — nom du filtre absent des champs des éléments : « Référence inconnue »', () => {
    const w = withSource('sys.sinistres[natur = sys.nom_assure]');
    const unknown = found(w).find((i) => i.code === 'unknownReference')!;
    expect(unknown.severity).toBe('error');
    expect(describeIssue(unknown, 'fr')).toBe('Référence inconnue « natur »');
    expect(codes(w)).toEqual(['unknownReference:natur']);
    // `sys.nom_assure` et un champ déclaré : aucun problème.
    expect(codes(withSource('sys.sinistres[nature = sys.nom_assure]'))).toEqual([]);
  });

  it('EVO-031-014 — champs connus : liste système déclarée ou structure ; sinon noms non vérifiés', () => {
    expect(codes(withSource('victimes[agee > 1]'))).toContain('unknownReference:agee');
    expect(codes(withSource('victimes[hospitalise = true]'))).not.toContain('unknownReference:hospitalise');
    const free = withSource('sys.codes[n = 1]', (w) => void w.project.systemState.push({ name: 'codes', type: 'list' }));
    expect(codes(free)).toEqual([]);
    expect(codes(withSource("type_sinistre[nom = 'x']")).filter((c) => c.startsWith('unknown'))).toEqual([]);
  });

  it('EVO-032-001 EVO-032-002 EVO-032-003 EVO-032-004 — source à valeur unique acceptée (remplace EVO-031-015) ; booléen et adresse avertis', () => {
    // Exemple : sys.nom_assure (texte), type_adherent (énumération), date_effet_contrat, plafond_expertise, sys.contrat_actif (booléen).
    const types: Record<string, string> = { mail: 'email', tel: 'phone', civ: 'civility', adr: 'address' };
    const extra = (w: Workspace) => {
      const n = w.questionnaires[0]!.nodes as unknown as Record<string, unknown>[];
      for (const [key, type] of Object.entries(types)) n.push({ kind: 'question', id: `n_${key}`, key, type, label: { fr: key } });
      n.push({ kind: 'question', id: 'n_ident', key: 'ident', type: 'structure', label: { fr: 'Identité' }, fields: [{ key: 'nom', type: 'text', label: { fr: 'Nom' } }] });
    };
    const warned = (from: string) => codes(withSource(from, extra)).filter((c) => c.startsWith('dynamicSourceNotList'));
    // EVO-032-001 : réponse texte, nombre, date, choix unique, mail, téléphone, civilité.
    for (const from of ['circonstances', 'montant_estime', 'date_sinistre', 'type_sinistre', "type_sinistre[$ = 'x']", 'mail', 'tel', 'civ']) expect(warned(from)).toEqual([]);
    // EVO-032-002 : variable système texte, nombre, date, énumération.
    for (const from of ['sys.nom_assure', 'sys.plafond_expertise', 'sys.date_effet_contrat', 'sys.type_adherent']) expect(warned(from)).toEqual([]);
    // EVO-032-003 : réponse booléen ou adresse, variable système booléen.
    for (const from of ['tiers_implique', 'adr', 'sys.contrat_actif']) expect(warned(from)).toEqual([`dynamicSourceNotList:${from}`]);
    const warn = found(withSource('sys.contrat_actif')).find((i) => i.code === 'dynamicSourceNotList')!;
    expect(warn.severity).toBe('warning');
    expect(describeIssue(warn, 'fr')).toBe('La source de l’option dynamique n’est pas une liste : sys.contrat_actif');
    // EVO-032-004 : choix multiple, structure répétable (victimes) ou non (ident), liste système (filtrée ou non) ; expression calculée : rien.
    for (const from of ['canaux_contact', 'victimes', 'ident', 'sys.sinistres', 'sys.sinistres[nature = sys.nom_assure]', '$append(sys.nom_assure, type_sinistre)']) {
      expect(warned(from)).toEqual([]);
    }
  });

  it('EVO-031-016 — `$$.<clé>` d’une question posée après : signalé comme dans toute expression', () => {
    expect(codes(withSource('sys.sinistres[nature = $$.canaux_contact]'))).toEqual(['notGuaranteed:canaux_contact']);
    expect(codes(withSource('sys.sinistres[nature = $$.type_sinistre]'))).toEqual([]);
  });
});
