// --- ENERGY TRAY ---
import { characterBonuses, withBorrowedStats, type Equipment, type TraitNodes, type Traits } from '../../../../shared/game/character';
import type { BorrowedStats } from '../../../../shared/game/borrowedPowers';

// --- CONSTANTS ---
const MAX_VISIBLE_PIPS = 6;
const PIP_SHAPE = 'size-3 rounded-full border border-black';
const LIT_PIP = 'bg-energy shadow-[0_0_6px_var(--color-energy)]';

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
  infinite = false,
  reserve,
  traits,
  traitNodes,
  equipment,
  borrowedStats,
}: {
  inspectable?: boolean;
  energy: number;
  infinite?: boolean;
  reserve: number;
  traits?: Partial<Traits> | undefined;
  traitNodes?: TraitNodes | undefined;
  equipment?: Equipment | undefined;
  borrowedStats?: BorrowedStats | undefined;
}) => {
  const { startingEnergy, retainEnergy, maxEnergy } = withBorrowedStats(characterBonuses(traits, equipment, traitNodes), borrowedStats);
  const { pipCount, litPips, litReserve } = trayFill(energy, reserve, startingEnergy, retainEnergy);
  const showCount = pipCount + retainEnergy > MAX_VISIBLE_PIPS;
  const Tray = inspectable ? 'button' : 'div';
  return (
    <Tray
      role={inspectable ? undefined : 'img'}
      className="table-pips flex items-center"
      data-inspectable={inspectable || undefined}
      aria-label={infinite ? 'Infinite energy' : `${energy} of ${maxEnergy} energy, ${reserve} stored, retains up to ${retainEnergy}`}
    >
      {infinite ? <strong aria-hidden="true" className="text-lg leading-none text-energy">&#8734;</strong> : showCount ? <strong className="text-sm leading-none text-energy tabular-nums">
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
    </Tray>
  );
};
