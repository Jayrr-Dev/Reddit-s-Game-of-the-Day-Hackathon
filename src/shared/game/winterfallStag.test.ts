import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campaignPreviewsOf } from './campaignUnitPreview.ts';
import { endTurn, endTurnSteps, forecastEnemyDamage, heroAttackOf, plannedHeroMove, playCard, startCombat } from './combat.ts';
import { ARMOR_THREE_QUARTERS_CONQUEST_VERSION, STAG_ARMOR_BREAK_CONQUEST_VERSION, ARMOR_BREAK_CONQUEST_VERSION, NO_SIEGE_PULL_CONQUEST_VERSION, buildAreaBattles, conquestStops, isConquestVersion, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, VACANT_CITY_BOSSES_CONQUEST_VERSION } from './conquestAreas.ts';
import { armorOf, refreshArmor, takeHit } from './combatant.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import { getCatalogHero } from './heroes.ts';
import { ALL_HERO_IDS } from './sandbox.ts';
import { beginAreaBattle, createRun } from './run.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';
import type { CombatState } from './types.ts';
import { STAG_ANTLER_CHARGE, STAG_CLAMP, STAG_IRON_AVALANCHE, STAG_LOCK, STAG_REFIT, STAG_REFIT_ARMOR, STAG_SLAM, STAG_WINDUP, WINTERFALL_BOSS_ID, WINTERFALL_SITE_KEY, WINTERFALL_STAG_CONQUEST_VERSION } from './winterfallStag.ts';

const key = 'winterfall-boss-regression';
const stop = STOPS_PER_REGION * 2 - 1;
const winVersion = WINTERFALL_STAG_CONQUEST_VERSION;
const start = () => startCombat({ deck: ['retreat'], heroIds: [WINTERFALL_BOSS_ID], hp: 400, maxHp: 400, might: 1, seed: 7 });
const beat = (state: CombatState, name: string) => {
  const turn = endTurnSteps(state);
  const action = turn.find(step => step.move?.name === name);
  assert.ok(action, name);
  return { action: action.state, next: turn.at(-1)!.state };
};

void test('Winterfall is the right-hand Glacier March city, keeping its old key while v102 adds a boss finale', () => {
  assert.ok(isConquestVersion(winVersion));
  const cityPair = conquestStops(key, stop, 0, winVersion);
  const frostwatch = cityPair[0]!.site!;
  assert.equal(frostwatch.name, 'Frostwatch');
  assert.equal(frostwatch.cityBoss, 'heroOfTheNorth');
  const site = cityPair[1]!.site!;
  assert.equal(site.name, WINTERFALL_SITE_KEY);
  assert.equal(site.cityBoss, WINTERFALL_BOSS_ID);
  assert.equal(cityPair[1]?.kind, 'horde');
  assert.equal(site.kind, 'city');
  assert.equal(site.map, 'Mountain Pass');
  for (const approach of [undefined, 0, 1] as const) {
    const battles = buildAreaBattles(site, key, stop, 1, winVersion, approach);
    const boss = battles.at(-1);
    assert.equal(boss?.finish, 'location-boss');
    assert.deepEqual(boss?.waves.at(-1)?.heroIds, [WINTERFALL_BOSS_ID]);
  }
  for (const version of [VACANT_CITY_BOSSES_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION] as const) {
    const legacy = conquestStops(key, stop, 0, version)[1]!.site!;
    assert.equal(legacy.name, site.name);
    assert.equal(legacy.cityBoss, undefined);
    assert.ok(buildAreaBattles(legacy, key, stop, 1, version).every(battle => battle.finish !== 'location-boss'));
  }
  assert.equal(conquestStops(key, stop + 1, 0, winVersion)[0]?.kind, 'champion');
});

void test('Training exposes the real Winterfall boss in Glacier March under the current place label', () => {
  assert.ok(ALL_HERO_IDS.includes(WINTERFALL_BOSS_ID));
  assert.equal(getCatalogHero(WINTERFALL_BOSS_ID).tier, 'boss');
  assert.equal(trainingUnitRegion(WINTERFALL_BOSS_ID), 1);
  assert.ok(campaignPreviewsOf(WINTERFALL_BOSS_ID).some(preview => preview.kind === 'city' && preview.label.includes('Winterfall')));
});

