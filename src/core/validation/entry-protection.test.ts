import { describe, expect, it } from 'vitest';
import type { ChoiceEntry, DynamicEntry, Edge, Fragment, GraphNode, Questionnaire, Workspace } from '../model';
import { checkWorkspace, describeIssue } from './index';
import { normalizeCondition } from './protection';

// EVO-032 : la condition d'affichage d'une entrée de choix protège les réponses qu'elle cite.
const C = "responsable = 'amicale'";
const q = (id: string, key: string, extra: Record<string, unknown> = {}): GraphNode =>
  ({ kind: 'question', id, key, label: { fr: key }, type: 'text', ...extra }) as GraphNode;
const single = (id: string, key: string, options: ChoiceEntry[], extra: Record<string, unknown> = {}) => q(id, key, { type: 'single', options, ...extra });
const e = (from: string, to: string, when?: string, extra: Partial<Edge> = {}): Edge => ({ id: `${from}_${to}${when ? '_c' : ''}`, from, to, ...(when ? { when } : {}), ...extra });
const end: GraphNode = { kind: 'end', id: 'fin', message: { fr: 'Fin' } };
const info = (id: string): GraphNode => ({ kind: 'info', id, text: { fr: id } }) as GraphNode;
const responsable = single('n_resp', 'responsable', [{ value: 'amicale', label: { fr: 'Amicale' } }, { value: 'udsp', label: { fr: 'UDSP' } }]);
const amicale = q('n_amic', 'nom_amicale');

function ws(nodes: GraphNode[], edges: Edge[], fragments: Fragment[] = []): Workspace {
  const quest: Questionnaire = { formatVersion: 15, kind: 'questionnaire', id: 'rc', key: 'rc', title: { fr: 'RC' }, start: nodes[0]!.id, nodes, edges };
  return {
    project: {
      formatVersion: 15, kind: 'project', id: 'p', name: 'p', languages: ['fr'], defaultLanguage: 'fr', scenarios: [], questionnaires: [],
      systemState: [{ name: 'ud', type: 'text' }, { name: 'actif', type: 'boolean' }],
    },
    library: { formatVersion: 15, kind: 'library', questions: [], fragments, labelSets: [] },
    questionnaires: [quest],
    layouts: [],
  };
}

/** Cas RC : responsable ─C→ nom_amicale → proprietaire_bien ; responsable ─sinon→ proprietaire_bien → fin. */
const rc = (options: ChoiceEntry[], edges?: Edge[], extra: Record<string, unknown> = {}) => ws(
  [responsable, amicale, single('n_prop', 'proprietaire_bien', options, extra), end],
  edges ?? [e('n_resp', 'n_amic', C), e('n_resp', 'n_prop'), e('n_amic', 'n_prop'), e('n_prop', 'fin')],
);
const dyn = (when?: string, from = 'nom_amicale'): DynamicEntry => ({ from, ...(when ? { when } : {}) });
/** Problèmes signalés sur le nœud `node` : `code:propriété`. */
const found = (w: Workspace, node = 'n_prop') => checkWorkspace(w).filter((i) => i.nodeId === node && i.code !== 'missingTranslation')
  .map((i) => `${i.code}:${i.property}`);

