import { equipmentValue } from './equipmentCatalog.ts';
import type { CardDef, CardEffect, CombatState, Combatant } from './types.ts';

type EquipmentContext = Pick<CombatState, 'player' | 'turn' | 'equipmentAutomatic' | 'equipmentCounters' | 'equipmentResolvingManual' | 'equipmentChoir' | 'equipmentPaidEnergy' | 'equipmentBackstepTurn' | 'equipmentShockTarget' | 'equipmentRepeatPlay'>;

// --- EQUIPMENT COUNTERS ---
/** A turn-limited rule stays spent even if the player swaps equipment. */
export const equipmentReady = (state: EquipmentContext, kind: string) =>
  !state.equipmentAutomatic && equipmentValue(state.player.equipment, kind) > 0 && state.equipmentCounters?.[kind] !== state.turn;

/** Record a deterministic once-per-turn use. */
export const spendEquipmentRule = (state: CombatState, kind: string): CombatState =>
  ({ ...state, equipmentCounters: { ...state.equipmentCounters, [kind]: state.turn } });

/** Flat damage rings raise each matching hit’s base damage. */
export function equipmentDamageBonus(state: EquipmentContext, card: CardDef): number {
  const value = (kind: string) => equipmentValue(state.player.equipment, kind);
  const typed = card.type === 'melee' ? value('melee') : card.type === 'range' ? value('projectile') : card.type === 'magic' ? value('magic') : 0;
  const edge = card.type === 'melee' ? value(card.edge ?? '') : 0;
  return typed + edge;
}

/** Conditional equipment procs still get only one boosted landed hit per card play. */
export function equipmentOpeningDamageBonus(state: EquipmentContext, card: CardDef): number {
  const value = (kind: string) => equipmentValue(state.player.equipment, kind);
  const charge = state.equipmentResolvingManual && card.effects.some(effect => effect.kind === 'charge') && equipmentReady(state, 'chargeDamage') ? value('chargeDamage') : 0;
  const rush = state.equipmentResolvingManual && card.effects.some(effect => effect.kind === 'rush') && equipmentReady(state, 'rushDamage') ? value('rushDamage') : 0;
  const repeat = state.equipmentResolvingManual && state.equipmentRepeatPlay && equipmentReady(state, 'repeatDamage') ? value('repeatDamage') : 0;
  const guard = equipmentSignatureKinds(state, card).includes('bulwark') ? 4 : 0;
  const pilgrim = equipmentSignatureKinds(state, card).includes('pilgrim') ? 4 : 0;
  return charge + rush + repeat + guard + pilgrim;
}

/** Only existing printed effects qualify; Imbue riders are not upgraded. */
export function equipmentEffect(state: EquipmentContext, effect: CardEffect, card: CardDef): CardEffect {
  if (!card.effects.some(printed => printed.kind === effect.kind)) return effect;
  const value = (kind: string) => equipmentValue(state.player.equipment, kind);
  if (effect.kind === 'buff') return { ...effect, amount: effect.amount + value(effect.buff) };
  if (effect.kind === 'burn' && state.equipmentChoir) return { ...effect, amount: effect.amount + value('burn') + 3 };
  if (effect.kind === 'push') return { ...effect, rows: effect.rows + value(effect.noImpactDamage ? 'push' : 'knockback') + (!effect.noImpactDamage && equipmentSignatureKinds(state, card).includes('scatterbell') ? 1 : 0) };
  if (effect.kind === 'pull') return { ...effect, rows: effect.rows + value('pull') };
  if (effect.kind === 'protect' && value('protection')) {
    const tier = (effect.tier ?? Math.min(4, state.player.statuses.protection + 1)) + value('protection');
    return { ...effect, tier: tier >= 4 ? 4 : tier === 3 ? 3 : tier === 2 ? 2 : 1 };
  }
  if (effect.kind === 'bleed' && state.equipmentResolvingManual && equipmentReady(state, 'redRequiem') && !card.repeatAfterPlay) {
    return { ...effect, amount: Math.max(1, effect.amount + value('bleed') - 1) };
  }
  if ('amount' in effect && ['burn','frost','shock','bleed','poison','hex','brace','armor','pin','wrath'].includes(effect.kind)) {
    return { ...effect, amount: effect.amount + value(effect.kind) };
  }
  return effect;
}

