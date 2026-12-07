// ===================================================================
// ENERGY DETAILS TIP
// The energy tray's tooltip body: Energy now, per-turn refill, max cap
// and Reserve slots, each with where its number comes from, then any
// one-off effects on the next refill (Mana Well, Strained, no carryover).
// ===================================================================

import type { ReactNode } from 'react';
import type { EnergyDetails, EnergyStatSplit } from '../../../../shared/game/energyDetails';

// --- HELPERS ---
/** "+2" / "−1" with a real minus sign, for source amounts. */
const signed = (amount: number) => (amount < 0 ? `−${-amount}` : `+${amount}`);

/** "Base 3 · Traits & gear +1 · Powers & tolls −1", skipping empty parts. */
const sourcesOf = ({ base, build, run }: EnergyStatSplit): string =>
  [`Base ${base}`, build && `Traits & gear ${signed(build)}`, run && `Powers & tolls ${signed(run)}`]
    .filter(Boolean)
    .join(' · ');

// --- SUBCOMPONENTS ---
/** One stat: name and value on a line, its sources muted under it. */
const StatRow = ({ label, value, note }: { label: string; value: ReactNode; note?: string | undefined }) => (
  <li>
    <p className="flex justify-between gap-2 text-ink">
      <span>{label}</span>
      <b className="font-bold tabular-nums text-energy">{value}</b>
    </p>
    {note && <p className="text-[10px] leading-tight text-ink-muted">{note}</p>}
  </li>
);

/** A one-off effect line under the stats (Mana Well, Strained, no carryover). */
const EffectLine = ({ children, tone }: { children: ReactNode; tone: 'good' | 'bad' }) => (
  <li className={tone === 'good' ? 'text-energy' : 'text-blood'}>{children}</li>
);

// --- MAIN ---
/** The tooltip's body, built from the fight's energy details. */
export const EnergyDetailsBody = ({ details }: { details: EnergyDetails }) => {
  const { energy, reserve, perTurn, max, reserveSlots, manaWell, strained, isCarryBlocked } = details;
  const hasEffects = manaWell > 0 || strained > 0 || isCarryBlocked;
  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col gap-1">
        <StatRow label="Energy now" value={`${energy} / ${max.total}`} />
        <StatRow label="Gain per turn" value={signed(perTurn.total)} note={sourcesOf(perTurn)} />
        <StatRow label="Max Energy" value={max.total} note={sourcesOf(max)} />
        <StatRow label="Reserve" value={`${reserve} / ${reserveSlots.total}`}
          note={`${reserveSlots.total ? `Up to ${reserveSlots.total} unspent Energy carries to next turn. ` : 'No unspent Energy carries over. '}${sourcesOf(reserveSlots)}`} />
      </ul>
      {hasEffects && <ul className="flex flex-col gap-0.5 border-t border-edge pt-1">
        {manaWell > 0 && <EffectLine tone="good">Mana Well {manaWell}: end the turn at 0 Energy to bank +{manaWell} next turn, past the cap.</EffectLine>}
        {strained > 0 && <EffectLine tone="bad">Strained {strained}: next refill gives {strained} less.</EffectLine>}
        {isCarryBlocked && <EffectLine tone="bad">No Energy carries over this turn.</EffectLine>}
      </ul>}
    </div>
  );
};
