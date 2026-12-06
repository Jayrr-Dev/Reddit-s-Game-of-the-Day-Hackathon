/** Serializable run-side effects for event rewards; shrine blessings remain a separate system. */
export type StoryCurioModifierStat = 'outgoingDamage'
  | 'openingTurnDamage' | 'summonDamage' | 'chargeAttackDamage' | 'directAttackDamage' | 'magicDamage' | 'rangedDamage' | 'bluntDamage' | 'bleedDamage' | 'meleeDamage' | 'dodge' | 'accuracy' | 'magicAccuracy' | 'guardGained' | 'healingReceived' | 'iceDamage' | 'fireDamage' | 'poisonDamage' | 'afflictionDamage' | 'poisonApplied' | 'damageAfterMovement' | 'movementDamage';
export type StoryCurioModifierDuration = { readonly kind: 'run' } |
  { readonly kind: 'fights'; readonly count: number };
type StoryCurioModifierPayload = { readonly stat: StoryCurioModifierStat; readonly percent: number } |
  { readonly stat: 'openingGuard'; readonly amount: number; readonly revive?: true } |
  { readonly stat: 'openingRush'; readonly amount: number; readonly turns: number };
export type StoryCurioTimedModifier = StoryCurioModifierPayload & {
  readonly sourceId: string;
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
  return grantStoryCurioModifierPayload(state, sourceId, { stat, percent }, duration);
}

export function grantStoryCurioOpeningGuard(state: StoryCurioTimedModifiers | undefined, sourceId: string, amount: number, fights: number, revive?: true) {
  return grantStoryCurioModifierPayload(state, sourceId, { stat: 'openingGuard', amount, ...(revive && { revive }) }, { kind: 'fights', count: fights });
}

export function grantStoryCurioOpeningRush(state: StoryCurioTimedModifiers | undefined, sourceId: string, amount: number, turns: number) {
  if (!Number.isSafeInteger(turns) || turns <= 0) return state ?? EMPTY_STORY_CURIO_MODIFIERS;
  return grantStoryCurioModifierPayload(state, sourceId, { stat: 'openingRush', amount, turns }, { kind: 'fights', count: 1 });
}

export function storyCurioOpeningRushAmount(fight: StoryCurioFight | undefined, ordinal: number): number {
  return fight?.modifiers.reduce((sum, modifier) => sum + (modifier.stat === 'openingRush' && ordinal <= modifier.turns ? modifier.amount : 0), 0) ?? 0;
}

function grantStoryCurioModifierPayload(state: StoryCurioTimedModifiers | undefined, sourceId: string, payload: StoryCurioModifierPayload, duration: StoryCurioModifierDuration): StoryCurioTimedModifiers {
  const current = state ?? EMPTY_STORY_CURIO_MODIFIERS;
  const amount = 'amount' in payload ? payload.amount : payload.percent;
  // Percent modifiers may be negative (a Legendary gift's timed toll); flat amounts must be positive.
  const empty = 'amount' in payload ? amount <= 0 : amount === 0 || amount <= -100;
  if (!sourceId.trim() || !Number.isSafeInteger(amount) || empty || current.grantedSources.includes(sourceId)) return current;
  const expiry = duration.kind === 'run' ? null : current.completedFights + duration.count;
  if (expiry !== null && (!Number.isSafeInteger(expiry) || expiry <= current.completedFights)) return current;
  return {
    ...current,
    grantedSources: [...current.grantedSources, sourceId],
    active: [...current.active, { sourceId, ...payload, expiresAtCompletedFights: expiry }],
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
export function storyCurioOpeningGuardAmount(fight?: StoryCurioFight): number {
  return fight?.modifiers.reduce((sum, modifier) => sum + (modifier.stat === 'openingGuard' ? modifier.amount : 0), 0) ?? 0;
}

export function storyCurioOpeningGuardReviveSource(fight?: StoryCurioFight): string | undefined {
  return fight?.modifiers.find(modifier => modifier.stat === 'openingGuard' && modifier.revive)?.sourceId;
}

export function consumeStoryCurioOpeningGuardRevive(state: StoryCurioTimedModifiers, sourceId: string): StoryCurioTimedModifiers {
  const active = state.active.filter(modifier => modifier.sourceId !== sourceId || modifier.stat !== 'openingGuard' || !modifier.revive);
  return active.length < state.active.length ? { ...state, active } : state;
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