void test('each displacement has a defensive or telegraph turn in between; Iron Refit adds permanent Armor each rotation', () => {
  let state = start();
  assert.equal(state.heroes[0]?.statuses.armor, 3);
  for (const name of [STAG_ANTLER_CHARGE, STAG_LOCK, STAG_CLAMP, STAG_WINDUP, STAG_SLAM, STAG_REFIT,
    STAG_ANTLER_CHARGE, STAG_LOCK, STAG_CLAMP, STAG_WINDUP, STAG_SLAM, STAG_REFIT]) {
    const { action, next } = beat(state, name);
    const knocks = (action.forcedMovement?.count ?? 0) - (state.forcedMovement?.count ?? 0);
    if (name === STAG_ANTLER_CHARGE || name === STAG_SLAM) {
      assert.equal(knocks, 1, name);
      assert.equal(action.forcedMovement?.distance, name === STAG_ANTLER_CHARGE ? 1 : 2, name);
      assert.ok(action.player.hp < state.player.hp);
    } else assert.equal(knocks, 0, name);
    if (name === STAG_LOCK) assert.ok(action.heroes[0]!.statuses.armor >= 6 && action.heroes[0]!.statuses.brace >= 1);
    if (name === STAG_WINDUP) {
      assert.equal(action.player.statuses.frost, state.player.statuses.frost);
      assert.equal(action.heroes[0]!.statuses.armor, state.heroes[0]!.statuses.armor);
      assert.equal(action.heroes[0]!.guard, 4);
      assert.ok(action.heroes[0]!.statuses.brace >= 1);
      const intent = describeHeroIntent(state.heroes[0]!, state.heroes);
      assert.ok(intent.intents.some(chip => chip.kind === 'guard' && chip.text === '4'));
      assert.ok(intent.intents.some(chip => chip.label === 'Brace 1'));
      assert.ok(!intent.intents.some(chip => /Frost/.test(chip.label)));
    }
    if (name === STAG_SLAM) {
      assert.equal(action.player.statuses.frost, 0);
      assert.equal((action.player.frostShatterDamageTaken ?? 0) - (state.player.frostShatterDamageTaken ?? 0), 2 * state.player.statuses.frost);
    }
    if (name === STAG_REFIT) assert.equal(action.heroes[0]?.statuses.armor, state.heroes[0]!.statuses.armor + STAG_REFIT_ARMOR);
    state = next;
  }
});

void test('retreating after the windup evades the slam without the Stag substituting a charge', () => {
  const prepared = [0, 1, 2, 3].reduce(state => endTurn(state), start());
  assert.equal(prepared.heroes[0]?.row, 'front');
  // Clamp now leaves Pin 2. Isolate the existing range counterplay after the player has cleared Pin.
  const unpinned = { ...prepared, player: { ...prepared.player, statuses: { ...prepared.player.statuses, pin: 0 } } };
  const backstepped = playCard(unpinned, unpinned.hand.indexOf('retreat'), -1);
  assert.equal(backstepped.heroes[0]?.row, 'back');
  const intent = plannedHeroMove(backstepped.heroes[0]!, backstepped.heroes);
  assert.equal(intent?.move.name, STAG_SLAM);
  assert.deepEqual(intent?.move.effects, []);
  const evaded = beat(backstepped, STAG_SLAM);
  assert.equal(evaded.action.player.hp, prepared.player.hp);
  assert.equal(evaded.action.forcedMovement?.count, backstepped.forcedMovement?.count);
  assert.equal(plannedHeroMove(evaded.next.heroes[0]!, evaded.next.heroes)?.move.name, STAG_REFIT);
});


void test('Antler Charge closes from midline and keeps its ground after shoving the player', () => {
  const initial = start();
  const state = { ...initial, heroes: initial.heroes.map(unit => ({ ...unit, row: 'back' as const })) };
  const { action, next } = beat(state, STAG_ANTLER_CHARGE);
  assert.equal(action.heroes[0]?.row, 'front');
  assert.equal(next.heroes[0]?.row, 'front');
  assert.equal(next.forcedMovement?.distance, 1);
  assert.equal(next.travelRows, (state.travelRows ?? 0) - 1);
  assert.ok(next.player.hp < state.player.hp);
});

