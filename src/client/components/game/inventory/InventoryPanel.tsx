// ===================================================================
// INVENTORY PANEL
// An arrangeable RPG bag: the backpack and its four-slot equipment belt.
// Wearing jewelry stays on the Equipment tab.
// Drag to move a stack, or tap it to see its details.
// ===================================================================
import { useContext, useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { stackKey, type InventoryOwner, type InventorySlot } from '../../../../shared/game/inventory';
import type { BagArea } from '../../../../shared/game/bagLayout';
import { Button } from '../../ui/Button';
import { Glyph } from '../../ui/Glyph';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { HEX_BOX, itemQuantity, PANDORA_BOX_ITEM, type ItemBag } from '../../../../shared/game/items';
import { HexBoxOpener } from '../hexBoxOpener';
import { ModalDialog } from '../../ui/ModalDialog';
import { SlotShell } from './BagSlots';
import { BagRulesInfo } from './BeltRulesInfo';
import { slotLook } from './slotLooks';
import { usePointerDrag } from '../../../hooks/usePointerDrag';
import { BAG_ZONE_ATTRIBUTE, targetOf, useBagActions, zoneOf, type BagHandlers, type BagTarget } from './useBagActions';
import { BELT_SLOTS } from '../../../../shared/constants/game';
import { MAX_BACKPACK_SLOTS } from '../../../../shared/game/capacityUpgrades';
import './inventory.css';

// --- TYPES ---
type Actions = ReturnType<typeof useBagActions>;
/** Drag state and helpers every square needs. */
type Dnd = {
  overZone: string | null;
  /** Starts a drag of one stack. */
  pressFor: (key: string) => (event: PointerEvent) => void;
  /** Wraps a tap so the release that ends a drag isn't also a tap. */
  onTap: (tap: () => void) => () => void;
};
/** onOpenBox is only passed where boxes may be opened (Profile, outside a run). */
type PanelProps = BagHandlers & { owner: InventoryOwner; onOpenBox?: (() => void) | undefined;
  atRisk?: readonly string[] | undefined; pendingItems?: ItemBag | undefined };

// --- BAG AREA ---
/** One grid of bag cells (the backpack or the belt). */
const BagGrid = ({ area, actions, dnd, className, onInfo, atRisk, children, start = 0, end, ariaLabel }: {
  area: BagArea;
  actions: Actions;
  dnd: Dnd;
  className: string;
  atRisk: ReadonlySet<string>;
  onInfo: (stack: InventorySlot) => void;
  children?: ReactNode;
  ariaLabel?: string;
  start?: number;
  end?: number;
}) => (
  <div className={className} role={ariaLabel ? "group" : undefined} aria-label={ariaLabel}>
    {actions.bag[area].slice(start, end).map((key, offset) => {
      const index = start + offset;
      const stack = actions.stackOf(key);
      const cell: BagTarget = { kind: 'cell', cell: { area, index } };
      return (
        <SlotShell
          key={index}
          zone={zoneOf(cell)}
          isOver={(area === 'belt' || actions.allowRepack) && dnd.overZone === zoneOf(cell)}
          onPress={key ? dnd.pressFor(key) : undefined}
          stack={stack}
          atRisk={!!key && atRisk.has(key)}
          label={stack ? `${stack.name}, ${stack.quantity}${stack.kind === 'jewelry' && stack.equipped ? ', equipped' : ''}` : `Empty ${area} slot ${index + 1}`}
          isSelected={!!key && key === (actions.selected && stackKey(actions.selected))}
          onTap={dnd.onTap(() => actions.tap(key))}
          onInfo={stack ? () => onInfo(stack) : undefined}
        />
      );
    })}
    {children}
  </div>
);

// --- DETAILS ---
/** On-demand details leave the bag and collection easy to scan. */
const InventoryDetails = ({ stack, onClose, onOpenBox, isPending }: { stack: InventorySlot; onClose: () => void; onOpenBox?: (() => void) | undefined; isPending: boolean }) => {
  const look = slotLook(stack);
  const canOpen = !isPending && stack.kind === 'item' && stack.id === PANDORA_BOX_ITEM && stack.quantity > 0 && onOpenBox;
  // The Hex Box is only usable inside a Story run, where HexBoxControl provides the opener.
  const openHexBox = useContext(HexBoxOpener);
  const canUseHexBox = !isPending && stack.kind === 'item' && stack.id === HEX_BOX && stack.quantity > 0 && openHexBox;
  return <ModalDialog title={stack.name} onDismiss={onClose} showClose>
    <div className="inv-item-inspection">
    {stack.kind === 'jewelry' ? look.details : <div className="item-info-popover-copy">
      <p>{look.subtitle}</p>{look.details}
      {canOpen && <Button variant="menuPrimary" className="mt-2 w-full" onClick={() => { onClose(); onOpenBox(); }}>Open Box</Button>}
      {canUseHexBox && <Button variant="menuPrimary" className="mt-2 w-full" onClick={() => { onClose(); openHexBox(); }}>Use Hex Box</Button>}
    </div>}
    </div>
  </ModalDialog>;
};

// --- PANEL ---
/** The whole Inventory tab, read from and saved to the player's profile. */
export const InventoryPanel = ({ owner, onOpenBox, atRisk = [], pendingItems = {}, ...handlers }: PanelProps) => {
  const [trashing, setTrashing] = useState<InventorySlot | undefined>();
  const [inspected, setInspected] = useState<InventorySlot>();
  const inspect = setInspected;
  const [blockedMove, setBlockedMove] = useState(0);
  useEffect(() => {
    if (!blockedMove) return;
    const clear = window.setTimeout(() => setBlockedMove(0), 3200);
    return () => window.clearTimeout(clear);
  }, [blockedMove]);
  const isPending = (stack: InventorySlot) => stack.kind === 'item' && itemQuantity(pendingItems, stack.id) > 0;
  const risk = new Set(atRisk);
  const actions = useBagActions(owner, { ...handlers, onTrash: stack => { if (!isPending(stack)) setTrashing(stack); }, onBlockedMove: () => setBlockedMove(n => n + 1) });
  const used = actions.bag.backpack.filter((key) => key !== null).length;
  const { drag, startPress, consumeDrag } = usePointerDrag<string>(BAG_ZONE_ATTRIBUTE, (key, zone) => {
    const stack = actions.stackOf(key);
    const target = targetOf(zone);
    if (stack && target) actions.drop(stack, target);
  });
  const dnd: Dnd = {
    overZone: drag?.over ?? null,
    pressFor: startPress,
    onTap: (tap) => () => { if (!consumeDrag()) tap(); },
  };
  const dragged = drag && actions.stackOf(drag.item);
  const lockedSlots = Math.max(0, MAX_BACKPACK_SLOTS - actions.capacity);
  const hasOverflow = actions.bag.backpack.length > actions.capacity;
  return (
    <div className="inv-panel" data-overburden={risk.size > 0 || undefined}>
      <section className="cs-paper inv-bag" aria-label="Backpack">
        <h3 className="inv-bag-heading">
          <span>Backpack <span className="cs-inventory-count">{used}/{actions.capacity}</span></span>
          <span className="inv-backpack-heading-end">
            <span className="inv-max-slots">Max {MAX_BACKPACK_SLOTS} slots</span>
            <BagRulesInfo area="backpack" />
          </span>
        </h3>
        {risk.size > 0 && <p className="inv-overburden" role="status"><strong>OVERBURDEN</strong>
          <span>Red loot is lost when the run ends. Make room to keep it.</span></p>}
        <div className="cs-compartment inv-layout">
          <div className="inv-storage">
            <BagGrid area="backpack" end={actions.capacity} actions={actions} atRisk={risk} dnd={dnd} onInfo={inspect} className="inv-backpack">
              {Array.from({ length: lockedSlots }, (_, i) => (
                <div key={i} className="inv-cell inv-locked" aria-hidden="true">
                  <Glyph name="padlock" />
                </div>
              ))}
            </BagGrid>
            {hasOverflow && <>
              <p className="inv-bag-hint">Overflow</p>
              <BagGrid area="backpack" start={actions.capacity} actions={actions} atRisk={risk} dnd={dnd} onInfo={inspect} className="inv-backpack" />
            </>}
          </div>
          <div className="inv-footer">
            <div className="inv-actions">
              <button type="button" aria-label="Sort backpack" disabled={!actions.allowRepack} onClick={actions.sort}>Sort</button>
              <button type="button" disabled={!actions.allowRepack} onClick={actions.clear}>Clear</button>
              {actions.selected && <button type="button" className="inv-trash-action" aria-haspopup="dialog"
                title={actions.selected.isTrashable && !isPending(actions.selected) ? 'Trash selected item' : 'This item cannot be trashed'}
                disabled={!actions.selected.isTrashable || isPending(actions.selected)} onClick={actions.tapTrash}>
                <Glyph name="trash" aria-hidden="true" />
                Trash
              </button>}
            </div>
            {lockedSlots > 0 && <span className="inv-lock-count">{lockedSlots} locked</span>}
          </div>
          {blockedMove > 0 && <p className="inv-bag-toast" key={blockedMove} role="status">
            You can repack at a rest stop, inn, shop, or shrine.
          </p>}
        </div>
      </section>
      <BagGrid area="belt" actions={actions} atRisk={risk} dnd={dnd} onInfo={inspect} className="inv-belt" ariaLabel="Belt slots">
        <div className="inv-belt-label">
          <span>Belt <span className="inv-belt-count">{actions.bag.belt.filter(key => key !== null).length}/{BELT_SLOTS}</span></span>
          <BagRulesInfo area="belt" />
        </div>
      </BagGrid>
      {inspected && <InventoryDetails stack={inspected} onOpenBox={onOpenBox} isPending={isPending(inspected)} onClose={() => setInspected(undefined)} />}
      {/* DRAG GHOST: the dragged stack's picture follows the pointer. */}
      {drag && dragged && (
        <div className="inv-cell inv-ghost" data-kind={dragged.kind} aria-hidden="true" style={{ left: drag.x, top: drag.y }}>
          <div className="inv-art" inert>{slotLook(dragged).icon}</div>
        </div>
      )}
      {trashing && (
        <ConfirmDialog
          title={`Trash ${trashing.name}?`}
          confirmLabel="Trash"
          cancelLabel="Keep"
          onCancel={() => setTrashing(undefined)}
          onConfirm={() => { if (!isPending(trashing)) handlers.onTrash(trashing); setTrashing(undefined); }}
        >
          {trashing.quantity > 1 ? `All ${trashing.quantity} are destroyed.` : 'It is destroyed.'} This can’t be undone.
        </ConfirmDialog>
      )}
    </div>
  );
};
