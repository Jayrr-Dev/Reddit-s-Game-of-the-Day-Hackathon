// --- ENERGY TRAY ---
import { equipmentValue } from '../../../../shared/game/equipmentCatalog';
import { combatantBonuses } from '../../../../shared/game/combatant';
import type { Combatant } from '../../../../shared/game/types';
import { useGainPops } from '../../../hooks/useGainPops';
import { Glyph } from '../../ui/Glyph';

// --- CONSTANTS ---
const MAX_VISIBLE_PIPS = 6;
const PIP_SHAPE = 'size-3 rounded-full border border-black';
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
}) => {
  const { equipment } = player;
  const { startingEnergy, retainEnergy, maxEnergy } = combatantBonuses(player);
  const { pipCount, litPips, litReserve } = trayFill(energy, reserve, startingEnergy, retainEnergy);
  const gains = useGainPops(bonusEnergyGained);
  const spends = useGainPops(energySpent);
  const showCount = pipCount + retainEnergy > MAX_VISIBLE_PIPS;
  const Tray = inspectable ? 'button' : 'div';
  return (
    <Tray
      role={inspectable ? undefined : 'img'}
      className="table-pips relative flex items-center"
      data-inspectable={inspectable || undefined}
      aria-label={infinite ? 'Infinite energy' : `${energy} of ${maxEnergy} energy, ${reserve} stored, retains up to ${retainEnergy}`}
    >
      {infinite ? <strong aria-hidden="true" className={`text-lg leading-none text-energy ${COUNT_OUTLINE}`}>&#8734;</strong> : showCount ? <strong className={`text-sm leading-none text-energy tabular-nums ${COUNT_OUTLINE}`}>
        {reserve ? `${reserve} held` : `${energy} / ${maxEnergy}`}
      </strong> : <>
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
          title="Reserve: unspent energy carries over to your next turn"
          className={`${PIP_SHAPE} ${index < litReserve ? LIT_PIP : 'bg-transparent'}`}
        />
      ))}
      </>}
      {(equipmentValue(equipment, 'thirdDraw') || equipmentValue(equipment, 'bloodToll')) > 0 && <span className="ml-1 text-xs tabular-nums text-ink" title="Manual card plays this turn; the reward triggers once at three." aria-label={Math.min(3, manualPlays) + ' of 3 manual plays'}>{Math.min(3, manualPlays)}/3</span>}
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
    </Tray>
  );
};