void test('Antler Charge does not ignore a Pin inflicted by the player', () => {
  const initial = start();
  const state = { ...initial, heroes: initial.heroes.map(unit => ({ ...unit, row: 'back' as const,
    statuses: { ...unit.statuses, pin: 2 },
  })) };
  const next = endTurn(state);
  assert.equal(next.heroes[0]?.row, 'back');
  assert.equal(next.player.hp, state.player.hp);
  assert.equal(next.forcedMovement?.count, state.forcedMovement?.count);
});

void test('Iron Might adds 5% attack damage per effective Armor to intent and the actual hit', () => {
  const initial = start();
  const stag = initial.heroes[0]!;
  const strike = { kind: 'attack', type: 'melee', weapon: 'blunt', hits: 1, amount: 10 } as const;
  for (const [armor, armorWear, expected] of [[0, 0, 10], [3, 0, 12], [8, 0, 14], [8, 4, 12], [8, 8, 10]] as const) {
    const armored = { ...stag, statuses: { ...stag.statuses, armor }, armorWear };
    assert.equal(heroAttackOf(armored, strike).perHit, expected);
    const state = { ...initial, heroes: [armored] };
    const { action } = beat(state, STAG_ANTLER_CHARGE);
    assert.equal(state.player.hp - action.player.hp, expected);
    assert.equal(action.forcedMovement?.distance, 1);
  }
  assert.equal(heroAttackOf({ ...stag, heroId: 'squire', statuses: { ...stag.statuses, armor: 8 } }, strike).perHit, 10);
});

void test('standalone Iron Refit keeps adding Armor even at a three-digit total', () => {
  let state = start();
  let armor = 96;
  for (let cast = 0; cast < 6; cast++) {
    state = { ...state, heroes: state.heroes.map(unit => ({ ...unit, moveIndex: 5,
      statuses: { ...unit.statuses, armor }, armorWear: 2,
    })) };
    const { action, next } = beat(state, STAG_REFIT);
    armor += STAG_REFIT_ARMOR;
    assert.equal(action.heroes[0]!.statuses.armor, armor);
    assert.equal(armorOf(action.heroes[0]!), armor);
    assert.equal(armorOf(next.heroes[0]!), armor);
    state = next;
  }
});

void test('Stag Armor breaks follow the normal three-quarter rule without a stun', () => {
  const state = start();
  const original = state.heroes[0]!;
  const stag = { ...original, armorWear: 8, statuses: { ...original.statuses, armor: 9 } };
  const broken = takeHit(stag, 5, 'melee');
  assert.equal(armorOf(broken), 0);
  assert.equal(broken.statuses.armor, 7);
  assert.equal(broken.stunTurns, undefined);
  assert.equal(armorOf(refreshArmor(broken)), 7);
  assert.equal(takeHit(broken, 5, 'melee').statuses.armor, 7);
  const prior = takeHit({ ...stag, legacyHalfArmorRecovery: true }, 5, 'melee');
  assert.equal(prior.statuses.armor, 8);
  assert.equal(prior.stunTurns, undefined);
  assert.ok(beat({ ...state, heroes: [broken] }, STAG_ANTLER_CHARGE).action.player.hp < state.player.hp);
  const old = takeHit({ ...stag, legacyStagArmorBreak: true, legacyHalfArmorRecovery: true }, 5, 'melee');
  assert.equal(old.statuses.armor, 5);
  assert.equal(old.stunTurns, 1);
  const one = takeHit({ ...stag, armorWear: 0, statuses: { ...stag.statuses, armor: 1 } }, 5, 'melee');
  assert.equal(armorOf(refreshArmor(one)), 1);
  assert.equal(one.stunTurns, undefined);
});

