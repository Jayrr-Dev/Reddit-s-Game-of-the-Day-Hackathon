import type { HeroMove, HeroUnit } from './types.ts';

export const YULAEL_BOSS_ID = 'angelknightYulael';
export const YULAEL_NAME = 'Angelknight Yulael';
export const YULAEL_SITE = 'Starvault';
export const YULAEL_CONQUEST_VERSION = 113;
export const YULAEL_BLEED_CONQUEST_VERSION = 145;
export const YULAEL_CONCENTRATE_CONQUEST_VERSION = 146;
export const YULAEL_STRIKE_TUNING_CONQUEST_VERSION = 147;
export const YULAEL_LAST_STAND_CONQUEST_VERSION = 148;
export const YULAEL_LAST_STAND = 'Heroic Last Stand';

/** Integer comparisons keep the exact thirds, including odd max HP values. */
export const yulaelLastStandBonus = (hp: number, maxHp: number): 0 | 1 | 2 =>
  maxHp <= 0 ? 0 : 3 * hp <= maxHp ? 2 : 3 * hp <= 2 * maxHp ? 1 : 0;

export const YULAEL_CUT = 'Starsteel Cut';
export const YULAEL_FORM = 'Starsteel Form';
export const YULAEL_WARD = 'Vault Oath';
export const YULAEL_FEINT = 'Oathblade Feint';
export const YULAEL_VERDICT = 'Starfall Verdict';
export const YULAEL_ASCENT = 'Blessed Ascent';
export const YULAEL_DIVE = 'Silver Needle';
export const YULAEL_SWEEP = 'Wingfall Sweep';
export const YULAEL_RAY = 'Starlight Ray';
export const YULAEL_BACKSTEP = 'Starstep';
export const YULAEL_CHARGE = 'Vault Charge';
export const YULAEL_PARRY = 'Angel Parry';
export const YULAEL_CONCENTRATE = 'Concentrate Power';
export const YULAEL_BARRIER = 'Angel Barrier';
export const YULAEL_CONCENTRATE_PARRY = 3;
export const YULAEL_CONCENTRATE_ACTIONS = 2;
export const YULAEL_CONCENTRATE_CLEANSE = 3;
export const YULAEL_PARRY_TURNS = 3;
export const YULAEL_PARRY_DODGE = .20;
export const YULAEL_STARSTEP_DODGE = .15;
export type YulaelSide = 'left' | 'right';

type Combo = 'starsteel' | 'oath' | 'sky' | 'range' | 'charge';
type FollowUp = 'parry' | 'form' | 'feint' | 'verdict' | 'ascent' | 'airNeedle' | 'airRay' | 'backstep' | 'chargeStrike'
  | 'focusApproach' | 'focusStrike' | 'focusForm' | 'focusLift' | 'barrier';
export type YulaelComboState = { recent: Combo; followUp?: FollowUp };

export const isYulaelFlyby = (combo: YulaelComboState | undefined) =>
  combo?.followUp === 'airNeedle' || combo?.followUp === 'airRay';

type PlannedBeat = { name: string; combo: YulaelComboState };

/** Retain a telegraphed beat even if the player makes it miss. Choose only at combo boundaries. */
export const yulaelNextBeat = (prior: YulaelComboState | undefined, close: boolean, flying: boolean, pinned: boolean, canCharge: boolean, flank?: YulaelSide, parryUsed = false, flightSide?: YulaelSide, concentrate = false, barrierUsed = false): PlannedBeat => {
  const recent = prior?.recent;
  switch (prior?.followUp) {
    case 'backstep': return { name: YULAEL_BACKSTEP, combo: { recent: prior.recent } };
    case 'chargeStrike': return { name: !close ? YULAEL_RAY : flank === 'right' ? YULAEL_SWEEP : YULAEL_FEINT, combo: { recent: 'charge' } };
    case 'parry': return parryUsed || !concentrate
      ? { name: parryUsed ? YULAEL_FORM : YULAEL_PARRY, combo: { recent: prior.recent } }
      : { name: YULAEL_CONCENTRATE, combo: { recent: 'oath', followUp: 'focusApproach' } };
    case 'focusApproach': return { name: canCharge && !pinned ? YULAEL_CHARGE : YULAEL_RAY, combo: { recent: 'charge', followUp: 'focusStrike' } };
    case 'focusStrike': return { name: close ? YULAEL_FEINT : YULAEL_DIVE, combo: { recent: 'charge', followUp: 'focusForm' } };
    case 'focusForm': return { name: YULAEL_FORM, combo: { recent: 'sky', followUp: 'focusLift' } };
    case 'focusLift': return { name: pinned ? YULAEL_RAY : YULAEL_ASCENT, combo: { recent: 'sky' } };
    case 'form': return { name: YULAEL_FORM, combo: { recent: prior.recent } };
    case 'feint': return { name: YULAEL_FEINT, combo: { recent: 'oath', followUp: 'verdict' } };
    case 'verdict': return { name: YULAEL_VERDICT, combo: { recent: 'oath', followUp: 'parry' } };
    case 'ascent': return { name: YULAEL_ASCENT, combo: { recent: 'sky' } };
    case 'airNeedle': return { name: YULAEL_DIVE, combo: { recent: 'sky', ...(concentrate && !barrierUsed && { followUp: 'barrier' }) } };
    case 'airRay': return { name: YULAEL_RAY, combo: { recent: 'sky', ...(concentrate && !barrierUsed && { followUp: 'barrier' }) } };
    case 'barrier': return { name: barrierUsed ? YULAEL_FORM : YULAEL_BARRIER, combo: { recent: 'sky' } };
  }
  if (flying) return flightSide === 'right'
    ? { name: YULAEL_RAY, combo: { recent: 'sky', followUp: 'airNeedle' } }
    : { name: YULAEL_DIVE, combo: { recent: 'sky', followUp: 'airRay' } };
  // The Oath sequence always leads into a flyby if she can move. Staying
  // in melee range should not lock Yulael into an entirely grounded loop.
  if (recent === 'oath' && !pinned) return { name: YULAEL_FORM, combo: { recent: 'sky', followUp: 'ascent' } };
  if (!close) {
    if (canCharge && (flank !== undefined || recent === 'sky'))
      return { name: YULAEL_CHARGE, combo: { recent: 'charge', followUp: 'chargeStrike' } };
    if (recent !== 'sky' && !pinned) return { name: YULAEL_FORM, combo: { recent: 'sky', followUp: 'ascent' } };
    return { name: YULAEL_RAY, combo: { recent: 'range', followUp: 'form' } };
  }
  return recent === 'starsteel' || recent === 'charge'
    ? { name: YULAEL_WARD, combo: { recent: 'oath', followUp: 'feint' } }
    : { name: YULAEL_CUT, combo: { recent: 'starsteel', followUp: 'backstep' } };
};

