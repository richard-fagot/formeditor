import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import type { RefInfo, Scope } from '../../core/references';

/** Fonctions proposées (JSONata + fonctions de l'outil). */
const FUNCTIONS = [
  ['$count', 'nombre d’éléments'], ['$exists', 'est renseigné'], ['$not', 'négation'], ['$sum', 'somme'],
  ['$string', 'en texte'], ['$number', 'en nombre'], ['$length', 'longueur'], ['$contains', 'contient (texte)'],
  ['$today', 'date du jour'], ['$addDays', 'date + n jours'], ['$daysBetween', 'jours entre deux dates'], ['$age', 'âge en années'],
] as const;

/** Mot en cours de saisie : clé (`sys.x`), fonction (`$f`) ou mot d'un libellé (lettres accentuées comprises). */
const WORD = /[$\p{L}\w][\p{L}\w.]*/u;

/** Comparaison sans casse ni accents. */
export const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function option(r: RefInfo, boost: number): Completion {
  const type = r.values?.length ? `${r.type} : ${r.values.join(' | ')}` : r.type ?? '';
  return {
    label: r.path,
    type: r.kind === 'system' ? 'variable' : 'property',
    detail: r.caption ? (type ? `${r.caption} · ${type}` : r.caption) : type,
    boost,
    ...(r.description ? { info: r.description } : {}),
  };
}

/** Chemin filtré quand le texte avant le curseur ouvre un filtre non refermé (`sys.amicales[ud = `), sinon `undefined`. */
export function filterBase(before: string): string | undefined {
  let depth = 0;
  for (let i = before.length - 1; i >= 0; i--) {
    if (before[i] === ']') depth++;
    else if (before[i] === '[' && depth-- === 0) return /([\p{L}\w]+(?:\.[\p{L}\w]+)*)$/u.exec(before.slice(0, i))?.[1];
  }
  return undefined;
}

/**
 * Dans un filtre (EVO-031) : champs de l'élément d'abord (noms nus), puis `sys.` et `$$.` ; après `$$.`, les clés
 * des questions. `undefined` : saisie hors du cas du filtre (`sys.…`, fonction), traitée comme ailleurs.
 */
function completeInFilter(refs: RefInfo[], base: string, text: string, from: number, before: string): CompletionResult | undefined {
  if (text.startsWith('$.') && before.endsWith('$')) {
    const key = text.slice(2);
    const options = refs.filter((r) => r.kind !== 'system' && r.path.startsWith(key)).map((r) => ({ ...option(r, 1), label: `$$.${r.path}` }));
    return { from: from - 1, options, filter: false };
  }
  if (text.startsWith('$') || text.startsWith('sys.')) return undefined;
  const prefix = `${base}.`;
  const fields = refs.filter((r) => r.path.startsWith(prefix) && r.path.slice(prefix.length).startsWith(text))
    .map((r) => ({ ...option(r, 2), label: r.path.slice(prefix.length) }));
  const roots = ['sys.', '$$.'].filter((r) => r.startsWith(text)).map((label, i) => ({ label, type: 'keyword', boost: -i }));
  return { from, options: [...fields, ...roots], filter: false };
}

/**
 * Autocomplétion des clés (`victimes.prenom`, `sys.…`, `alias.cle`) et des fonctions.
 * Clé par préfixe, ou libellé (EVO-005) contenant le mot tapé ; filtrage maison (`filter: false`), clés d'abord.
 * Dans un filtre : champs de l'élément, puis `sys.` et `$$.` (EVO-031).
 */
export function completeReferences(getScope: () => Scope) {
  return (ctx: CompletionContext): CompletionResult | null => {
    const word = ctx.matchBefore(WORD);
    if (!word && !ctx.explicit) return null;
    const from = word?.from ?? ctx.pos;
    const text = word?.text ?? '';
    const before = ctx.state.sliceDoc(0, from);
    const base = filterBase(before);
    const inFilter = base === undefined ? undefined : completeInFilter([...getScope().values()], base, text, from, before);
    if (inFilter) return inFilter;
    if (text.startsWith('$')) {
      return { from, options: FUNCTIONS.map(([label, detail]) => ({ label, detail, type: 'function', apply: `${label}()` })) };
    }
    const refs = [...getScope().values()].filter((r) => r.path !== text);
    const byKey = refs.filter((r) => r.path.startsWith(text));
    const needle = normalize(text);
    const byCaption = needle ? refs.filter((r) => !byKey.includes(r) && r.caption && normalize(r.caption).includes(needle)) : [];
    const options = [...byKey.map((r) => option(r, 1)), ...byCaption.map((r) => option(r, 0))];
    return { from, options, filter: false };
  };
}
