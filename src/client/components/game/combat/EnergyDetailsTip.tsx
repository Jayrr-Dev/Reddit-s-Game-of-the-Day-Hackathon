// ===================================================================
// ENERGY DETAILS TIP
// The energy tray's tooltip body: Energy now, per-turn refill, max cap
// and Reserve slots as colour-coded framed rows, then any
// one-off effects on the next refill (Mana Well, Strained, no carryover).
// ===================================================================

import type { ReactNode } from 'react';
import type { EnergyDetails } from '../../../../shared/game/energyDetails';
import { Glyph, type GlyphName } from '../../ui/Glyph';

// --- HELPERS ---
/** "+2" / "−1" with a real minus sign. */
const signed = (amount: number) => (amount < 0 ? `−${-amount}` : `+${amount}`);

// --- ROW STYLES ---
/** One colour per stat, from the design tokens: gold energy, green gain, blue max, silver reserve. */
type StatTone = 'energy' | 'heal' | 'magic' | 'range';
const TONE_CLASS: Record<StatTone, string> = {
  energy: 'text-energy border-energy/50 bg-energy/10',
  heal: 'text-heal border-heal/50 bg-heal/10',
  magic: 'text-magic border-magic/50 bg-magic/10',
  range: 'text-range border-range/50 bg-range/10',
};

// --- SUBCOMPONENTS ---
/** One framed stat: icon and name on the left, value on the right, tinted by its tone. */
const StatRow = ({ label, value, icon, tone }: { label: string; value: ReactNode; icon: GlyphName; tone: StatTone }) => (
  <li className={`flex items-center gap-1.5 rounded border px-1.5 py-0.5 ${TONE_CLASS[tone]}`}>
    <Glyph name={icon} className="size-3.5 shrink-0" />
    <span className="flex-1 text-ink">{label}</span>
    <b className="font-bold tabular-nums">{value}</b>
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
        <StatRow label="Energy now" icon="bolt" tone="energy" value={`${energy} / ${max.total}`} />
        <StatRow label="Gain per turn" icon="buffUp" tone="heal" value={signed(perTurn.total)} />
        <StatRow label="Max Energy" icon="crown" tone="magic" value={max.total} />
        <StatRow label="Reserve" icon="hourglass" tone="range" value={`${reserve} / ${reserveSlots.total}`} />
      </ul>
      {hasEffects && <ul className="flex flex-col gap-0.5 border-t border-edge pt-1">
        {manaWell > 0 && <EffectLine tone="good">Mana Well {manaWell}: end the turn at 0 Energy to bank +{manaWell} next turn, past the cap.</EffectLine>}
        {strained > 0 && <EffectLine tone="bad">Strained {strained}: next refill gives {strained} less.</EffectLine>}
        {isCarryBlocked && <EffectLine tone="bad">No Energy carries over this turn.</EffectLine>}
      </ul>}
    </div>
  );
};
