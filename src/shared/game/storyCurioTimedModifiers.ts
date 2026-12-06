/** Serializable run-side effects for event rewards; shrine blessings remain a separate system. */
export type StoryCurioModifierStat = 'outgoingDamage'
  | 'openingTurnDamage' | 'summonDamage' | 'chargeAttackDamage' | 'directAttackDamage' | 'magicDamage' | 'rangedDamage' | 'bluntDamage' | 'bleedDamage' | 'meleeDamage' | 'dodge' | 'accuracy' | 'magicAccuracy' | 'guardGained' | 'healingReceived' | 'iceDamage' | 'fireDamage' | 'poisonDamage' | 'afflictionDamage' | 'poisonApplied' | 'damageAfterMovement' | 'movementDamage';
// --- DURATIONS ---
/** Ledger durations. 'run' is only granted through a named Curio Artifact; 'region' ends when the run leaves that region. */
export type StoryCurioModifierDuration = { readonly kind: 'run' } |
  { readonly kind: 'region'; readonly region: number } |
  { readonly kind: 'fights'; readonly count: number };
/** What an event choice may author: no bare whole-run buff (Sam, 2026-12-06). Region is filled in from the run's stop. */
export type StoryCurioChoiceDuration = { readonly kind: 'region' } | { readonly kind: 'fights'; readonly count: number };
type StoryCurioModifierPayload = { readonly stat: StoryCurioModifierStat; readonly percent: number } |
  { readonly stat: 'openingGuard'; readonly amount: number; readonly revive?: true } |
  { readonly stat: 'openingRush'; readonly amount: number; readonly turns: number };
export type StoryCurioTimedModifier = StoryCurioModifierPayload & {
  readonly sourceId: string;
  readonly expiresAtCompletedFights: number | null;
  /** Region-scoped buffs only apply while the run is inside this region index. */
  readonly region?: number;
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
  const expiry = duration.kind === 'fights' ? current.completedFights + duration.count : null;
  if (expiry !== null && (!Number.isSafeInteger(expiry) || expiry <= current.completedFights)) return current;
  if (duration.kind === 'region' && (!Number.isSafeInteger(duration.region) || duration.region < 0)) return current;
  return {
    ...current,
    grantedSources: [...current.grantedSources, sourceId],
    active: [...current.active, { sourceId, ...payload, expiresAtCompletedFights: expiry, ...(duration.kind === 'region' && { region: duration.region }) }],
  };
}

/** Whether a modifier applies in this region; run-long and fight-counted ones apply everywhere. */
export const storyCurioModifierInRegion = (modifier: StoryCurioTimedModifier, region: number | undefined) =>
  modifier.region === undefined || modifier.region === region;

/** Snapshot on fight entry. Carry it through all reinforcement waves of that encounter. */
export function snapshotStoryCurioFight(state?: StoryCurioTimedModifiers, region?: number) {
  const current = state ?? EMPTY_STORY_CURIO_MODIFIERS;
  return { ordinal: current.completedFights + 1, modifiers: current.active.filter(modifier => storyCurioModifierInRegion(modifier, region)) };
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

// --- PLAYER-FACING TEXT ---
/** One label per stat, shared by the event readout and the artifact cards. */
export const STORY_CURIO_STAT_LABEL: Record<StoryCurioModifierStat, string> = {
  outgoingDamage: 'damage', chargeAttackDamage: 'Charge Damage', summonDamage: 'Summon Damage',
  openingTurnDamage: 'Opening-Turn Damage', magicDamage: 'Magic Damage', rangedDamage: 'Ranged Damage',
  meleeDamage: 'Melee Damage', dodge: 'Dodge', bluntDamage: 'Blunt Damage', bleedDamage: 'Bleed damage',
  movementDamage: 'Movement-card damage', damageAfterMovement: 'damage on the first attack after Movement each turn',
  fireDamage: 'Fire damage', iceDamage: 'Ice damage', afflictionDamage: 'Affliction Damage', poisonDamage: 'Poison damage',
  poisonApplied: 'Poison applied', accuracy: 'Accuracy', magicAccuracy: 'Magic Accuracy', guardGained: 'Guard gained',
  directAttackDamage: 'attack damage', healingReceived: 'healing received',
};

/** "+25% attack damage" or "+10 percentage points of Magic Accuracy". */
export function storyCurioStatText(stat: StoryCurioModifierStat, percent: number): string {
  const points = stat === 'accuracy' || stat === 'magicAccuracy' || stat === 'dodge';
  return (percent < 0 ? '−' : '+') + Math.abs(percent) + (points ? ' percentage points of ' : '% ') + STORY_CURIO_STAT_LABEL[stat];
}
