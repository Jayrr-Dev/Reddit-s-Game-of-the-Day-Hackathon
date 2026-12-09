// ===================================================================
// TOOLTIP (ATOM)
// A small label that names what you're pointing at, styled like a
// shadcn tooltip: dark, rounded, thin border, soft shadow, with an
// arrow. It shows after a short hover with a mouse, or on a long press
// with a finger, and hides when the pointer leaves or lifts. A
// click-to-open one (opensOn "click", e.g. unit chips) is a popover:
// one click or tap opens it, clicking it again or anywhere else
// closes it. Rendered
// in a portal with fixed positioning so the battlefield's clipping
// can't cut it off; it sits above the trigger (below when there's no
// room) and is kept inside the screen.
// ===================================================================

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import './fantasyFrame.css';
import { FantasyOrnament } from './FantasyOrnament';
import { createPortal } from 'react-dom';
import { Glyph } from './Glyph';
import { RichText, type BoostedNumber } from './RichText';
import { lookOfTerm } from '../../content/glossaryLooks';
import { statusTooltipCategory, type StatusTooltipCategory } from '../../../shared/game/describe';
import type { Look } from '../../content/visuals';
import {
  placeFloating,
  placeMeasuredFloating,
  TRIGGER_GAP,
  type FloatingViewport,
  type MeasuredFloatingPlacement,
  type FloatingPlacement,
} from '../../lib/floatingPlacement';

/** Opts inspection cards into keyboard access for inline rule definitions. */
export const TooltipKeyboardAccess = createContext(false);

// --- TYPES ---
export type TooltipContent = {
  title: string;
  /** Glossary markup: a line per bullet, **bold** words (RichText). */
  description?: string;
  boostedNumber?: BoostedNumber | undefined;
  /** Flavour text: one muted italic line under the description. */
  flavor?: string | undefined;
  /** 'gold' draws the flavour line in gold (Godly Blessing). */
  flavorTone?: 'gold' | undefined;
  /** The title's icon and colour; a glossary word finds its own. */
  look?: Look;
  /** Signature move titles use the same gold shimmer as the intent. */
  signatureTitle?: boolean;
  /**
   * Formatted content drawn in place of `description` (an intent's
   * coloured effect lines); `description` still names it for screen readers.
   */
  body?: ReactNode;
  action?: { label: string; onSelect: () => void } | undefined;
};

type TooltipSize = 'default' | 'medium' | 'large';
type Placement = FloatingPlacement & { width: number; size: TooltipSize };
type MeasuredPlacement = MeasuredFloatingPlacement & { width: number; scroll: boolean };
const TITLE_SIZE: Record<TooltipSize, string> = { default: 'text-xs', medium: 'text-[15px]', large: 'text-lg' };

// --- CONSTANTS ---
/** Hover delay before showing with a mouse (ms). */
const CATEGORY_TONE: Record<StatusTooltipCategory, string> = {
  'Stacking Buff': 'text-[#8ab9ff]',
  'Elemental': 'text-amber-300',
  'Status Effect': 'text-ink-muted',
  'Curse': 'uppercase text-blood',
};
const HOVER_DELAY_MS = 150;
/** How long a finger must rest on the trigger to show it (ms). */
const LONG_PRESS_MS = 400;
/** Most the label may be wide (px); it is placed before it renders. */
const MAX_WIDTH = 200;
/** A wider panel keeps the three Hex rules readable at inline game widths. */
const HEX_WIDTH = 248;
/** Below this much room above the trigger, show it underneath. */
const MIN_ROOM_ABOVE = 70;
/** A popover (a glossary entry, several lines) needs more room above. */
const POPOVER_MIN_ROOM_ABOVE = 150;
/** Leave room for wrapped rules and icons at the narrowest game width. */
const HEX_MIN_ROOM_ABOVE = 180;

/** The portal uses the same width as its placement, including on phones. */
const placementFor = (trigger: Element, title: string, isPopover: boolean, gap: number): Placement => {
  const requested = trigger.closest('[data-tooltip-size]')?.getAttribute('data-tooltip-size');
  const size = requested === 'medium' || requested === 'large' ? requested : 'default';
  const isHex = title === 'Hex';
  const width = Math.min(size === 'large' ? 272 : isHex ? HEX_WIDTH : size === 'medium' ? 240 : MAX_WIDTH, window.innerWidth - 16);
  const room = size === 'large' ? 200 : size === 'medium' || isHex ? HEX_MIN_ROOM_ABOVE : isPopover ? POPOVER_MIN_ROOM_ABOVE : MIN_ROOM_ABOVE;
  return { ...placeFloating(trigger.getBoundingClientRect(), width, room + gap - TRIGGER_GAP, gap), width, size };
};

