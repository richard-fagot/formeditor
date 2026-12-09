import { useCallback, useEffect, useLayoutEffect, useRef, useState, type WheelEvent } from 'react';

/**
 * Défilement horizontal de la bande d'onglets (EVO-030-003 à 006) : molette, flèches aux bords où des onglets
 * sont cachés (aucune quand tout tient), onglet actif amené entièrement dans la vue.
 */
export function useTabScroll(active: string, tabs: readonly string[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 0;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);
  /** Fait défiler la bande pour que l'onglet soit entièrement visible. */
  const reveal = useCallback((id: string) => {
    const el = ref.current;
    const tab = el ? [...el.querySelectorAll<HTMLElement>('[data-tab]')].find((x) => x.dataset.tab === id) : undefined;
    if (el && tab) {
      // Positions à l'écran (largeurs fractionnaires), arrondies vers l'extérieur.
      const box = el.getBoundingClientRect();
      const r = tab.getBoundingClientRect();
      if (r.left < box.left) el.scrollLeft -= Math.ceil(box.left - r.left);
      else if (r.right > box.right) el.scrollLeft += Math.ceil(r.right - box.right);
    }
    update();
  }, [update]);
  useLayoutEffect(() => reveal(active), [active, tabs, reveal]);
  const onWheel = (e: WheelEvent) => {
    const el = ref.current;
    if (!el || !e.deltaY || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft += e.deltaY;
  };
  const by = (direction: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8 });
  };
  return { ref, left: edges.left, right: edges.right, update, onWheel, by, reveal };
}