describe('EVO-032 : condition d’affichage protectrice', () => {
  it('EVO-032-021 — cas RC : ni « n’est pas une liste » (sys.ud, nom_amicale) ni « n’est pas posée »', () => {
    const w = rc([dyn(undefined, 'sys.ud'), dyn(C)]);
    expect(found(w)).toEqual([]);
    expect(checkWorkspace(w).filter((i) => i.code === 'dynamicSourceNotList' || i.code === 'notGuaranteed')).toEqual([]);
  });

  it('EVO-032-019 — entrée et groupe sans condition : « n’est pas posée sur tous les chemins menant ici » comme avant', () => {
    const w = rc([dyn(undefined, 'sys.ud'), dyn()]);
    const issue = checkWorkspace(w).find((i) => i.code === 'notGuaranteed')!;
    expect(found(w)).toEqual(['notGuaranteed:options[1].from']);
    expect(describeIssue(issue, 'fr')).toBe('« nom_amicale » n’est pas posée sur tous les chemins menant ici');
  });

  it('EVO-032-016 — aucune arête candidate ne porte la même condition : signalé comme avant', () => {
    expect(found(rc([dyn("responsable != 'udsp'")]))).toEqual(['notGuaranteed:options[0].from']);
  });

  it('EVO-032-009 EVO-032-011 — conditions identiques aux espaces près hors chaînes littérales', () => {
    expect(normalizeCondition("responsable\t=\n 'amicale'")).toBe("responsable='amicale'");
    expect(normalizeCondition('a = " x y "')).toBe('a=" x y "');
    expect(found(rc([dyn("responsable='amicale'")]))).toEqual([]);
    expect(found(rc([dyn("responsable  =\n'amicale'")]))).toEqual([]);
    expect(found(rc([dyn("responsable = ' amicale'")]))).toEqual(['notGuaranteed:options[0].from']);
    expect(found(rc([dyn("'amicale' = responsable")]))).toEqual(['notGuaranteed:options[0].from']);
  });

  it('EVO-032-008 EVO-032-011 — exclusion : arête suivie « sinon », ou de rang plus élevé que celle qui porte la condition', () => {
    const udsp = "responsable = 'udsp'";
    // Arête conditionnée évaluée après celle qui porte C : C est exclue.
    expect(found(rc([dyn(C)], [e('n_resp', 'n_amic', C), e('n_resp', 'n_prop', udsp), e('n_amic', 'n_prop'), e('n_prop', 'fin')]))).toEqual([]);
    // Arête évaluée avant celle qui porte C : rien ne permet de conclure.
    expect(found(rc([dyn(C)], [e('n_resp', 'n_prop', udsp), e('n_resp', 'n_amic', C), e('n_amic', 'n_prop'), e('n_prop', 'fin')])))
      .toEqual(['notGuaranteed:options[0].from']);
  });

  it('EVO-032-010 EVO-032-018 EVO-032-011 — réponse citée posée après l’exclusion : pas d’exclusion ; variable système : exclusion maintenue', () => {
    const graph = (cond: string) => ws(
      [info('n_info'), amicale, responsable, single('n_prop', 'proprietaire_bien', [dyn(cond)]), end],
      [e('n_info', 'n_amic', cond), e('n_info', 'n_resp'), e('n_amic', 'n_resp'), e('n_resp', 'n_prop'), e('n_prop', 'fin')],
    );
    expect(found(graph(C))).toEqual(['notGuaranteed:options[0].from']);
    expect(found(graph("sys.ud = 'UDSP 31'"))).toEqual([]);
  });

  it('EVO-032-010 EVO-032-011 — boucle : la réponse citée reposée dans une boucle après l’exclusion annule celle-ci', () => {
    // info ─C→ nom_amicale → prop ; info ─sinon→ x → prop ; boucle x ─(boucle = true)→ responsable → x.
    const nodes = [info('n_info'), amicale, q('n_x', 'boucle', { type: 'boolean' }), responsable, single('n_prop', 'proprietaire_bien', [dyn(C)]), end];
    const base = [e('n_info', 'n_amic', C), e('n_info', 'n_x'), e('n_amic', 'n_prop'), e('n_x', 'n_prop'), e('n_prop', 'fin')];
    const from = (w: Workspace) => found(w).filter((x) => x.endsWith('.from')); // la condition elle-même reste contrôlée (EVO-032-015)
    expect(from(ws(nodes, base))).toEqual([]);
    expect(from(ws(nodes, [...base, e('n_x', 'n_resp', 'boucle = true'), e('n_resp', 'n_x')]))).toEqual(['notGuaranteed:options[0].from']);
  });

  it('EVO-032-012 EVO-032-011 — protège source, filtre, libellé et valeur d’une entrée dynamique, libellé d’une option et d’un groupe', () => {
    const w = rc([
      { from: 'sys.ud[$ = $$.nom_amicale]', label: '$$.nom_amicale', value: '$$.nom_amicale', when: C },
      { value: 'a', label: { fr: 'Amicale {nom_amicale}' }, when: C },
      { group: { fr: 'Groupe {nom_amicale}' }, when: C, options: [{ value: 'b', label: { fr: 'B' } }] },
    ]);
    expect(found(w)).toEqual([]);
    const bare = rc([
      { from: 'sys.ud[$ = $$.nom_amicale]' },
      { value: 'a', label: { fr: 'Amicale {nom_amicale}' } },
      { group: { fr: 'Groupe {nom_amicale}' }, options: [{ value: 'b', label: { fr: 'B' } }] },
    ]);
    expect(found(bare)).toEqual(['notGuaranteed:options[0].from', 'notGuaranteed:options[1].label', 'notGuaranteed:options[2].group']);
  });

  it('EVO-032-013 — entrée d’un groupe : la condition du groupe protège, que l’entrée ait ou non sa propre condition', () => {
    const group = (when?: string): ChoiceEntry => ({ group: { fr: 'G' }, code: 'g', when: C, options: [dyn(when)] });
    expect(found(rc([group()]))).toEqual([]);
    expect(found(rc([group("responsable != 'udsp'")]))).toEqual([]);
    expect(found(rc([{ group: { fr: 'G' }, code: 'g', options: [dyn(C)] }]))).toEqual([]);
  });

  it('EVO-032-014 — champ choix d’une structure : conditions comparées aux arêtes du graphe de la structure', () => {
    const field = (when?: string) => ({ key: 'bien', label: { fr: 'Bien' }, type: 'single', options: [dyn(when)] });
    const struct = (when?: string) => ws(
      [responsable, amicale, q('n_prop', 'biens', { type: 'structure', fields: [field(when)] }), end],
      [e('n_resp', 'n_amic', C), e('n_resp', 'n_prop'), e('n_amic', 'n_prop'), e('n_prop', 'fin')],
    );
    expect(found(struct(C))).toEqual([]);
    expect(found(struct())).toEqual(['notGuaranteed:fields.bien.options[0].from']);
  });

  it('EVO-032-015 — les références de la condition d’affichage restent contrôlées', () => {
    const cond = "nom_amicale = 'x'";
    const w = rc([dyn(cond, 'sys.ud')], [e('n_resp', 'n_amic', cond), e('n_resp', 'n_prop'), e('n_amic', 'n_prop'), e('n_prop', 'fin')]);
    expect(found(w)).toEqual(['notGuaranteed:options[0].when']);
  });

  it('EVO-032-017 — arêtes internes d’un fragment appelé : pas d’exclusion ; arêtes sortant du nœud fragment : exclusion', () => {
    const fq = (id: string, key: string, extra: Record<string, unknown> = {}) => q(id, key, extra);
    const frag = (nodes: GraphNode[], edges: Edge[]): Fragment => ({ id: 'f', key: 'f', title: { fr: 'f' }, nodes, edges });
    const fc = "a.responsable = 'amicale'";
    // Fragment : responsable ─C→ nom_amicale → sortie ; ─sinon→ sortie. Entrée sous la condition « interne ».
    const inner = frag([single('f_resp', 'responsable', [{ value: 'amicale', label: { fr: 'A' } }]), fq('f_amic', 'nom_amicale'), { kind: 'exit', id: 'f_exit', name: 'fin' } as GraphNode],
    [e('f_resp', 'f_amic', C), e('f_resp', 'f_exit'), e('f_amic', 'f_exit')]);
    const called = ws([{ kind: 'fragment', id: 'n_f', ref: 'f', alias: 'a' } as GraphNode, single('n_prop', 'proprietaire_bien', [dyn(fc, 'a.nom_amicale')]), end],
      [e('n_f', 'n_prop'), e('n_prop', 'fin')], [inner]);
    expect(found(called)).toEqual(['notGuaranteed:options[0].from']);
    // Fragment qui pose seulement `responsable` ; arêtes sortant du nœud fragment : C (vers nom_amicale) puis « sinon ».
    const only = frag([single('f_resp', 'responsable', [{ value: 'amicale', label: { fr: 'A' } }]), { kind: 'exit', id: 'f_exit', name: 'fin' } as GraphNode],
      [e('f_resp', 'f_exit')]);
    const out = ws([{ kind: 'fragment', id: 'n_f', ref: 'f', alias: 'a' } as GraphNode, amicale, single('n_prop', 'proprietaire_bien', [dyn(fc)]), end],
      [e('n_f', 'n_amic', fc), e('n_f', 'n_prop'), e('n_amic', 'n_prop'), e('n_prop', 'fin')], [only]);
    expect(found(out)).toEqual([]);
    // Sortie nommée : la candidate sans sortie portant C est évaluée avant l'arête de la sortie « fin » suivie.
    const named = ws([{ kind: 'fragment', id: 'n_f', ref: 'f', alias: 'a' } as GraphNode, amicale, single('n_prop', 'proprietaire_bien', [dyn(fc)]), end],
      [e('n_f', 'n_amic', fc), e('n_f', 'n_prop', undefined, { exit: 'fin' }), e('n_amic', 'n_prop'), e('n_prop', 'fin')], [only]);
    expect(found(named)).toEqual([]);
  });

  it('EVO-032-020 — intitulé et aide de la question restent signalés malgré la condition d’une entrée', () => {
    const w = rc([dyn(C)], undefined, { label: { fr: 'Bien de {nom_amicale}' }, help: { fr: '{nom_amicale}' } });
    expect(found(w)).toEqual(['notGuaranteed:label', 'notGuaranteed:help']);
  });
});
