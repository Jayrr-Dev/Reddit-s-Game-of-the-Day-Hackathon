import { LEGACY_STEADY_GROWTH, STEADY_GROWTH } from '../constants/tierGrowth.ts';
import { blessGodlyStacks, boostGodlyMoves } from './godlyBlessing.ts';
import { isSiegeHero, siegePullRules } from './siegePullRules.ts';
type CervielSupportId = 'grandangelCerviel' | 'cervielBow';
import { regionalMovesOf } from './regionalHeroMoves.ts';
import { tunedMoves } from './regionalEncounterBalance.ts';
import { usesSniperTactics, withSniperShots } from './sniperTactics.ts';
import { getCatalogHero, heroWeaponOf, rangedProjectileOf, type HeroId } from './heroes.ts';
import type { HeroDef, HeroEffect, HeroMove, HeroUnit } from './types.ts';
import { LEGACY_DWARF_CANNON_MOVES } from './regionUnits.ts';
import { reworkedRangerMoves } from './rangerRework.ts';
import { paladinMovesFor } from './paladinOfficer.ts';
import { yulaelMovesFor } from './angelknightYulael.ts';
import { rioWatchtowerMoves } from './rioAir.ts';

import { tyrellMovesFor } from './tyrell.ts';

/** A boss can cross a phase gate once, at zero HP by default. */
export function enterHeroSecondPhase(unit: HeroUnit, definition: HeroDef): HeroUnit {
  const phase = definition.secondPhase;
  if (!phase || unit.phase === 2) return unit;
  const threshold = Math.ceil(unit.maxHp * (phase.triggerHpFraction ?? 0));
  if (unit.hp > threshold) return unit;
  return { ...unit, hp: Math.max(1, Math.ceil(unit.maxHp * phase.restoreHpFraction)), phase: 2, moveIndex: 0 };
}

export function movesForHeroPhase(unit: HeroUnit, definition: HeroDef) {
  if (unit.heroId === 'inquisitor' && unit.legacyInquisitor) return getCatalogHero('swordPrelate').moves;
  if (unit.heroId === 'dwarfCannon' && unit.legacyFormation) return LEGACY_DWARF_CANNON_MOVES;
  const moves = unit.phase === 2 && definition.secondPhase ? definition.secondPhase.moves
    : regionalMovesOf(unit.heroId, definition, unit.regionalMoveRegion, unit.mountedTactics === true);
  const tuned = tunedMoves(unit.tunedRegion, unit.heroId, yulaelMovesFor(unit, paladinMovesFor(unit, rioWatchtowerMoves(unit, tyrellMovesFor(unit, moves)))), !unit.legacyOfficerScale, !unit.legacyTierGrowth, !unit.legacyOfficerGrowth, unit.legacySteadyGrowth ? LEGACY_STEADY_GROWTH : STEADY_GROWTH);
  const changed = isSiegeHero(unit.heroId) && (unit.heroId === 'ballista' && unit.legacySiegePull ||
    (!unit.legacySiegePull && tuned.some(move => move.effects.some(effect => effect.kind === 'pullPlayer'))));
  const sieged = changed ? tuned.map(move => siegePullRules(unit.heroId, move, unit.legacySiegePull)) : tuned;
  // A Godly Blessing III move boost (Knockback +1 / Pin +1) raises its effects.
  const kit = blessGodlyStacks(boostGodlyMoves(reworkedRangerMoves(unit, sieged), unit.godlyPassive), unit.godlyBlessing);
  if (unit.phase === 2 && definition.secondPhase) return kit;
  return usesSniperTactics(unit, definition) ? withSniperShots(kit) : kit;
}

/** Story Mode's echoes support Cerviel without matching his own might. */
export function summonedMightOf(parent: HeroId, summon: HeroId, might: number, storyMode?: boolean) {
  return storyMode && parent === 'cervielSword' && (summon === 'grandangelCerviel' || summon === 'cervielBow')
    ? might * .55 : might;
}

/** Staff and Bow occupy opposite back-line flanks and only Sword can call them. */
export function cervielSummonMoves(staff: CervielSupportId, bow: CervielSupportId): readonly HeroMove[] {
  return [
    { name: 'Call Staff', effects: [{ kind: 'summon', heroId: staff, count: 1, onceAt: { row: 'back', col: 0 } }] },
    { name: 'Call Bow', effects: [{ kind: 'summon', heroId: bow, count: 1, onceAt: { row: 'back', col: 2 } }] },
  ];
}

export function cervielSecondPhase(staff: CervielSupportId, bow: CervielSupportId): NonNullable<HeroDef['secondPhase']> {
  return {
    restoreHpFraction: 0.5,
    visual: 'cervielBladeVolley',
    moves: [
      ...cervielSummonMoves(staff, bow),
      { name: 'Sixfold Judgment', visual: 'cervielBladeVolley',
        effects: [{ kind: 'attack', amount: 3, hits: 6, type: 'magic' }] },
    ],
  };
}

const AUTHORED_BOLT_CYCLES = new Set<HeroId>(['dwarfCannon', 'gildedArbalist', 'hildeBrassbeard']);

/** Only physical bolts spend ammunition; these units already have an authored reload cycle. */
export function spendsBolt(unit: HeroUnit, effect: HeroEffect): boolean {
  return unit.boltReloads === true && !AUTHORED_BOLT_CYCLES.has(unit.heroId) && effect.kind === 'attack' &&
    effect.type === 'range' && rangedProjectileOf(effect.weapon ?? heroWeaponOf(unit.heroId)) === 'bolt';
}
