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
    expect(describeIssue(unknown, 'fr')).toBe('Référence inconnue « sys.sinistres.natur »');
    expect(codes(w)).toEqual(['unknownReference:sys.sinistres.natur']);
    // `sys.nom_assure` et un champ déclaré : aucun problème.
    expect(codes(withSource('sys.sinistres[nature = sys.nom_assure]'))).toEqual([]);
  });

  it('EVO-031-014 — champs connus : liste système déclarée ou structure ; sinon noms non vérifiés', () => {
    expect(codes(withSource('victimes[agee > 1]'))).toContain('unknownReference:victimes.agee');
    expect(codes(withSource('victimes[hospitalise = true]'))).not.toContain('unknownReference:victimes.hospitalise');
    const free = withSource('sys.codes[n = 1]', (w) => void w.project.systemState.push({ name: 'codes', type: 'list' }));
    expect(codes(free)).toEqual([]);
    expect(codes(withSource("type_sinistre[nom = 'x']")).filter((c) => c.startsWith('unknown'))).toEqual([]);
  });

  it('EVO-031-015 — source de type connu qui n’est pas une liste : avertissement', () => {
    const w = withSource('sys.nom_assure');
    const warn = found(w).find((i) => i.code === 'dynamicSourceNotList')!;
    expect(warn.severity).toBe('warning');
    expect(describeIssue(warn, 'fr')).toBe('La source de l’option dynamique n’est pas une liste : sys.nom_assure');
    expect(codes(withSource("type_sinistre[$ = 'x']"))).toEqual(["dynamicSourceNotList:type_sinistre[$ = 'x']"]);
    expect(codes(withSource('sys.sinistres[nature = sys.nom_assure]'))).toEqual([]);
    expect(codes(withSource('sys.sinistres'))).toEqual([]);
    expect(codes(withSource('$append(sys.nom_assure, type_sinistre)'))).toEqual([]);
  });

  it('EVO-031-016 — `$$.<clé>` d’une question posée après : signalé comme dans toute expression', () => {
    expect(codes(withSource('sys.sinistres[nature = $$.canaux_contact]'))).toEqual(['notGuaranteed:canaux_contact']);
    expect(codes(withSource('sys.sinistres[nature = $$.type_sinistre]'))).toEqual([]);
  });
});