// --- SUBCOMPONENTS ---
/** The bold title, in its term's colour with its icon when it has one. */
export const TooltipTitle = ({
  title,
  look,
  signature,
  size = 'default',
}: {
  title: string;
  look: Look | undefined;
  signature?: boolean | undefined;
  size?: TooltipSize;
}) => (
  <p
    data-signature-ink={signature || undefined}
    className={`flex items-center gap-1 ${TITLE_SIZE[size]} font-bold ${look?.toneClass ?? 'text-ink'}`}
  >
    {look && <Glyph name={look.glyph} className="size-3.5 shrink-0" />}
    {title}
  </p>
);

/**
 * The label and its arrow. It spans MAX_WIDTH but centres its content,
 * so a short label stays small and sits over its trigger.
 */
const TooltipLabel = ({
  content,
  placement,
  popoverRef,
  triggerRef,
  fitToViewport,
  gap,
}: {
  content: TooltipContent;
  placement: Placement;
  popoverRef?: RefObject<HTMLDivElement | null> | undefined;
  triggerRef: RefObject<HTMLSpanElement | null>;
  fitToViewport: boolean;
  gap: number;
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<MeasuredPlacement>();
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const body = bodyRef.current;
    const trigger = triggerRef.current;
    if (!fitToViewport || !panel || !body || !trigger) return;
    const visual = window.visualViewport;
    const update = () => {
      const top = visual?.offsetTop ?? 0;
      const left = visual?.offsetLeft ?? 0;
      const viewport: FloatingViewport = { top, left,
        right: Math.min(window.innerWidth, left + (visual?.width ?? window.innerWidth)),
        bottom: Math.min(window.innerHeight, top + (visual?.height ?? window.innerHeight)),
      };
      const idealWidth = placement.size === 'large' ? 272 : content.title === 'Hex' ? HEX_WIDTH : placement.size === 'medium' ? 240 : MAX_WIDTH;
      const width = Math.min(idealWidth, Math.max(1, viewport.right - viewport.left - 16));
      const style = getComputedStyle(panel);
      const trims = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const height = Math.ceil(body.offsetHeight + trims);
      const position = placeMeasuredFloating(trigger.getBoundingClientRect(), width, height, viewport, gap);
      const next = { ...position, width, scroll: height > position.maxHeight };
      setMeasured(old => old && Object.keys(next).every(key => old[key as keyof MeasuredPlacement] === next[key as keyof MeasuredPlacement]) ? old : next);
    };
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : undefined;
    observer?.observe(body);
    observer?.observe(trigger);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    visual?.addEventListener('resize', update);
    visual?.addEventListener('scroll', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      visual?.removeEventListener('resize', update);
      visual?.removeEventListener('scroll', update);
    };
  }, [content.title, fitToViewport, gap, placement.size, triggerRef]);
  const position = measured ?? placement;
  const category = statusTooltipCategory(content.title);
  return <div
    ref={popoverRef}
    role={content.action ? 'dialog' : 'tooltip'}
    aria-label={content.action ? content.title : undefined}
    className={`${content.action || measured?.scroll ? 'pointer-events-auto' : 'pointer-events-none'} fantasy-tooltip-host fixed z-[100] flex justify-center animate-tooltip-in ${!measured && placement.isAbove ? '-translate-y-full' : ''}`}
    data-tooltip-side={position.isAbove ? 'above' : 'below'}
    style={{ left: position.left, top: position.top, width: position.width, visibility: fitToViewport && !measured ? 'hidden' : undefined }}
  >
    <div ref={panelRef} className="fantasy-float fantasy-tooltip-panel relative min-w-0 px-2.5 py-1.5 text-left"
      style={measured?.scroll ? { maxHeight: measured.maxHeight, overflowY: 'auto' } : undefined}>
      <FantasyOrnament />
      <div ref={bodyRef}>
      <TooltipTitle
        title={content.title}
        look={content.look ?? lookOfTerm(content.title)}
        signature={content.signatureTitle}
        size={placement.size}
      />
      {content.body ? (
        <div className={`mt-1 leading-snug ${placement.size === 'large' ? 'text-base' : placement.size === 'medium' ? 'text-sm' : 'text-[11px]'}`}>{content.body}</div>
      ) : content.description && (
        <div className={placement.size === 'large'
          ? 'mt-1 text-base leading-snug text-ink [&_ul]:gap-1.5'
          : placement.size === 'medium'
          ? 'mt-1 text-sm leading-snug text-ink [&_ul]:gap-1'
          : content.title === 'Hex'
          ? 'mt-1 text-[13px] leading-snug text-ink [&_ul]:gap-1.5'
          : 'mt-0.5 text-[11px] leading-snug text-ink-muted'}>
          <RichText text={content.description} boostedNumber={content.boostedNumber} />
        </div>
      )}
      {content.flavor && <p className={`mt-1 italic leading-snug ${content.flavorTone === 'gold' ? 'godly-flavor' : 'text-ink-muted'} ${placement.size === 'large' ? 'text-base' : placement.size === 'medium' ? 'text-sm' : 'text-[11px]'}`} data-tooltip-flavor>{content.flavor}</p>}
      {category && <p data-tooltip-category className={"mt-1 text-right text-[10px] font-bold tracking-wide " + CATEGORY_TONE[category]}>{category}</p>}
      {content.action && <button type="button" className="mt-2 min-h-8 w-full rounded border border-edge bg-surface px-2 text-xs font-bold text-ink hover:text-accent focus-visible:outline focus-visible:outline-accent"
        onClick={content.action.onSelect}>{content.action.label}</button>}
      </div>
    </div>
    {/* ARROW: a rotated square sharing the label's border */}
    <span
      className={`fantasy-float-arrow absolute size-2 rotate-45 ${position.isAbove ? '-bottom-[3px] border-b border-r' : '-top-[3px] border-l border-t'}`}
      style={{ left: position.arrowLeft - 4 }}
    />
  </div>;
};