void test('Iron Avalanche is telegraphed by windup, scales with effective Armor, then spends half once', () => {
  const initial = start();
  const starting = initial.heroes[0]!;
  const stag = { ...starting, hp: Math.floor(starting.maxHp / 2), moveIndex: 3,
    statuses: { ...starting.statuses, armor: 20 },
  };
  const ready = beat({ ...initial, heroes: [stag] }, STAG_WINDUP).next;
  const worn = { ...ready.heroes[0]!, armorWear: 3 };
  const state = { ...ready, heroes: [worn] };
  const intent = describeHeroIntent(worn, [worn], 0, state.player);
  assert.equal(intent.name, STAG_IRON_AVALANCHE);
  const planned = plannedHeroMove(worn, [worn])!.move;
  const attack = planned.effects.find(effect => effect.kind === 'attack')!;
  assert.equal(attack.amount, 51);
  const projected = heroAttackOf(worn, attack).perHit;
  assert.ok(intent.intents.some(chip => chip.text === String(projected)));
  const { action, next } = beat(state, STAG_IRON_AVALANCHE);
  assert.equal(projected, 94);
  assert.equal(state.player.hp - action.player.hp, projected);
  assert.equal(forecastEnemyDamage(state).damage, projected);
  assert.equal(armorOf(action.heroes[0]!), 8);
  assert.equal(action.heroes[0]!.stunTurns, undefined);
  assert.equal(action.heroes[0]!.stagIronAvalancheUsed, true);
  const later = { ...next.heroes[0]!, moveIndex: 10 };
  assert.equal(plannedHeroMove(later, [later])!.move.name, STAG_SLAM);
});

void test('an unrelated stun delays the finisher without consuming it', () => {
  const initial = start();
  const original = initial.heroes[0]!;
  const stag = { ...original, row: 'front' as const, hp: Math.floor(original.maxHp / 2), moveIndex: 4, armorWear: 2 };
  const turn = endTurnSteps({ ...initial, heroes: [{ ...stag, stunTurns: 1 }] });
  assert.ok(turn.some(step => step.move?.name === 'Stunned'));
  assert.ok(!turn.some(step => step.move?.name === STAG_IRON_AVALANCHE));
  const next = turn.at(-1)!.state;
  assert.equal(next.heroes[0]!.stagIronAvalancheUsed, undefined);
  assert.equal(plannedHeroMove(next.heroes[0]!, next.heroes)!.move.name, STAG_IRON_AVALANCHE);
});

void test('Lock the Plates reads current effective Armor and sets up a visible Antler Clamp that pins on hit', () => {
  const initial = endTurn(start());
  const original = initial.heroes[0]!;
  const stag = { ...original, armorWear: 4, statuses: { ...original.statuses, armor: 20 } };
  const state = { ...initial, heroes: [stag] };
  const intent = describeHeroIntent(stag, [stag]);
  assert.equal(intent.name, STAG_LOCK);
  assert.ok(intent.intents.some(chip => chip.kind === 'guard' && chip.text === '40'));
  assert.ok(intent.intents.some(chip => chip.label.includes('Antler Clamp next turn')));
  assert.ok(describeHeroMoveList(WINTERFALL_BOSS_ID).some(move => move.name === STAG_CLAMP));
  const { action, next } = beat(state, STAG_LOCK);
  assert.equal(action.heroes[0]!.guard, 40);
  assert.equal(action.heroes[0]!.stagClampReady, true);
  assert.equal(armorOf(action.heroes[0]!), 20);
  const clamp = plannedHeroMove(next.heroes[0]!, next.heroes)!;
  assert.equal(clamp.move.name, STAG_CLAMP);
  const clampIntent = describeHeroIntent(next.heroes[0]!, next.heroes);
  assert.ok(clampIntent.intents.some(chip => chip.kind === 'frost' && chip.text === '20' && chip.showValue));
  assert.ok(clamp.move.effects.some(effect => effect.kind === 'pin' && effect.amount === 2));
  const landed = beat(next, STAG_CLAMP);
  assert.ok(landed.action.player.hp < next.player.hp);
  assert.equal(landed.action.player.statuses.pin, 2);
  assert.equal(landed.action.player.statuses.frost, 20);
  assert.equal(landed.next.heroes[0]!.stagClampReady, undefined);
  assert.equal(plannedHeroMove(landed.next.heroes[0]!, landed.next.heroes)?.move.name, STAG_WINDUP);

  const escaped = playCard(next, next.hand.indexOf('retreat'), -1);
  assert.notEqual(escaped.heroes[0]!.row, 'front');
  const whiff = beat(escaped, STAG_CLAMP);
  assert.equal(whiff.action.player.hp, escaped.player.hp);
  assert.equal(whiff.action.player.statuses.pin, 0);
  assert.equal(whiff.action.player.statuses.frost, 0);
  assert.equal(whiff.next.heroes[0]!.stagClampReady, undefined);
});

