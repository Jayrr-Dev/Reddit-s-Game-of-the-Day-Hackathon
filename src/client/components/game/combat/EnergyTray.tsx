// --- ENERGY TRAY ---
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { equipmentValue } from '../../../../shared/game/equipmentCatalog';
import { combatantBonuses } from '../../../../shared/game/combatant';
import type { Combatant } from '../../../../shared/game/types';
import { useGainPops } from '../../../hooks/useGainPops';
import { Glyph } from '../../ui/Glyph';
import { Tooltip } from '../../ui/Tooltip';
import type { EnergyDetails } from '../../../../shared/game/energyDetails';
import { EnergyDetailsBody } from './EnergyDetailsTip';

// --- CONSTANTS ---
/**
 * Most orbs (pips + reserve slots) that fit on one line over the HP bar on
 * a phone (measured at 360 px wide). Past this, phones swap the orbs for
 * the "7 / 15" count; wider screens keep showing orbs (see .table-pips-count).
 */
const PHONE_MAX_PIPS = 14;
const PIP_SHAPE = 'table-pip size-3 rounded-full border border-black';
const LIT_PIP = 'bg-energy shadow-[0_0_6px_var(--color-energy)]';
/** Black stroke drawn under the fill so the gold count reads like the other battle numbers. */
const COUNT_OUTLINE = '[paint-order:stroke_fill] [-webkit-text-stroke:3px_black]';

// --- HELPERS ---
/**
 * How many pips and reserve slots are lit. Energy fills the normal pips
 * first (the turn's own, plus any extra a card gave), then the reserve
 * slots, so the carried point is the first one spent. Between turns
 * the stored `reserve` lights its slots.
 */
const trayFill = (energy: number, reserve: number, startingEnergy: number, retainEnergy: number) => {
  const extra = Math.max(0, energy - startingEnergy - retainEnergy);
  const pipCount = startingEnergy + extra;
  const litPips = Math.min(energy, pipCount);
  const litReserve = Math.min(
    retainEnergy,
    Math.max(0, energy - pipCount) + reserve
  );
  return {
    pipCount,
    litPips,
    litReserve,
  };
};

// --- POP LAYER ---
/** Table layer that sits above the HP bar, unit plates and stats (see CombatView). */
const POP_LAYER_SELECTOR = '.energy-pop-layer';

type PopAnchor = { layer: HTMLElement; box: CSSProperties };

/**
 * Finds the table's pop layer and where the tray sits inside it, measured
 * when pops appear. The tray lives in the hand console, whose stacking
 * context (--combat-layer-hud) traps a pop drawn inside it under later
 * table effects, so pops draw in their own higher layer. Dividing by the
 * layer's scale keeps the box right if the table is CSS-scaled.
 */
const usePopAnchor = (trayRef: RefObject<HTMLElement | null>, hasPops: boolean): PopAnchor | null => {
  const [anchor, setAnchor] = useState<PopAnchor | null>(null);
  useLayoutEffect(() => {
    if (!hasPops) return;
    const tray = trayRef.current;
    const layer = tray?.closest('.dueling-table')?.querySelector<HTMLElement>(POP_LAYER_SELECTOR);
    if (!tray || !layer) return setAnchor(null);
    const trayBox = tray.getBoundingClientRect();
    const layerBox = layer.getBoundingClientRect();
    const scale = layer.offsetWidth ? layerBox.width / layer.offsetWidth : 1;
    setAnchor({
      layer,
      box: {
        left: (trayBox.left - layerBox.left) / scale,
        top: (trayBox.top - layerBox.top) / scale,
        width: trayBox.width / scale,
        height: trayBox.height / scale,
      },
    });
  }, [hasPops, trayRef]);
  return anchor;
};

/** Draws the pops on the top layer over the tray, or in place when no layer exists. */
const TrayPops = ({ anchor, children }: { anchor: PopAnchor | null; children: ReactNode }) =>
  anchor
    ? createPortal(<div className="pointer-events-none absolute" style={anchor.box}>{children}</div>, anchor.layer)
    : <>{children}</>;