/**
 * Where the label renders: inside an open modal dialog or popover (both
 * sit in the top layer, above body, so a label portalled to body would
 * draw behind them, e.g. a keyword tip under a gift card preview),
 * otherwise in body. A trigger is only visible inside a popover while
 * that popover is open, so `[popover]` needs no open check.
 */
const labelHostOf = (trigger: Element | null): Element =>
  trigger?.closest('dialog[open], [popover]') ?? document.body;

// --- HOOKS ---
/**
 * Closes an open popover when the pointer goes down anywhere outside
 * its trigger (a press on the trigger itself toggles it instead).
 */
const useCloseOnOutsidePress = (
  isOpen: boolean,
  triggerRef: RefObject<HTMLSpanElement | null>,
  popoverRef: RefObject<HTMLDivElement | null>,
  close: () => void
) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onPress = (event: globalThis.PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) close();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, triggerRef, popoverRef, close]);
};

// --- COMPONENT ---
/**
 * Wraps `children` so hovering or long-pressing shows `content`, or
 * (opensOn "click") so a click or tap opens it as a popover.
 */
export const Tooltip = ({
  content,
  children,
  isInline = false,
  opensOn = 'hover',
  gap = TRIGGER_GAP,
  fitToViewport = false,
  triggerClassName = '',
}: {
  content: TooltipContent;
  children: ReactNode;
  /**
   * True for a word in running text: the trigger flows as text, so the
   * line never breaks between it and the full stop after it.
   */
  isInline?: boolean;
  /** "hover": hover or long press. "click": toggle. "hover-or-tap": hover or toggle on tap. */
  opensOn?: 'hover' | 'click' | 'hover-or-tap';
  /** Space between the label and the trigger (px). */
  gap?: number;
  /** Measure full content before positioning combat intent popovers. */
  fitToViewport?: boolean;
  /** Extra classes for the trigger box (e.g. to cover a whole card). */
  triggerClassName?: string;
}) => {
  const keyboardAccess = useContext(TooltipKeyboardAccess);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [labelHost, setLabelHost] = useState<Element | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  // True after a long press showed the label, so the finger lifting
  // doesn't also count as a tap on whatever is behind (a hero).
  const wasPressShownRef = useRef(false);

  // NEVER LEAVE A PENDING TIMER BEHIND
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const isPopover = opensOn === 'click';
  const tapsOpen = opensOn === 'hover-or-tap';
  const tappedOpen = useRef(false);
  useCloseOnOutsidePress((isPopover || tapsOpen) && placement !== null, triggerRef, popoverRef, () => {
    tappedOpen.current = false;
    setPlacement(null);
  });

  // Interactive card faces are already buttons. Use the button's own keyboard
  // focus rather than putting another tab stop inside it.
  useEffect(() => {
    if (!tapsOpen || keyboardAccess) return undefined;
    const trigger = triggerRef.current;
    const card = trigger?.closest('button');
    if (!trigger || !card) return undefined;

    const showOnKeyboardFocus = () => {
      if (!card.matches(':focus-visible')) return;
      setLabelHost(labelHostOf(trigger));
      setPlacement(placementFor(trigger, content.title, false, gap));
    };
    const dismiss = () => {
      window.clearTimeout(timerRef.current);
      tappedOpen.current = false;
      setPlacement(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss();
    };
    card.addEventListener('focus', showOnKeyboardFocus);
    card.addEventListener('blur', dismiss);
    card.addEventListener('keydown', onKey);
    return () => {
      card.removeEventListener('focus', showOnKeyboardFocus);
      card.removeEventListener('blur', dismiss);
      card.removeEventListener('keydown', onKey);
    };
  }, [tapsOpen, keyboardAccess, content.title, gap]);

  /** Shows the label after `delayMs`, unless the pointer leaves first. */
  const showAfter = (delayMs: number) => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      setLabelHost(labelHostOf(trigger));
      setPlacement(placementFor(trigger, content.title, false, gap));
    }, delayMs);
  };

  /** Hides the label (and cancels one that was about to show). */
  const hide = () => {
    window.clearTimeout(timerRef.current);
    tappedOpen.current = false;
    setPlacement(null);
  };

  /** A mouse hovers; a finger has to press and hold. */
  const onPointerDown = (event: PointerEvent) => {
    wasPressShownRef.current = false;
    if (event.pointerType === 'mouse') return;
    showAfter(LONG_PRESS_MS);
    window.setTimeout(() => {
      wasPressShownRef.current = true;
    }, LONG_PRESS_MS);
  };
  /** Swallows the tap that ends a long press. */
  const onClickCapture = (event: MouseEvent) => {
    if (!wasPressShownRef.current) return;
    event.stopPropagation();
    wasPressShownRef.current = false;
  };
  /** A mouse hovering with no button held (not one dragging a card). */
  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.buttons === 0)
      showAfter(HOVER_DELAY_MS);
  };

  /**
   * A popover opens on the press, not the click: heroes bob, so a small
   * chip can slip out from under the pointer before it lifts (and a
   * click needs press and release on the same element). The press
   * toggles it; the click that follows is swallowed so it isn't a tap
   * on the hero behind.
   */
  const togglePopover = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    setLabelHost(labelHostOf(trigger));
    const next = placementFor(trigger, content.title, true, gap);
    setPlacement((open) => open ? null : next);
  };
  const popoverHandlers = {
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      togglePopover();
    },
    onClick: (event: MouseEvent) => {
      event.stopPropagation();
      if (event.detail === 0) togglePopover();
    },
  };
  const hoverOrTapHandlers = {
    onPointerEnter,
    onPointerLeave: (event: PointerEvent) => { if (event.pointerType === 'mouse' && !tappedOpen.current) hide(); },
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0) return;
      // Don't send this press to the surrounding card's drag or activation handlers.
      event.stopPropagation();
      if (event.pointerType !== 'mouse') {
        tappedOpen.current = !placement;
        togglePopover();
      }
    },
    onClick: (event: MouseEvent) => {
      event.stopPropagation();
      if (event.detail === 0) togglePopover();
    },
    onDoubleClick: (event: MouseEvent) => event.stopPropagation(),
  };
  const hoverHandlers = {
    onPointerEnter,
    onPointerDown,
    onPointerLeave: hide,
    onPointerUp: hide,
    onPointerCancel: hide,
    onClickCapture,
  };

  return (
    <>
      <span
        ref={triggerRef}
        aria-label={
          content.description
            ? `${content.title}: ${content.description}`
            : content.title
        }
        {...(isPopover ? popoverHandlers : tapsOpen ? hoverOrTapHandlers : hoverHandlers)}
        {...(keyboardAccess && !isPopover ? {
          tabIndex: 0,
          onFocus: () => showAfter(0),
          onBlur: hide,
          onKeyDown: (event: ReactKeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); hide(); } },
        } : {})}
        onContextMenu={(event) => event.preventDefault()}
        className={`pointer-events-auto ${isInline ? 'inline' : 'inline-flex'} ${triggerClassName}`}
      >
        {children}
      </span>
      {placement &&
        createPortal(
          <TooltipLabel content={content} placement={placement} popoverRef={popoverRef}
            triggerRef={triggerRef} fitToViewport={fitToViewport} gap={gap} />,
          labelHost ?? document.body
        )}
    </>
  );
};
