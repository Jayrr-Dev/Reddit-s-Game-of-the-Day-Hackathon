import { cardValueParts, momentumFollowUpDamage, verdictFor, waitPayoffFactor, type ValuePart } from './costCurve.ts';
import { COST_CURVE_CONFIG, type CostCurveConfig } from './costCurveConfig.ts';
import { cardHpPayment, getCard, hitsPerPlay, type CardId } from '../game/cards.ts';
import { channelPercentForTurns, MOMENTUM_DAMAGE_FACTOR, PLAYER_MAX_HP } from '../game/rules.ts';
import type { CardDef, Combatant } from '../game/types.ts';
import { afflictionAmount, afflictionDamage, buffedAttackDamage, createCombatant, guardAmount } from '../game/combatant.ts';
import { healEffectBase, healingAmount } from '../game/character.ts';
import { channelBoostedCard } from '../game/combat.ts';

// --- ANALYSIS BASELINE ---
// Ian Schreiber's cost-curve method: start with simple comparables, express
// benefits and costs in one unit, then use the result as a playtest hypothesis.
// https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/
// These named comparables are a starting point, not a claim that they are balanced.
const ONE_ENERGY_DAMAGE = [8, 9]; // Twin Daggers and Flurry.
const TWO_ENERGY_DAMAGE = [12, 12]; // Storm of Blades and Shadow Barrage.
const mean = (samples: readonly number[]) =>
  samples.reduce((total, sample) => total + sample, 0) / samples.length;

/** Fit a fixed reference so tuning an anchor doesn't silently move the goalposts. */
export function decksetCurveBaseline() {
  const oneEnergy = mean(ONE_ENERGY_DAMAGE);
  const twoEnergy = mean(TWO_ENERGY_DAMAGE);
  const energyValue = twoEnergy - oneEnergy;
  const cardSlot = oneEnergy - energyValue;
  return { oneEnergy, twoEnergy, energyValue, cardSlot };
}

/** Round a display amount without rounding individual terms before summing. */
const roundPoints = (value: number) => Math.round(value * 10) / 10;

// These are comparison snapshots, not telemetry or estimates of fight frequency.
const SUPPORT_SCENARIOS = {
  quiet: { missingHp: 0, incoming: 0, cleanseChance: 0, meleeFollowChance: 0 },
  typical: { missingHp: 10, incoming: COST_CURVE_CONFIG.battle.incomingPerTurn, cleanseChance: 0.5, meleeFollowChance: COST_CURVE_CONFIG.movement.meleeFollowsChance },
  pressured: { missingHp: 25, incoming: 30, cleanseChance: 1, meleeFollowChance: 1 },
} as const;
type SupportScenario = typeof SUPPORT_SCENARIOS[keyof typeof SUPPORT_SCENARIOS];

export const DECKSET_SCALING_RANK = 16;
const SCALING_REFERENCE: Combatant = {
  ...createCombatant(100, 100),
  traits: { vigor: DECKSET_SCALING_RANK, strength: DECKSET_SCALING_RANK, dexterity: DECKSET_SCALING_RANK,
    intelligence: DECKSET_SCALING_RANK, scorn: DECKSET_SCALING_RANK, endurance: DECKSET_SCALING_RANK },
};

/** Use normal combat scaling without designing a particular build around each card. */
function withOwnerScaling(card: CardDef, owner: Combatant): CardDef {
  const guardRepeats = card.effects.filter(effect => effect.kind === 'guard').length;
  return { ...card, effects: card.effects.map(effect => {
    switch (effect.kind) {
      case 'damage': return { ...effect, amount: buffedAttackDamage(effect.amount, owner, card.type, false, hitsPerPlay(card), card.edge, card.element) };
      case 'guard': return { ...effect, amount: guardAmount(effect.amount, owner, guardRepeats) };
      case 'heal': return effect.percentMaxHp ? effect : { ...effect, amount: healingAmount(effect.amount, owner) };
      case 'frost':
        if (effect.fieldWide) return effect;
        return { ...effect, amount: afflictionAmount(effect.amount, owner, effect.kind) };
      case 'burn': return effect.self ? effect : { ...effect, amount: afflictionAmount(effect.amount, owner, 'burn') };
      case 'hex': case 'poison': case 'shock': case 'bleed':
        return { ...effect, amount: afflictionAmount(effect.amount, owner, effect.kind) };
      default: return effect;
    }
  }) };
}

const damageStatuses = new Set(['burn', 'hex', 'poison', 'shock', 'bleed']);