void test('breaking the Stag Armor no longer cancels the queued Clamp', () => {
  const locked = beat(endTurn(start()), STAG_LOCK).next;
  const stag = locked.heroes[0]!;
  const broken = takeHit({ ...stag, armorWear: armorOf(stag) - 1 }, 5, 'melee');
  assert.equal(broken.stunTurns, undefined);
  const { action } = beat({ ...locked, heroes: [broken] }, STAG_CLAMP);
  assert.equal(action.player.statuses.pin, 2);
  assert.equal(action.player.statuses.frost, 0);
});

void test('Clamp Frost equals worn Armor, ignores Might scaling, and shares the blocked hit', () => {
  const started = beat(endTurn(start()), STAG_LOCK).next;
  const unit = started.heroes[0]!;
  const stag = { ...unit, armorWear: 3, might: 1.75, statuses: { ...unit.statuses, armor: 32 } };
  const setup = { ...started, heroes: [stag] };
  const intent = describeHeroIntent(stag, [stag]);
  assert.ok(intent.intents.some(chip => chip.kind === 'frost' && chip.text === '29'));
  assert.equal(beat(setup, STAG_CLAMP).action.player.statuses.frost, 29);
  const blocked = beat({ ...setup, player: { ...setup.player,
    statuses: { ...setup.player.statuses, invincible: 1 },
  } }, STAG_CLAMP).action;
  assert.equal(blocked.player.statuses.frost, 0);
  assert.equal(blocked.player.statuses.pin, 0);
  const wornOut = { ...stag, armorWear: 32 };
  const noFrost = beat({ ...setup, heroes: [wornOut] }, STAG_CLAMP).action;
  assert.equal(noFrost.player.statuses.frost, 0);
  assert.equal(noFrost.player.statuses.pin, 2);
});

void test('v102 and v103 Story preserve original Stag Windup and Clamp; fresh v110 opts into both updates', () => {
  for (const version of [winVersion, NO_SIEGE_PULL_CONQUEST_VERSION, ARMOR_BREAK_CONQUEST_VERSION, STAG_ARMOR_BREAK_CONQUEST_VERSION, ARMOR_THREE_QUARTERS_CONQUEST_VERSION] as const) {
    const legacy = version < ARMOR_BREAK_CONQUEST_VERSION;
    const run = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const path = conquestStops(key, stop, 0, version)[1]!;
    const site = path.site!;
    const battles = buildAreaBattles(site, key, stop, 1, version, 0);
    const bossIndex = battles.findIndex(battle => battle.waves.some(wave => wave.heroIds.includes(WINTERFALL_BOSS_ID)));
    assert.ok(bossIndex >= 0);
    const opened = beginAreaBattle(run, { site, stop: path, battles, battle: bossIndex, wave: 0, separateBossWave: true });
    assert.equal(opened.phase.kind, 'combat');
    const combat = opened.phase.combat;
    assert.equal(!!combat.player.legacyArmorBreak, legacy, 'global rule must follow the issued Story version');
    const stag = combat.heroes.find(hero => hero.heroId === WINTERFALL_BOSS_ID)!;
    assert.ok(stag);
    assert.equal(!!stag.legacyArmorBreak, legacy);
    assert.equal(!!stag.legacyStagArmorBreak, version < STAG_ARMOR_BREAK_CONQUEST_VERSION);
    assert.equal(!!stag.legacyHalfArmorRecovery, version < ARMOR_THREE_QUARTERS_CONQUEST_VERSION);
    const windup = { ...stag, row: 'front' as const, moveIndex: 3 };
    const effects = plannedHeroMove(windup, [windup])?.move.effects;
    assert.deepEqual(effects?.map(effect => effect.kind), legacy ? ['frost', 'guard'] : ['guard', 'brace']);
    const follower = { ...stag, row: 'front' as const, moveIndex: 2, stagClampReady: true as const };
    const clamp = plannedHeroMove(follower, [follower])?.move;
    assert.equal(clamp?.name, STAG_CLAMP);
    const pin = clamp.effects.find(effect => effect.kind === 'pin');
    const hit = clamp.effects.find(effect => effect.kind === 'attack');
    assert.equal(pin?.amount, legacy ? 1 : 2);
    assert.equal(hit?.perHit?.find(effect => effect.status === 'frost')?.amount, legacy ? undefined : armorOf(stag));
  }
});