/** The catalog is shared by the unit sheet, combat selection, and intent tooltips. */
export const YULAEL_MOVES = [
  { name: YULAEL_CUT, effects: [{ kind: 'attack', type: 'melee', amount: 5, hits: 2, perHit: [{ status: 'bleed', amount: 4, fixed: true }] }] },
  { name: YULAEL_BACKSTEP, effects: [{ kind: 'retreatSelf', lines: 1 }] },
  { name: YULAEL_CHARGE, effects: [{ kind: 'advanceSelf', lines: 2 }] },
  { name: YULAEL_PARRY, isSignature: true, effects: [{ kind: 'angelParry' }] },
  { name: YULAEL_FORM, effects: [{ kind: 'brace', amount: 1 }] },
  { name: YULAEL_WARD, isSignature: true, effects: [{ kind: 'guard', who: 'self', amount: 10 }, { kind: 'brace', amount: 1 }] },
  { name: YULAEL_FEINT, effects: [{ kind: 'attack', type: 'melee', amount: 4, hits: 1, perHit: [{ status: 'bleed', amount: 6, fixed: true }] }] },
  { name: YULAEL_VERDICT, isSignature: true, effects: [
    { kind: 'attack', type: 'melee', amount: 9, hits: 1, perHit: [{ status: 'bleed', amount: 6, fixed: true }] },
    { kind: 'knockBack', lines: 1 },
  ] },
  { name: YULAEL_ASCENT, isSignature: true, effects: [{ kind: 'soar' }] },
  { name: YULAEL_DIVE, effects: [{ kind: 'attack', type: 'magic', amount: 5, hits: 1, perHit: [{ status: 'bleed', amount: 4, fixed: true }] }] },
  { name: YULAEL_RAY, effects: [{ kind: 'attack', type: 'magic', amount: 4, hits: 1 }] },
  { name: YULAEL_SWEEP, effects: [{ kind: 'attack', type: 'melee', amount: 6, hits: 1, perHit: [{ status: 'bleed', amount: 4, fixed: true }] }] },
] as const satisfies readonly HeroMove[];
/** Light strikes reuse the existing combo beats and animations. Older runs retain the original catalog. */
const LIGHT_STRIKES = new Map<string, readonly [damage: number, bleed: number]>([
  [YULAEL_FEINT, [1, 6]],
  [YULAEL_RAY, [2, 2]],
  [YULAEL_DIVE, [3, 4]],
]);

export const yulaelMovesFor = (unit: Pick<HeroUnit, 'heroId' | 'yulaelBleedKit' | 'yulaelConcentrateKit' | 'yulaelStrikeTuning'>, moves: readonly HeroMove[]): readonly HeroMove[] => {
  if (unit.heroId !== YULAEL_BOSS_ID || (!unit.yulaelBleedKit && !unit.yulaelConcentrateKit)) return moves;
  const kit = moves.map<HeroMove>(move => {
    if (unit.yulaelConcentrateKit && move.name === YULAEL_PARRY) return {
      ...move, name: YULAEL_CONCENTRATE, effects: [{ kind: 'retreatSelf', lines: 2, fullDistance: true }, { kind: 'concentratePower' }],
    };
    if (unit.yulaelStrikeTuning && move.name === YULAEL_CHARGE) return {
      ...move, effects: [
        { kind: 'advanceSelf', lines: 2 },
        { kind: 'attack', type: 'melee', amount: 3, hits: 1, fixedDamage: true },
        { kind: 'knockBack', lines: 2 },
      ],
    };
    const strike = unit.yulaelBleedKit ? LIGHT_STRIKES.get(move.name) : undefined;
    if (!strike) return move;
    const [amount, bleed] = strike;
    const flurry = move.name === YULAEL_FEINT && unit.yulaelStrikeTuning;
    return { ...move, effects: move.effects.map(effect => effect.kind === 'attack'
      ? { ...effect, amount, hits: flurry ? 3 : effect.hits, fixedDamage: true, penetrates: true,
        perHit: unit.yulaelStrikeTuning && effect.type === 'magic'
          ? [{ status: 'frost', amount: 10, fixed: true }]
          : [{ status: 'bleed', amount: flurry ? 2 : bleed, fixed: true }] }
      : effect) };
  });
  if (unit.yulaelConcentrateKit) kit.push({ name: YULAEL_BARRIER, isSignature: true, effects: [
    { kind: 'angelBarrier', amount: 2 }, { kind: 'retreatSelf', lines: 1, fullDistance: true, side: 'right' },
  ] });
  return kit;
};