/** Count only support a baseline player can use in this snapshot. */
function contextualParts(config: CostCurveConfig, card: CardDef, scenario: SupportScenario, owner?: Combatant): ValuePart[] {
  const channelTurns = card.keywords.includes('channel') ? card.waitTurns ?? 0 : 0;
  const released = channelBoostedCard(card, channelPercentForTurns(channelTurns));
  let hpRoom: number = scenario.missingHp + (card.effects.some(effect => effect.kind === 'heal') ? channelTurns * scenario.incoming : 0);
  let guardRoom: number = scenario.incoming;
  // Guard kept by Brace may still pay off on a later turn.
  const grantsBrace = card.effects.some(effect => effect.kind === 'brace');
  const afflictionMultiplier = owner ? afflictionDamage(100, owner) / 100 : 1;
  const parts = cardValueParts(config, card, owner).map((part, index) => {
    // The shared scorer puts direct effects first, in card order, then elements and keywords.
    const effect = card.effects[index];
    if (effect?.kind === 'burn' && effect.self) {
      hpRoom += effect.amount; // The immediate self-burn happens before healing.
      return part;
    }
    const releasedEffect = released.effects[index];
    if (releasedEffect?.kind === 'heal') {
      const amount = releasedEffect.percentMaxHp ? healingAmount(healEffectBase(releasedEffect, owner?.maxHp), owner) : releasedEffect.amount;
      let value = 0;
      for (let turn = 0; turn < (card.lastingTurns ?? 1); turn++) {
        if (turn > 0) hpRoom += scenario.incoming;
        const restored = Math.min(amount, hpRoom);
        hpRoom -= restored;
        value += restored * config.battle.prepaidWaitKeptPerTurn ** turn;
      }
      return { label: 'usable healing', points: value * config.prices.heal };
    }
    const releasedGuard = released.effects[index];
    if (effect?.kind === 'guard' && releasedGuard?.kind === 'guard' && !grantsBrace) {
      const used = Math.min(releasedGuard.amount, guardRoom);
      guardRoom -= used;
      return { label: 'usable guard', points: used * config.prices.guard };
    }
    if (effect?.kind === 'cleanse')
      return { label: 'expected cleanse', points: part.points * scenario.cleanseChance };
    if (effect?.kind === 'buff' && effect.buff === 'retaliate' && effect.retaliateWith)
      return { ...part, points: part.points * afflictionMultiplier };
    const effectLabel = part.label.includes(': ') ? part.label.split(': ')[1] ?? part.label : part.label;
    return damageStatuses.has(effectLabel) ? { ...part, points: part.points * afflictionMultiplier } : part;
  });
  // A Charge movement effect grants Momentum for a follow-up. A printed
  // Charge keyword on an attack is already priced by cardValueParts.
  if (!card.keywords.includes('charge') && card.effects.some(effect => effect.kind === 'charge')) {
    parts.push({
      label: 'expected Charge Momentum',
      points: (MOMENTUM_DAMAGE_FACTOR - 1) * momentumFollowUpDamage(config, owner) * scenario.meleeFollowChance,
    });
  }
  const payoff = waitPayoffFactor(config, card) * (card.backlineOnly ? config.battle.backlineTargetChance : 1);
  return payoff === 1 ? parts : parts.map(part => part.points <= 0 ? part : { ...part, points: part.points * payoff });
}

/** Active play costs are card slot, energy, and actual drawbacks, not acquisition rarity. */
function scoreCardFor(id: CardId, owner?: Combatant) {
  const base = getCard(id);
  const card = owner ? withOwnerScaling(base, owner) : base;
  const { cardSlot, energyValue } = decksetCurveBaseline();
  const config: CostCurveConfig = {
    ...COST_CURVE_CONFIG,
    curve: { cardSlot, energyValue, zeroCostFloor: cardSlot },
  };
  const benefitParts: ValuePart[] = [];
  const costParts: ValuePart[] = [{ label: 'card slot', points: cardSlot }];
  const hpPayment = cardHpPayment(card, owner?.maxHp ?? PLAYER_MAX_HP);
  if (hpPayment) costParts.push({ label: card.hpCostPercent ? `HP paid (${card.hpCostPercent}% max HP = ${hpPayment})` : `HP paid (${hpPayment})`, points: hpPayment * config.prices.heal });
  if (card.cost > 0) costParts.push({ label: `energy (${card.cost})`, points: card.cost * energyValue });
  for (const part of contextualParts(config, card, SUPPORT_SCENARIOS.typical, owner)) {
    if (part.points < 0) costParts.push({ ...part, points: -part.points });
    else if (part.points > 0) benefitParts.push(part);
  }
  const sum = (parts: readonly ValuePart[]) => parts.reduce((total, part) => total + part.points, 0);
  const benefit = sum(benefitParts);
  const cost = sum(costParts);
  const ratio = benefit / cost;
  const estimate = (scenario: SupportScenario) => roundPoints(sum(
    contextualParts(config, card, scenario, owner).filter(part => part.points > 0)
  ));
  const quiet = estimate(SUPPORT_SCENARIOS.quiet);
  const pressured = estimate(SUPPORT_SCENARIOS.pressured);
  return {
    benefit: roundPoints(benefit),
    cost: roundPoints(cost),
    delta: roundPoints(benefit - cost),
    percent: Math.round(ratio * 100),
    verdict: verdictFor(config, ratio),
    supportRange: quiet === pressured ? null : { quiet, pressured },
    wait: card.waitTurns ? { turns: card.waitTurns, payoffPercent: Math.round(waitPayoffFactor(config, card) * 100) } : null,
    backlineChance: card.backlineOnly ? Math.round(config.battle.backlineTargetChance * 100) : null,
    benefitParts: benefitParts.map(part => ({ ...part, points: roundPoints(part.points) })),
    costParts: costParts.map(part => ({ ...part, points: roundPoints(part.points) })),
  };
}

/** Show trait upside beside the unscaled score, using the same costs and timing. */
export const scoreDecksetCard = (id: CardId) => scoreCardFor(id);
export const scoreDecksetScaling = (id: CardId) => scoreCardFor(id, SCALING_REFERENCE);
