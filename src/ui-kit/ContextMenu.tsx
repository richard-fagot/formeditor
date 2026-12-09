import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';

export interface ContextMenuItem {
  label: string;
  /** Raccourci (ou pastille) affiché à droite. */
  hint?: ReactNode;
  disabled?: boolean;
  testId?: string;
  onSelect(): void;
  /** Clic droit sur l'item (EVO-030-015) ; sans lui, le clic droit est sans effet. */
  onContextMenu?(e: ReactMouseEvent): void;
}

interface Props {
  at?: { x: number; y: number };
  items: ContextMenuItem[];
  onClose(): void;
  /** Ouvert au clavier ou par un bouton : focus sur le premier item, rendu à l'élément précédent à la fermeture. */
  autoFocus?: boolean;
  /** Élément dont le clic ne ferme pas le menu (son bouton d'ouverture, qui le referme lui-même). */
  anchor?: HTMLElement | null;
  label?: string;
}

/** Menu positionné en un point ; se ferme au clic extérieur, à Échap ou après un choix. Flèches, Début, Fin : parcours. */
export function ContextMenu({ at, items, onClose, autoFocus, anchor, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!at) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && !anchor?.contains(e.target as Node) && onClose();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('mousedown', down, true);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('mousedown', down, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [at, onClose, anchor]);
  const open = !!at;
  useEffect(() => {
    if (!open || !autoFocus) return;
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const menu = ref.current;
    return () => {
      if (menu?.contains(document.activeElement) || document.activeElement === document.body) previous?.focus();
    };
  }, [open, autoFocus]);
  if (!at) return null;
  const onKeyDown = (e: ReactKeyboardEvent) => {
    const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    if (!buttons.length) return;
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const target = e.key === 'ArrowDown' ? (i + 1) % buttons.length
      : e.key === 'ArrowUp' ? (i - 1 + buttons.length) % buttons.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : -1;
    if (target < 0) return;
    e.preventDefault();
    buttons[target]!.focus();
  };
  return (
    <div ref={ref} role="menu" aria-label={label} onKeyDown={onKeyDown}
      className="fixed z-50 min-w-44 overflow-y-auto rounded-md border border-slate-200 bg-white py-1 text-sm shadow-lg"
      style={{ left: at.x, top: at.y, maxHeight: `calc(100vh - ${at.y + 8}px)` }}
      onContextMenu={(e) => e.preventDefault()}>
      {items.map((it, i) => (
        <button key={i} type="button" role="menuitem" disabled={it.disabled} data-testid={it.testId}
          className="flex w-full items-center justify-between gap-4 px-3 py-1 text-left text-slate-700 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none disabled:opacity-40"
          onContextMenu={it.onContextMenu}
          onClick={() => {
            onClose();
            it.onSelect();
          }}>
          <span>{it.label}</span>
          {it.hint && <span className="text-xs text-slate-400">{it.hint}</span>}
        </button>
      ))}
    </div>
  );
}