// --- COMPONENT ---
/** Renders the energy pips and the reserve slots in their tray. */
export const EnergyTray = ({
  inspectable = false,
  energy,
  energySpent,
  manualPlays = 0,
  bonusEnergyGained,
  infinite = false,
  reserve,
  player,
  details,
}: {
  inspectable?: boolean;
  energy: number;
  energySpent: number;
  manualPlays?: number | undefined;
  bonusEnergyGained: number;
  infinite?: boolean;
  reserve: number;
  /** The villain in combat; energy limits come from the same stats combat uses. */
  player: Combatant;
  /** Per-turn gain, cap and Reserve with their sources; shown on hover or tap. */
  details?: EnergyDetails | undefined;
}) => {
  const { equipment } = player;
  const { startingEnergy, retainEnergy, maxEnergy } = combatantBonuses(player);
  const { pipCount, litPips, litReserve } = trayFill(energy, reserve, startingEnergy, retainEnergy);
  const gains = useGainPops(bonusEnergyGained);
  const spends = useGainPops(energySpent);
  const trayRef = useRef<HTMLElement>(null);
  const popAnchor = usePopAnchor(trayRef, !infinite && (gains.length > 0 || spends.length > 0));
  const hasPhoneCount = pipCount + retainEnergy > PHONE_MAX_PIPS;
  const Tray = inspectable ? 'button' : 'div';
  const tray = (
    <Tray
      ref={trayRef as RefObject<HTMLButtonElement & HTMLDivElement>}
      role={inspectable ? undefined : 'img'}
      className="table-pips relative flex items-center"
      data-inspectable={inspectable || undefined}
      data-phone-count={hasPhoneCount || undefined}
      aria-label={infinite ? 'Infinite energy' : `${energy} of ${maxEnergy} energy, ${reserve} stored, retains up to ${retainEnergy}`}
    >
      {infinite ? <strong aria-hidden="true" className={`text-lg leading-none text-energy ${COUNT_OUTLINE}`}>&#8734;</strong> : <>
      {/* PHONE COUNT: rendered only past PHONE_MAX_PIPS; CSS shows it (and hides the orbs) on phone widths only */}
      {hasPhoneCount && <strong className={`table-pips-count text-sm leading-none text-energy tabular-nums ${COUNT_OUTLINE}`}>
        {reserve ? `${reserve} held` : `${energy} / ${maxEnergy}`}
      </strong>}
      {Array.from({ length: pipCount }, (_, index) => (
        <span
          key={index}
          className={`${PIP_SHAPE} ${index < litPips ? LIT_PIP : 'bg-transparent'}`}
        />
      ))}
      {/* RESERVE SLOTS: a grey ring, filled gold while it holds energy */}
      {Array.from({ length: retainEnergy }, (_, index) => (
        <span
          key={`reserve-${index}`}
          className={`${PIP_SHAPE} ${index < litReserve ? LIT_PIP : 'bg-transparent'}`}
        />
      ))}
      </>}
      {(equipmentValue(equipment, 'thirdDraw') || equipmentValue(equipment, 'bloodToll')) > 0 && <span className="ml-1 text-xs tabular-nums text-ink" title="Manual card plays this turn; the reward triggers once at three." aria-label={Math.min(3, manualPlays) + ' of 3 manual plays'}>{Math.min(3, manualPlays)}/3</span>}
      <TrayPops anchor={popAnchor}>
      {!infinite && spends.map((spend, index) => (
        <strong key={spend.id} aria-hidden="true" className="table-energy-spend motion-safe:animate-gain-float" style={{ marginBottom: index * 14 }}>
          -{spend.amount} Energy
        </strong>
      ))}
      {!infinite && gains.map((gain, index) => (
        <strong key={gain.id} aria-hidden="true" className="pointer-events-none absolute bottom-full right-0 z-10 flex items-center gap-0.5 whitespace-nowrap text-sm font-black leading-none text-energy tabular-nums drop-shadow-[0_1px_2px_black] motion-safe:animate-gain-float" style={{ marginBottom: index * 14 }}>
          <Glyph name="bolt" className="size-[0.9em]" />
          {`+${gain.amount}`}
        </strong>
      ))}
      </TrayPops>
    </Tray>
  );
  // DETAILS TIP: hover with a mouse, tap on touch (inline Reddit posts are tap-only).
  if (!details || infinite) return tray;
  return (
    <span data-tooltip-size="medium" className="inline-flex">
      <Tooltip opensOn="hover-or-tap" content={{
        title: 'Energy',
        description: `${details.energy} of ${details.max.total} Energy. Gain ${details.perTurn.total} per turn. Reserve ${details.reserve} of ${details.reserveSlots.total}.`,
        body: <EnergyDetailsBody details={details} />,
      }}>{tray}</Tooltip>
    </span>
  );
};
