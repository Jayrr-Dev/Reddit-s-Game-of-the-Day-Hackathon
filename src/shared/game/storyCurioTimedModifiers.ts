/** Serializable run-side effects for event rewards; shrine blessings remain a separate system. */
export type StoryCurioModifierStat = 'outgoingDamage' | 'magicDamage' | 'guardGained' | 'healingReceived' | 'damageAfterMovement';
export type StoryCurioModifierDuration = { readonly kind: 'run' } |
  { readonly kind: 'fights'; readonly count: number };
export type StoryCurioTimedModifier = {
  readonly sourceId: string;
  readonly stat: StoryCurioModifierStat;
  readonly percent: number;
  readonly expiresAtCompletedFights: number | null;
};
export type StoryCurioTimedModifiers = {
  readonly completedFights: number;
  // Keep spent source IDs until the run ends so the same origin never stacks or refreshes.
  readonly grantedSources: readonly string[];
  readonly active: readonly StoryCurioTimedModifier[];
};

export const EMPTY_STORY_CURIO_MODIFIERS: StoryCurioTimedModifiers = Object.freeze({
  completedFights: 0,
  grantedSources: Object.freeze([]),
  active: Object.freeze([]),
});

export function grantStoryCurioModifier(
  state: StoryCurioTimedModifiers | undefined,
  sourceId: string,
  stat: StoryCurioModifierStat,
  percent: number,
  duration: StoryCurioModifierDuration,
): StoryCurioTimedModifiers {
  const current = state ?? EMPTY_STORY_CURIO_MODIFIERS;
  if (!sourceId.trim() || !Number.isSafeInteger(percent) || percent <= 0 || current.grantedSources.includes(sourceId)) return current;
  const expiry = duration.kind === 'run' ? null : current.completedFights + duration.count;
  if (expiry !== null && (!Number.isSafeInteger(expiry) || expiry <= current.completedFights)) return current;
  return {
    ...current,
    grantedSources: [...current.grantedSources, sourceId],
    active: [...current.active, { sourceId, stat, percent, expiresAtCompletedFights: expiry }],
  };
}

/** Snapshot on fight entry. Carry it through all reinforcement waves of that encounter. */
export function snapshotStoryCurioFight(state?: StoryCurioTimedModifiers) {
  const current = state ?? EMPTY_STORY_CURIO_MODIFIERS;
  return { ordinal: current.completedFights + 1, modifiers: current.active };
}
export type StoryCurioFight = ReturnType<typeof snapshotStoryCurioFight>;

/** Only call for a terminal Story battle, not a wave, replay frame, or visit. Duplicate completion is a no-op. */
export function finishStoryCurioFight(state: StoryCurioTimedModifiers, fight: StoryCurioFight): StoryCurioTimedModifiers {
  if (fight.ordinal !== state.completedFights + 1) return state;
  return {
    ...state,
    completedFights: fight.ordinal,
    active: state.active.filter(({ expiresAtCompletedFights }) =>
      expiresAtCompletedFights === null || expiresAtCompletedFights > fight.ordinal),
  };
}

/** Add percentage points from distinct origins. Do not round until the combat pipeline's normal rounding point. */
export function storyCurioModifierPercent(fight: StoryCurioFight | undefined, stat: StoryCurioModifierStat): number {
  return fight?.modifiers.reduce((sum, modifier) => sum + (modifier.stat === stat ? modifier.percent : 0), 0) ?? 0;
}
export function scaleStoryCurioAmount(amount: number, percent: number): number {
  return percent ? amount * (100 + percent) / 100 : amount;
}

export type StoryCurioMovementWindow = 'unarmed' | 'armed' | 'spent';
export type StoryCurioCardKind = 'movement' | 'attack' | 'other';

/** Advance on successful card commit once; use the returned percentage for the entire attack, including every hit. */
export function advanceStoryCurioMovementWindow(
  window: StoryCurioMovementWindow,
  card: StoryCurioCardKind,
  fight: StoryCurioFight | undefined,
): { window: StoryCurioMovementWindow; percent: number } {
  const bonus = storyCurioModifierPercent(fight, 'damageAfterMovement');
  if (!bonus || window === 'spent') return { window, percent: 0 };
  if (card === 'movement') return { window: 'armed', percent: 0 };
  if (card === 'attack' && window === 'armed') return { window: 'spent', percent: bonus };
  return { window, percent: 0 };
}