/** Manual play counters exclude automatic cards and survive equipment changes. */
export function recordEquipmentPlay(state: CombatState): CombatState {
  if (state.equipmentAutomatic) return state;
  const count = state.equipmentManualTurn === state.turn ? (state.equipmentManualCount ?? 0) + 1 : 1;
  return { ...state, equipmentManualTurn: state.turn, equipmentManualCount: count };
}

/** Extra Hit is limited to the first printed multi-hit effect of the turn. */
export function equipmentEffects(state: CombatState, card: CardDef): { state: CombatState; effects: readonly CardEffect[] } {
  if (!state.equipmentResolvingManual || !equipmentReady(state, 'hit') || !card.effects.some(effect => effect.kind === 'damage' && effect.hits >= 2)) return { state, effects: card.effects };
  let added = false;
  const effects = card.effects.map(effect => {
    if (effect.kind !== 'damage' || effect.hits < 2 || added) return effect;
    added = true;
    return { ...effect, hits: effect.hits + equipmentValue(state.player.equipment, 'hit') };
  });
  return { state: spendEquipmentRule(state, 'hit'), effects };
}

// --- SIGNATURE ELIGIBILITY ---
/** Resolve the featured build's first qualifying manual card using printed effects. */
export function equipmentSignatureKinds(state: EquipmentContext, card: CardDef): string[] {
  if (!state.equipmentResolvingManual) return [];
  const has = (kind: CardEffect['kind']) => card.effects.some(effect => effect.kind === kind);
  const knockback = card.effects.some(effect => effect.kind === 'push' && !effect.noImpactDamage);
  return [
    ...(card.type === 'melee' && card.edge === 'blunt' && knockback ? ['rimebreaker'] : []),
    ...(card.type === 'melee' && (state.equipmentPaidEnergy ?? card.cost) <= 1 && card.targets >= 2 ? ['almsblade'] : []),
    ...(has('damage') && has('guard') ? ['bulwark'] : []),
    ...(has('rush') && state.equipmentBackstepTurn === state.turn ? ['pilgrim'] : []),
    ...(has('heal') ? ['mercySeat'] : []),
    ...(has('shock') && state.equipmentShockTarget !== undefined ? ['stormRosary'] : []),
    ...(card.type === 'range' && (card.pierceCount || card.keywords.includes('piercing')) ? ['sightline'] : []),
    ...(card.type === 'range' && card.targets >= 2 ? ['scatterbell'] : []),
    ...(card.type === 'melee' && card.edge === 'sharp' && (has('charge') || card.keywords.includes('charge')) ? ['penitentHook'] : []),
  ].filter(kind => equipmentReady(state, kind));
}

/** Signature drawbacks apply to the whole qualifying card, never every card that turn. */
export const equipmentDirectPercent = (state: EquipmentContext, card: CardDef): number => {
  const active = equipmentSignatureKinds(state, card);
  return Math.floor(100 * (active.includes('rimebreaker') ? .8 : 1) * (active.includes('almsblade') ? .85 : 1) * (active.includes('stormRosary') || active.includes('scatterbell') ? .85 : 1));
};

/** Preview unconditional bonuses; never include one-shot equipment procs in printed values. */
export function equipmentPrintedEffects(card: CardDef, owner?: Combatant): readonly CardEffect[] {
  if (!owner?.equipment) return card.effects;
  const state = { player: owner, turn: -1, equipmentResolvingManual: false };
  let guard = false, heal = false;
  return card.effects.map(effect => {
    const modified = equipmentEffect(state, effect, card);
    if (modified.kind === 'guard' && !guard) {
      guard = true;
      return { ...modified, amount: modified.amount + equipmentValue(owner.equipment, 'guard') };
    }
    if (modified.kind === 'heal' && !heal && !modified.percentMaxHp) {
      heal = true;
      return { ...modified, amount: modified.amount + equipmentValue(owner.equipment, 'heal') };
    }
    if (modified.kind === 'damage') {
      return { ...modified, amount: modified.amount + equipmentDamageBonus(state, card) };
    }
    return modified;
  });
}
