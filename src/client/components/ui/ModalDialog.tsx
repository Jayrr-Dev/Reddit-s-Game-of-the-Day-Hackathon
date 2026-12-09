// ===================================================================
// MODAL DIALOG (ATOM)
// The one shared modal shell. It opens as soon as it mounts (native
// <dialog> showModal, so focus and Escape come free) and the parent
// unmounts it to close. Escape and a backdrop tap both call onDismiss.
// The title (and any header) is pinned on top and the actions at the
// bottom; only the body between them scrolls when it runs long.
// ConfirmDialog and the tutorial guide are built on it.
// ===================================================================

import { FantasyOrnament } from './FantasyOrnament';
import './fantasyFrame.css';
import { useEffect, useId, useRef, type ReactNode } from 'react';

// --- STYLES ---
/** The shared look of every menu modal (Settings uses it too). */
export const MODAL_DIALOG_CLASSES =
  'fixed inset-0 m-auto max-h-[calc(100%-1.5rem)] w-[min(22rem,calc(100%-1.5rem))] overflow-y-auto overscroll-contain fantasy-float fantasy-modal p-0 backdrop:bg-black/65';

// --- TYPES ---
type ModalDialogProps = {
  title: string;
  /** Small text beside the title, such as "Step 1 of 4". */
  subtitle?: string | undefined;
  /** Pinned under the title, above the scrolling body (e.g. tabs). */
  header?: ReactNode;
  children?: ReactNode;
  /** The button row under the body. */
  actions?: ReactNode;
  showClose?: boolean;
  onDismiss: () => void;
  /** A wider sheet for reading lists (the Mechanics library). */
  isWide?: boolean;
  /** Grows past the standard width to fit one-line content and buttons. */
  fitsContent?: boolean;
};

// The standard and wide sheet widths (both keep a gutter on phones).
const WIDTH_CLASS = 'w-[min(22rem,calc(100%-1.5rem))]';
const WIDE_WIDTH_CLASS = 'w-[min(40rem,calc(100%-1.5rem))]';
const FIT_WIDTH_CLASS = 'w-max min-w-[min(22rem,calc(100%-1.5rem))] max-w-[calc(100%-1.5rem)]';

// --- COMPONENT ---
/** Renders an open modal with a title, a body and a row of actions. */
export const ModalDialog = ({ title, subtitle, header, children, actions, onDismiss, showClose = false, isWide = false, fitsContent = false }: ModalDialogProps) => {
  const widthClass = isWide ? WIDE_WIDTH_CLASS : fitsContent ? FIT_WIDTH_CLASS : WIDTH_CLASS;
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Open on mount; close on unmount so the top layer never keeps a ghost.
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      // pointer-events-auto: a modal opened from a click-through HUD row (pointer-events:none, like the
      // player status row) would otherwise inherit it, ignore every click and lock the screen.
      className={MODAL_DIALOG_CLASSES.replace(WIDTH_CLASS, widthClass) + ' pointer-events-auto open:flex open:flex-col'}
      onCancel={event => { event.preventDefault(); event.stopPropagation(); onDismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}
    >
      <FantasyOrnament />
      <header className={`relative grid shrink-0 gap-3 pt-4 pb-3 text-center ${showClose ? 'px-11' : 'px-4'}`}>
        <h2 id={titleId} className="font-display text-lg font-black uppercase tracking-wider text-accent">
          {title}
          {subtitle && <small className="ml-2 font-body text-xs font-normal normal-case tracking-normal text-ink-muted">{subtitle}</small>}
        </h2>
        {showClose && <button type="button" aria-label="Close" onClick={onDismiss} autoFocus
          className="absolute right-2 top-2 grid size-8 cursor-pointer place-items-center rounded text-xl leading-none text-ink-muted hover:text-accent focus-visible:outline focus-visible:outline-accent">
          <span aria-hidden="true">&times;</span>
        </button>}
        {header && <div className="text-sm text-ink-muted">{header}</div>}
      </header>
      {children && (
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 text-center text-sm text-ink-muted ${actions ? '' : 'pb-4'}`}>
          {children}
        </div>
      )}
      {actions && <footer className="grid shrink-0 grid-cols-2 gap-2 px-4 pt-3 pb-4">{actions}</footer>}
    </dialog>
  );
};
