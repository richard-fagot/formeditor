import jsonata from 'jsonata';

/** Racine de l'état du système dans le contexte d'évaluation. */
const SYS = 'sys';

/** Positions (début) des chemins `sys.…` placés dans un filtre (étape filtrée ou prédicat d'une expression). */
function collect(node: unknown, inFilter: boolean, out: Set<number>): void {
  if (Array.isArray(node)) return node.forEach((n) => collect(n, inFilter, out));
  if (!node || typeof node !== 'object') return;
  const n = node as { type?: string; steps?: { type: string; value?: unknown; position?: number }[]; expr?: unknown } & Record<string, unknown>;
  if (n.type === 'filter') return collect(n.expr, true, out);
  const first = n.type === 'path' ? n.steps?.[0] : undefined;
  if (inFilter && first?.type === 'name' && first.value === SYS && first.position !== undefined) out.add(first.position - SYS.length);
  for (const v of Object.values(n)) if (v && typeof v === 'object') collect(v, inFilter, out);
}

const cache = new Map<string, string>();

/**
 * Dans un filtre, un nom nu désigne un champ de l'élément ; `sys.…` y désigne pourtant l'état du système (EVO-031) :
 * réécrit en `$$.sys.…` (racine du contexte). Hors filtre, rien ne change. Expression invalide : inchangée.
 */
export function rewriteSysInFilters(expr: string): string {
  if (!expr.includes('[') || !expr.includes(SYS)) return expr;
  let out = cache.get(expr);
  if (out !== undefined) return out;
  out = expr;
  try {
    const starts = new Set<number>();
    collect(jsonata(expr).ast(), false, starts);
    for (const s of [...starts].sort((a, b) => b - a)) out = `${out.slice(0, s)}$$.${out.slice(s)}`;
  } catch {
    out = expr;
  }
  cache.set(expr, out);
  return out;
}
