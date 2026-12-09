import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ContextMenu, type ContextMenuItem } from './ContextMenu';
import { cn } from './cn';

/**
 * Bouton qui ouvre un menu déroulant sous lui (EVO-030) : clic, Entrée, Espace ou flèche bas ;
 * le menu (`ContextMenu`) se parcourt aux flèches et se ferme à Échap, au clic extérieur ou après un choix.
 */
export function MenuButton({ label, items, children, className, testId }: {
  label: string;
  /** Items calculés à l'ouverture ; `close` referme le menu (avant un menu contextuel sur un item, par exemple). */
  items: (close: () => void) => ContextMenuItem[];
  /** Contenu du bouton (libellé, icône, pastille) ; par défaut le libellé. */
  children?: ReactNode;
  className?: string;
  testId?: string;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<{ x: number; y: number }>();
  const close = useCallback(() => setAt(undefined), []);
  const open = () => {
    const r = button.current!.getBoundingClientRect();
    setAt({ x: r.left, y: r.bottom + 2 });
  };
  return (
    <>
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={!!at} data-testid={testId}
        className={cn('flex h-7 items-center gap-1 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-100', at && 'bg-slate-100', className)}
        onClick={() => (at ? close() : open())}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' || at) return;
          e.preventDefault();
          open();
        }}>
        {children ?? label}
        <span aria-hidden="true" className="text-[10px] text-slate-400">▾</span>
      </button>
      {at && <ContextMenu at={at} items={items(close)} onClose={close} autoFocus anchor={button.current} label={label} />}
    </>
  );
}
