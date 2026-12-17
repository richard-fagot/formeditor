import { graphStart, type Edge, type Graph, type Workspace } from '../model';
import { generated } from './guarantee';

/** Condition d'affichage d'une entrée de choix : texte normalisé et réponses qu'elle cite (clés racines, sans `sys.`). */
export interface Protection {
  text: string;
  cited: Set<string>;
}

/**
 * EVO-032-009 : texte d'une condition sans espaces, tabulations ni retours à la ligne hors des chaînes littérales
 * (`'…'`, `"…"`, noms entre accents graves), pour comparer deux conditions.
 */
export function normalizeCondition(text: string): string {
  let out = '';
  let quote: string | undefined;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quote) {
      out += c;
      if (c === '\\' && i + 1 < text.length) out += text[++i]!;
      else if (c === quote) quote = undefined;
    } else if (c === "'" || c === '"' || c === '`') {
      quote = c;
      out += c;
    } else if (!/\s/.test(c)) out += c;
  }
  return out;
}

/**
 * Arêtes candidates de `a` (glossaire EVO-032) : même origine ; arête portant une sortie X : celles de X et celles
 * sans sortie ; arête sans sortie : celles sans sortie.
 */
const candidates = (g: Graph, a: Edge) => g.edges.filter((b) => b.from === a.from && (!b.exit || b.exit === a.exit));

/**
 * EVO-032-008 : en quittant un nœud par `a`, la condition `text` (normalisée) est exclue quand une autre arête candidate
 * la porte et qu'elle est évaluée avant `a` (rang plus faible) ou que `a` est le « sinon ».
 */
function excludes(g: Graph, a: Edge, text: string): boolean {
  const ia = g.edges.indexOf(a);
  return candidates(g, a).some((b) => b !== a && b.when && normalizeCondition(b.when) === text && (!a.when || g.edges.indexOf(b) < ia));
}

const gensCache = new WeakMap<Graph, Map<string, Set<string>>>();

/**
 * EVO-032-011 : vrai si chaque chemin du départ du graphe jusqu'à `at` sur lequel `key` n'est pas posée exclut au moins
 * une des conditions `conds` (celle du groupe ou celle de l'entrée, EVO-032-013). Une réponse citée par une condition,
 * posée après le nœud où l'exclusion est constatée, l'annule (EVO-032-010) ; les variables `sys.` ne l'annulent jamais
 * (EVO-032-018). Les arêtes internes d'un fragment appelé ne sont pas parcourues : le nœud fragment est un pas unique
 * dont les arêtes sortantes peuvent exclure (EVO-032-017). Parcours d'états (nœud, conditions exclues) : fini, boucles comprises.
 */
export function protectedOnAllPaths(ws: Workspace, g: Graph, at: string, key: string, conds: Protection[]): boolean {
  if (!conds.length) return false;
  let gens = gensCache.get(g);
  if (!gens) gensCache.set(g, (gens = new Map(g.edges.map((e) => [e.id, generated(ws, g, e.from, e)]))));
  const start = graphStart(g);
  const seen = new Set<string>();
  const todo: [string, number][] = [[start, 0]];
  while (todo.length) {
    const [node, mask] = todo.pop()!;
    const id = `${node}|${mask}`;
    if (seen.has(id)) continue;
    seen.add(id);
    if (node === at && mask === 0) return false; // chemin sans la clé et sans exclusion
    for (const e of g.edges) {
      if (e.from !== node) continue;
      const posed = gens.get(e.id)!;
      if (posed.has(key)) continue; // la clé est posée sur ce chemin
      let next = mask;
      conds.forEach((c, i) => {
        if ([...c.cited].some((k) => posed.has(k))) next &= ~(1 << i);
        if (excludes(g, e, c.text)) next |= 1 << i;
      });
      todo.push([e.to, next]);
    }
  }
  return true;
}
