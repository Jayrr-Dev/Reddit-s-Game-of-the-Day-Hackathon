import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aimHitChance, canPlayCard, combatOutcome, createHeroUnit, endTurn, endTurnSteps, plannedHeroMove, playCard, startCombat, type TurnStep } from './combat.ts';
import { getHero, MIKHAEL_CHARGE_NAME, MIKHAEL_FINAL_JUDGMENT, MIKHAEL_SKY_CHARGE } from './heroes.ts';
import { describeCard, describeHeroIntent } from './describe.ts';
import { canMove, move, moveFree, offeredMovement } from './movement.ts';
import { heal, loseHp, protectedAmount, takeHit, tickProtection } from './combatant.ts';
import { combatRowOf, preferredRow } from './battlefield.ts';
import { APOSTLES_GATE_NAME, APOSTLES_SPEAR_DAMAGE, HEAVEN_GATE_FLIGHT_MS, HEAVEN_GATES_PROJECTILE_COUNT, HEAVEN_GATES_NAME, heavenGateAccented, heavenGateImpactMs, heavenGateLaunchMs } from './heavenGates.ts';
import { ALOFT_HORIZON_LEVEL } from './rules.ts';
import type { HeroUnit } from './types.ts';

void test('Gates of Heaven limits the 50-shot volley to three simultaneous flights', () => {
  const launches = Array.from({ length: HEAVEN_GATES_PROJECTILE_COUNT }, (_, i) => heavenGateLaunchMs(i));
  assert.equal(launches[0], 0);
  assert.equal(new Set(launches).size, 50);
  launches.forEach((launch, index) => {
    assert.equal(heavenGateImpactMs(index) - launch, HEAVEN_GATE_FLIGHT_MS);
    if (index > 0) assert.equal(launch - launches[index - 1]!, heavenGateAccented(index) ? 160 : 120);
    assert.ok(launches.filter(time => time <= launch && time + HEAVEN_GATE_FLIGHT_MS > launch).length <= 3);
  });
});

void test('Mikhael opens with melee, moves to Midline at half HP, and never dies', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const sword = { ...createHeroUnit('archangelMikhael', 1, 1), hp: 1001, row: 'front' as const, col: 1 };
  const prepared = { ...start, heroes: [sword], energy: 5, hand: ['backhand' as const] };
  const changed = playCard(prepared, 0, sword.uid);
  const spear = changed.heroes[0]!;
  assert.equal(spear.phase, 2);
  assert.equal(spear.uid, sword.uid);
  assert.equal(spear.maxHp, 2000);
  assert.equal(spear.hp, 1000);
  assert.equal(spear.row, 'back');
  assert.equal(preferredRow(spear), 'back');
  assert.equal(changed.fallen.length, 0);
  assert.equal(changed.slain, 0);
  assert.equal(combatOutcome(changed), 'ongoing');

  const spearAttack = plannedHeroMove(spear, [spear])!.move;
  assert.ok(spearAttack.effects.some(effect => effect.kind === 'attack' && effect.type === 'range' && effect.maxRange === 2));
  const retreat = { ...spear, row: 'horizon' as const };
  assert.ok(plannedHeroMove(retreat, [retreat])!.move.effects.every(effect => effect.kind !== 'attack'));
  const regrouped = endTurn({ ...changed, heroes: [retreat] });
  assert.equal(regrouped.heroes[0]?.row, 'back');

  const exhausted = { ...spear, row: 'front' as const, hp: 1 };
  const cleared = playCard({ ...changed, heroes: [exhausted], hand: ['backhand'], energy: 5 }, 0, spear.uid);
  assert.equal(combatOutcome(cleared), 'won');
  assert.equal(cleared.fallen.length, 0);
  assert.equal(cleared.slain, 0);
  assert.equal(getHero('archangelMikhael').survivesDefeat, true);
});

void test('Divine Intervention lasts three turns and spends each HP gate once', () => {
  const start = startCombat({ hp: 666, maxHp: 666, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const sword = { ...start.heroes[0]!, hp: 1501 };
  const ward = takeHit(sword, 1, 'magic');
  assert.equal(ward.hp, 1500);
  assert.equal(ward.statuses.protection, 4);
  assert.equal(ward.cardProtectionTurns, 3);
  assert.equal(takeHit(ward, 100, 'magic').hp, 1495);
  const twoTurns = tickProtection(ward);
  assert.equal(twoTurns.statuses.protection, 4);
  assert.equal(twoTurns.cardProtectionTurns, 2);
  const oneTurn = tickProtection(twoTurns);
  assert.equal(oneTurn.statuses.protection, 4);
  assert.equal(oneTurn.cardProtectionTurns, 1);
  const expired = tickProtection(oneTurn);
  assert.equal(expired.statuses.protection, 0);
  assert.equal(takeHit(heal(expired, 1), 1, 'magic').statuses.protection, 0);

  const cut = { ...expired, row: 'front' as const, hp: 1001 };
  const phased = playCard({ ...start, heroes: [cut], hand: ['backhand'], energy: 5 }, 0, sword.uid).heroes[0]!;
  assert.equal(phased.phase, 2);
  assert.equal(phased.hp, 1000);
  assert.equal(phased.statuses.protection, 4);
  assert.equal(phased.cardProtectionTurns, 3);
  const last = loseHp({ ...tickProtection(tickProtection(tickProtection(phased))), hp: 501 }, 1);
  assert.equal(last.hp, 500);
  assert.equal(last.statuses.protection, 4);
  assert.equal(last.cardProtectionTurns, 3);
  assert.equal(last.divineInterventionMask, 7);
  assert.equal(loseHp({ ...last, hp: 1 }, 1).hp, 0);
});

void test('Skybreak Trinity replaces two spear-phase moves and lands three beats as one action', () => {
  const hero = getHero('archangelMikhael');
  assert.ok(!hero.moves.some(move => move.name === MIKHAEL_SKY_CHARGE));
  assert.ok(!hero.secondPhase!.moves.some(move => ['Grasp of Heaven', 'The Gate Trembles'].includes(move.name)));
  const index = hero.secondPhase!.moves.findIndex(move => move.name === MIKHAEL_SKY_CHARGE);
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const actor = { ...start.heroes[0]!, moveIndex: index, phase: 2 as const, row: 'back' as const, hp: 1000 };
  const ready = { ...start, heroes: [actor] };
  assert.equal(plannedHeroMove(actor, [actor])?.move.name, MIKHAEL_SKY_CHARGE);
  const steps = endTurnSteps(ready);
  const strikes = steps.filter(step => step.skyChargeBeat !== undefined);
  assert.deepEqual(strikes.map(step => step.skyChargeBeat), [-1, 0, 1, 2]);
  assert.deepEqual(strikes.map(step => step.state.player.hp), [333, 317, 301, 252]);
  assert.deepEqual(strikes.map(step => step.state.heroes[0]?.moveIndex), [index, index, index, index + 1]);
  assert.deepEqual(endTurn(ready), steps.at(-1)?.state);
  assert.deepEqual(endTurnSteps(ready), steps);
});

void test('Mikhael recovers from the spear finisher without skipping his phase-two rotation', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  let state = { ...start, player: { ...start.player, trainingImmortal: true },
    heroes: [{ ...start.heroes[0]!, phase: 2 as const, row: 'back' as const, hp: 985 }] } as typeof start;
  const moves = Array.from({ length: 10 }, () => {
    const planned = plannedHeroMove(state.heroes[0]!, state.heroes)?.move.name;
    state = endTurn(state);
    return planned;
  });
  assert.deepEqual(moves, [
    'Light Through the Rift', MIKHAEL_SKY_CHARGE, 'Divine Shield', 'Spear of the Last Seal', APOSTLES_GATE_NAME,
    'Light Through the Rift', MIKHAEL_SKY_CHARGE, 'Divine Shield', 'Spear of the Last Seal', 'Regain Formation',
  ]);
});

void test('Apostle seals fire after four attacks, not after casting or guarding, then stay spent', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const index = getHero('archangelMikhael').secondPhase!.moves.findIndex(move => move.name === APOSTLES_GATE_NAME);
  const unit = { ...start.heroes[0]!, phase: 2 as const, hp: 900, moveIndex: index, row: 'back' as const };
  let state: typeof start = { ...start, player: { ...start.player, trainingImmortal: true }, heroes: [unit] };
  const waves: number[] = [];
  for (let turn = 0; turn < 14; turn++) {
    const steps = endTurnSteps(state);
    const volley = steps.filter(step => step.heavenVolley?.sealOffset !== undefined);
    if (turn === 0) {
      assert.equal(steps.at(-1)?.state.apostlesGate?.remaining, 12);
      assert.equal(volley.length, 0);
    } else assert.ok(!steps.some(step => step.move?.name === APOSTLES_GATE_NAME));
    if (volley.length) {
      assert.ok(steps.slice(0, steps.indexOf(volley[0]!)).some(step => step.attackType));
      assert.deepEqual(volley.map(step => step.heavenVolley?.index), [-1, 0, 1, 2]);
      const first = volley[0]!;
      const last = volley.at(-1)!;
      assert.equal(last.state.player.damageTaken - first.state.player.damageTaken, 3 * APOSTLES_SPEAR_DAMAGE);
      assert.equal(last.state.player.statuses.burn, first.state.player.statuses.burn);
      waves.push(first.heavenVolley!.sealOffset!);
      assert.equal(last.state.apostlesGate?.remaining ?? 0, 12 - waves.length * 3);
    } else if (turn > 0) assert.equal(steps.at(-1)?.state.apostlesGate?.remaining, state.apostlesGate?.remaining);
    const settled = endTurn(state);
    assert.deepEqual(settled, steps.at(-1)?.state);
    state = settled;
  }
  assert.deepEqual(waves, [0, 3, 6, 9]);
  assert.equal(state.apostlesGate, undefined);
});

void test("Heaven's Rapture warns, hits eighteen times as one move at low HP, and resumes his rotation", () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const unit = { ...start.heroes[0]!, phase: 2 as const, hp: 400, moveIndex: 1, row: 'back' as const };
  assert.notEqual(plannedHeroMove({ ...unit, hp: 401 }, [unit])?.move.name, MIKHAEL_FINAL_JUDGMENT);
  assert.equal(describeHeroIntent(unit, [unit]).name, MIKHAEL_FINAL_JUDGMENT);
  const ready = { ...start, heroes: [unit] };
  const charge = endTurnSteps(ready);
  assert.deepEqual(charge.filter(step => step.judgmentBeat !== undefined).map(step => step.judgmentBeat), [-1]);
  const charged = endTurn(ready);
  assert.equal(charged.player.hp, 333);
  assert.equal(charged.heroes[0]?.raptureReady, true);
  assert.equal(charged.heroes[0]?.statuses.aloft, ALOFT_HORIZON_LEVEL);
  assert.equal(charge.find(step => step.judgmentBeat === -1)?.state.heroes[0]?.statuses.aloft, ALOFT_HORIZON_LEVEL);
  assert.equal(charged.heroes[0]?.statuses.protection, 4);
  assert.equal(charged.heroes[0]?.cardProtectionTurns, 1);
  assert.ok(describeHeroIntent(unit, [unit]).intents.some(intent => intent.kind === 'protect' && intent.text === 'IV'));
  assert.equal(charged.heroes[0]?.finalJudgmentCast, undefined);
  assert.equal(charged.turn, ready.turn + 1);
  const steps = endTurnSteps(charged);
  const pulses = steps.filter(step => step.judgmentBeat !== undefined);
  assert.deepEqual(pulses.map(step => step.judgmentBeat), [-3, -2, ...Array.from({ length: 18 }, (_, index) => index)]);
  assert.deepEqual(pulses.map(step => step.state.player.hp), [333, 333, ...Array.from({ length: 18 }, (_, index) => 333 - 16 * (index + 1))]);
  assert.ok(pulses.slice(0, -1).every(step => !step.state.forcedMovement && step.state.heroes[0]?.statuses.aloft === ALOFT_HORIZON_LEVEL));
  assert.deepEqual(pulses.at(-1)?.state.forcedMovement, { count: 1, move: 'backStep', distance: 1 });
  assert.equal(pulses.at(-1)?.state.travelRows, -1);
  const result = endTurn(charged);
  assert.deepEqual(result, steps.at(-1)?.state);
  assert.equal(result.heroes[0]?.raptureReady, false);
  assert.equal(result.player.burnDamageTaken, 288);
  assert.equal(result.player.statuses.burn, 0);
  const horizon = { ...charged.heroes[0]!, row: 'horizon' as const };
  const horizonState = { ...charged, heroes: [horizon] };
  const intent = describeHeroIntent(horizon, [horizon]);
  assert.ok(intent.intents.some(part => part.kind === 'burn' && part.label.includes('Longrange')));
  assert.equal(endTurn(horizonState).player.burnDamageTaken, 288);
  assert.equal(result.heroes[0]?.statuses.aloft, 0);
  assert.equal(result.heroes[0]?.statuses.protection, 0);
  assert.equal(result.playHistory?.filter(entry => 'attackName' in entry && entry.attackName === MIKHAEL_FINAL_JUDGMENT).length, 1);
  assert.equal(result.heroes[0]?.moveIndex, unit.moveIndex);
  assert.equal(plannedHeroMove(result.heroes[0]!, result.heroes)?.move.name, 'Regain Formation');
  const regrouped = endTurn(result);
  assert.equal(plannedHeroMove(regrouped.heroes[0]!, regrouped.heroes)?.move.name, MIKHAEL_SKY_CHARGE);
  const pinned = { ...charged, player: { ...charged.player, statuses: { ...charged.player.statuses, pin: 2 } } };
  // Pin only stops the villain moving itself: enemies still knock it around.
  assert.ok(endTurn(charged).forcedMovement);
  assert.deepEqual(endTurn(pinned).forcedMovement, endTurn(charged).forcedMovement);
  const active = charged.heroes[0]!;
  const limited = { ...active, hp: 550, statuses: { ...active.statuses, hitLimit: 1 } };
  const limitedPulses = endTurnSteps({ ...charged, heroes: [limited] }).filter(step => step.judgmentBeat !== undefined);
  assert.deepEqual(limitedPulses.map(step => step.judgmentBeat), [-3, -2, 0]);
});

void test('After the first Rapture, Mikhael repeats it only at its regular rotation slot', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  let state: typeof start = { ...start, player: { ...start.player, trainingImmortal: true },
    heroes: [{ ...start.heroes[0]!, phase: 2, hp: 400, row: 'back' }] };
  const turns = Array.from({ length: 20 }, () => {
    const steps = endTurnSteps(state);
    state = steps.at(-1)?.state ?? state;
    const windup = steps.find(step => step.judgmentBeat === -1);
    if (windup) assert.equal(windup.state.heroes[0]?.statuses.aloft, ALOFT_HORIZON_LEVEL);
    return windup ? 'charge' :
      steps.some(step => step.judgmentBeat === 0) ? 'fire' : 'other';
  });
  const casts = turns.flatMap((turn, index) => turn === 'charge' ? [index] : []);
  assert.ok(casts.length >= 3);
  casts.forEach((index, i) => {
    assert.equal(turns[index + 1], 'fire');
    if (i > 0) assert.ok(index - casts[i - 1]! >= 5);
  });
});

void test('Heavenbreaker Charge closes from Horizon before hitting and respects a pin', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const chargeIndex = getHero('archangelMikhael').moves.findIndex(move => move.name === MIKHAEL_CHARGE_NAME);
  const unit = { ...start.heroes[0]!, moveIndex: chargeIndex, row: 'horizon' as const };
  assert.equal(plannedHeroMove(unit, [unit])?.move.name, MIKHAEL_CHARGE_NAME);
  const step = endTurnSteps({ ...start, heroes: [unit] }).find(beat => beat.move?.name === MIKHAEL_CHARGE_NAME);
  assert.equal(step?.state.heroes[0]?.row, 'front');
  assert.equal(step?.state.player.hp, 267);
  const pinned = { ...unit, statuses: { ...unit.statuses, pin: 2 } };
  assert.notEqual(plannedHeroMove(pinned, [pinned])?.move.name, MIKHAEL_CHARGE_NAME);
  const blockers = [0, 1, 2].map(col => ({ ...createHeroUnit('squire', 30 + col, 1), row: 'front' as const, col }));
  assert.notEqual(plannedHeroMove(unit, [unit, ...blockers])?.move.name, MIKHAEL_CHARGE_NAME);
});

void test("Marshal's Ward protects Mikhael for three full player turns without counting the cast turn", () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const ward = endTurnSteps(start).find(beat => beat.move?.name.includes('Ward'));
  assert.equal(ward?.state.heroes[0]?.cardProtectionTurns, 3);
  const first = endTurn(start);
  assert.equal(first.heroes[0]?.cardProtectionTurns, 3);
  assert.equal(first.heroes[0]?.statuses.protection, 1);
  const nonWardIndex = getHero('archangelMikhael').moves.findIndex(move => move.name === 'Sword of the Host');
  const second = endTurn({ ...first, heroes: [{ ...first.heroes[0]!, moveIndex: nonWardIndex }] });
  assert.equal(second.heroes[0]?.cardProtectionTurns, 2);
  assert.equal(second.heroes[0]?.statuses.protection, 1);
  const third = endTurn(second);
  assert.equal(third.heroes[0]?.cardProtectionTurns, 1);
  assert.equal(third.heroes[0]?.statuses.protection, 1);
  const expired = endTurnSteps(third)[0]?.state.heroes[0];
  assert.equal(expired?.cardProtectionTurns, 0);
  assert.equal(expired?.statuses.protection, 0);
});

void test('Gates of Heaven lingers three full turns and fires 50 seeded fire hits', () => {
  const start = startCombat({ hp: 1000, maxHp: 1000, deck: ['backhand'],
    heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const castIndex = getHero('archangelMikhael').moves.findIndex(move => move.name === HEAVEN_GATES_NAME);
  const caster = { ...start.heroes[0]!, moveIndex: castIndex };
  for (const row of ['front', 'back', 'horizon'] as const) {
    const enemy = { ...caster, row };
    assert.notEqual(plannedHeroMove(enemy, [enemy])?.move.name, HEAVEN_GATES_NAME);
    assert.equal(endTurnSteps({ ...start, heroes: [enemy] }).some(step => step.state.heavenGates), false);
  }
  const aloft = { ...caster, row: 'horizon' as const, statuses: { ...caster.statuses, aloft: 1 } };
  const ready = { ...start, heroes: [aloft] };
  assert.match(describeHeroIntent(aloft, [aloft]).intents.find(intent => intent.kind === 'summon')?.label ?? '', /^Aloft only\. Opens 50 gold sigils\. After 3 turns, 50 firebolts/);
  const grounded = playCard({ ...ready, hand: ['beckon'], energy: 5 }, 0, aloft.uid);
  assert.equal(grounded.heroes[0]?.statuses.aloft, 0);
  assert.equal(grounded.heroes[0]?.row, 'horizon', 'pulling him down leaves him in the far lane');
  assert.notEqual(describeHeroIntent(grounded.heroes[0]!, grounded.heroes).name, HEAVEN_GATES_NAME);
  assert.ok(endTurnSteps(grounded).every(step => step.move?.name !== HEAVEN_GATES_NAME && !step.state.heavenGates));
  const cast = endTurnSteps(ready);
  assert.ok(cast.some(step => step.move?.name === HEAVEN_GATES_NAME));
  assert.equal(cast.some(step => step.heavenVolley), false);
  assert.equal(cast.find(step => step.move?.name === HEAVEN_GATES_NAME)?.state.heroes[0]?.row, 'horizon');
  let round = cast.at(-1)!.state;
  assert.equal(round.heavenGates?.firesOnTurn, ready.turn + 3);
  // The gates are already created: pulling Mikhael in does not stop them.
  round = { ...round, heroes: [{ ...round.heroes[0]!, row: 'front', statuses: { ...round.heroes[0]!.statuses, aloft: 0 } }] };
  for (let i = 0; i < 2; i++) {
    const holding = endTurnSteps(round);
    assert.equal(holding.some(step => step.heavenVolley), false);
    round = holding.at(-1)!.state;
  }
  const launch = endTurnSteps(round).filter(step => step.heavenVolley);
  assert.deepEqual(launch, endTurnSteps(round).filter(step => step.heavenVolley));
  assert.equal(launch.length, 1 + HEAVEN_GATES_PROJECTILE_COUNT);
  assert.equal(launch[0]?.heavenVolley?.index, -1);
  assert.equal(launch[0]?.state.heavenGates, undefined);
  assert.equal(launch.at(-1)!.state.player.statuses.burn - launch[0]!.state.player.statuses.burn, 50);
  const rolls = launch.slice(1).map((step, i) => {
    assert.equal(step.heavenVolley?.index, i);
    assert.equal(step.attackType, 'magic');
    const before = launch[i]!.state.player;
    const after = step.state.player;
    assert.equal(after.statuses.burn - before.statuses.burn, 1);
    const burnDamage = (after.burnDamageTaken ?? 0) - (before.burnDamageTaken ?? 0);
    assert.equal(burnDamage, 1);
    return before.hp - after.hp - burnDamage;
  });
  assert.ok(rolls.every(damage => damage >= 1 && damage <= 3));
  assert.ok(new Set(rolls).size > 1);
  const next = launch.at(-1)!.state;
  const mikhael = { ...next.heroes[0]!, row: 'horizon' as const };
  assert.ok(plannedHeroMove(mikhael, [mikhael])?.move.name.includes('Ward'));
  assert.equal(mikhael.moveIndex, 0);
  const spearRound = { ...round, heroes: [{ ...round.heroes[0]!, row: 'back' as const, phase: 2 as const, moveIndex: 0 }] };
  const spearVolley = endTurnSteps(spearRound).filter(step => step.heavenVolley);
  assert.equal(spearVolley.at(-1)?.state.heroes[0]?.moveIndex, 1);
  const immune = { ...round, heroes: [{ ...round.heroes[0]!, row: 'front' as const, moveIndex: 0 }],
    player: { ...round.player, statuses: { ...round.player.statuses, invincible: 1 } } };
  const blocked = endTurnSteps(immune).filter(step => step.heavenVolley);
  assert.equal(blocked.length, 1 + HEAVEN_GATES_PROJECTILE_COUNT);
  assert.equal(blocked.at(-1)?.state.player.statuses.burn, blocked[0]?.state.player.statuses.burn);
});

void test('Mikhael opens with Ward, then Ascension, Gates of Heaven and Heavenbreaker Charge', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'],
    heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const opener = endTurnSteps(start);
  assert.ok(opener.find(beat => beat.move)?.move?.name.includes('Ward'));
  const warded = opener.at(-1)!.state;
  assert.equal(warded.heroes[0]?.statuses.protection, 1);
  assert.equal(warded.heroes[0]?.guard, 200);
  const shovedBack = { ...warded.heroes[0]!, row: 'horizon' as const };
  assert.ok(plannedHeroMove(shovedBack, [shovedBack])?.move.name.includes('Ascension'));

  const flight = endTurnSteps(warded);
  assert.equal(flight.find(beat => beat.move)?.move?.name, "The Taxiarch's Ascension");
  const flying = flight.at(-1)!.state;
  assert.equal(flying.heroes[0]?.statuses.aloft, 3);
  assert.equal(flying.heroes[0]?.statuses.protection, 2);
  assert.equal(flying.heroes[0]?.cardProtectionTurns, 3);
  assert.equal(flying.player.hp, start.player.hp);
  assert.equal(flying.heavenGates, undefined);

  const gateCast = endTurnSteps(flying);
  assert.equal(gateCast.find(beat => beat.move)?.move?.name, HEAVEN_GATES_NAME);
  const ringed = gateCast.at(-1)!.state;
  assert.equal(ringed.heroes[0]?.statuses.aloft, 3);
  assert.equal(ringed.heavenGates?.firesOnTurn, flying.turn + 3);
  assert.equal(gateCast.some(beat => beat.heavenVolley), false);
  assert.equal(ringed.player.hp, start.player.hp);

  for (const row of ['front', 'horizon'] as const) {
    const airborne: HeroUnit = { ...ringed.heroes[0]!, row };
    const dive: TurnStep | undefined = endTurnSteps({ ...ringed, heroes: [airborne] })
      .find(beat => beat.move?.name === MIKHAEL_CHARGE_NAME);
    assert.equal(dive?.attackType, 'melee');
    assert.equal(dive?.state.player.hp, start.player.hp - 66);
    assert.equal(dive?.state.heroes[0]?.row, 'front');
    assert.equal(dive?.state.heroes[0]?.statuses.aloft, 0);
    assert.deepEqual(dive?.state.heavenGates, ringed.heavenGates);
  }
});

void test('Mikhael often prepares Gates in response to real Knockback, but not with a volley pending', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['hurlAside'],
    heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const roster = getHero('archangelMikhael').moves;
  const watching = roster.findIndex(move => move.name === 'Sword of the Host');
  const boss: HeroUnit = { ...start.heroes[0]!, row: 'front', moveIndex: watching };
  const shove = (rng: number, rows: 1 | 2, pending = false, pinned = false) => {
    const combatant = pinned ? { ...boss, statuses: { ...boss.statuses, pin: 1 } } : boss;
    return playCard({ ...start, rng, energy: 5, heroes: [combatant],
      hand: [rows === 1 ? 'hurlAside' : 'ruin'],
      ...(pending && { heavenGates: { actorUid: boss.uid, firesOnTurn: start.turn + 3, seed: 42 } }),
    }, 0, boss.uid);
  };
  for (const rows of [1, 2] as const) {
    const trials = Array.from({ length: 100 }, (_, i) => shove(i, rows));
    const reactions = trials.filter(fight => fight.heroes[0]?.moveIndex !== watching);
    assert.ok(reactions.length >= 65 && reactions.length <= 95, `${rows} row(s): ${reactions.length}`);
    const reacted = reactions[0]!;
    assert.deepEqual(trials[0], shove(0, rows));
    const firstMove = plannedHeroMove(reacted.heroes[0]!, reacted.heroes)?.move;
    assert.ok(firstMove?.name.includes('Ascension'));
    const airborne = endTurn(reacted);
    assert.equal(airborne.heavenGates, undefined);
    assert.equal(plannedHeroMove(airborne.heroes[0]!, airborne.heroes)?.move.name, HEAVEN_GATES_NAME);
  }
  assert.equal(shove(9, 2, true).heroes[0]?.moveIndex, watching);
  assert.equal(shove(9, 2, true).heavenGates?.seed, 42);
  // Pin no longer stops the shove, so a pinned Mikhael reacts just like an unpinned one.
  assert.equal(shove(9, 2, false, true).heroes[0]?.moveIndex, shove(9, 2).heroes[0]?.moveIndex);
});

void test('Neither Mikhael phase can summon Alpha or Omega', () => {
  const mikhael = getHero('archangelMikhael');
  assert.ok([...mikhael.moves, ...mikhael.secondPhase!.moves]
    .every(move => move.effects.every(effect => effect.kind !== 'summon')));
});

void test('Divine Shield applies Protection VI for two turns and cleanses two of Mikhael’s afflictions in either phase', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'],
    heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const boss = start.heroes[0]!;
  const definition = getHero('archangelMikhael');
  for (const phase of [1, 2] as const) {
    const moves = phase === 2 ? definition.secondPhase!.moves : definition.moves;
    const ward: HeroUnit = { ...boss, ...(phase === 2 && { phase }), moveIndex: moves.findIndex(move => move.name === 'Divine Shield'),
      statuses: { ...boss.statuses, hex: 7, bleed: 6, shock: 2 } };
    const state = { ...start, heroes: [ward] };
    const beat = endTurnSteps(state).find(step => step.move?.name === 'Divine Shield');
    assert.ok(beat);
    const shielded = beat.state.heroes[0]!;
    assert.equal(beat.state.player.hp, start.player.hp);
    assert.equal(shielded.statuses.protection, 6);
    assert.equal(shielded.cardProtectionTurns, 2);
    assert.equal(protectedAmount(shielded, 300), 15);
    assert.equal((['hex', 'bleed', 'shock'] as const).filter(id => shielded.statuses[id] > 0).length, 1);
    const intent = describeHeroIntent(ward, [ward]).intents.find(item => item.kind === 'protect');
    assert.equal(intent?.label, 'Protection VI\nReduce damage taken by 95%\nLasts 2 turns\nCannot stack or refresh');
    const nextTurn = endTurn(beat.state);
    assert.equal(nextTurn.heroes[0]?.statuses.protection, 6);
    assert.equal(nextTurn.heroes[0]?.cardProtectionTurns, 1);
    assert.equal(protectedAmount(nextTurn.heroes[0]!, 300), 15);
    const expired = endTurnSteps(nextTurn)[0]?.state.heroes[0];
    assert.equal(expired?.statuses.protection, 0);
    assert.equal(expired?.statuses.malaise, 0);
  }
});

void test("Marshal's Ward displays and grants 10% of Mikhael's max HP, not current HP", () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['backhand'],
    heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const boss = { ...start.heroes[0]!, maxHp: 1600, hp: 1400 };
  const intent = describeHeroIntent(boss, [boss]).intents.find(item => item.kind === 'guard');
  assert.equal(intent?.label, 'Guard 160 · 10% max HP');
  const ward = endTurnSteps({ ...start, heroes: [boss] }).find(beat => beat.move?.name.includes('Ward'));
  assert.equal(ward?.state.heroes[0]?.guard, 160);
});

void test('Card damage previews account for Protection IV and VI, except guaranteed Dispel and Piercing', () => {
  const state = startCombat({ hp: 333, maxHp: 333, deck: ['arcaneBolt'],
    heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const boss = state.heroes[0]!;
  const line = (card: 'arcaneBolt' | 'blackArrow' | 'dispel', foe: HeroUnit) =>
    describeCard(card, state.player, foe).find(rule => rule.startsWith('Damage '));
  const raw = Number(line('arcaneBolt', boss)?.slice(7));
  assert.ok(raw > 1);
  for (const tier of [4, 6]) {
    const protectedBoss = { ...boss, statuses: { ...boss.statuses, protection: tier } };
    assert.equal(line('arcaneBolt', protectedBoss), 'Damage ' + Math.ceil(raw * .05));
    assert.ok(describeCard('chaosBolt', state.player, protectedBoss).includes('Burn 4'));
    assert.equal(line('blackArrow', protectedBoss), line('blackArrow', boss));
    assert.equal(line('dispel', protectedBoss), line('dispel', boss));
    assert.equal(line('dispel', { ...protectedBoss,
      statuses: { ...protectedBoss.statuses, instinct: 1 } }), 'Damage 1');
  }
});

void test('Charge stays available under Aloft Mikhael until a grounded unit occupies Frontline', () => {
  const start = startCombat({ hp: 333, maxHp: 333, deck: ['spiteBolt'],
    heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const ready = { ...endTurn(endTurn(start)), energy: 4, hand: ['spiteBolt' as const] };
  const aloft = ready.heroes[0]!;
  assert.equal(aloft.statuses.aloft, 3);
  assert.equal(combatRowOf(aloft), 'horizon');
  assert.equal(offeredMovement(ready), 'charge');
  assert.ok(canMove(ready, 'charge'));
  for (const charged of [move(ready, 'charge'), moveFree(ready, 'charge')]) {
    const approached = charged.heroes[0]!;
    assert.equal(charged.travelRows, (ready.travelRows ?? 0) + 1);
    assert.equal(approached.row, aloft.row);
    assert.equal(approached.statuses.aloft, 3);
    assert.equal(combatRowOf(approached), 'back');
    assert.equal(aimHitChance(charged, 0, approached), aimHitChance(ready, 0, aloft), "Aloft evasion does not change with distance");
    assert.equal(canPlayCard({ ...charged, hand: ['backhand'] }, 0), false);
    assert.equal(offeredMovement(charged), 'charge');
    assert.equal(canMove(charged, 'charge'), true);
    assert.equal(charged.player.statuses.momentum, 1);
    const beneath = move(charged, 'charge');
    assert.equal(combatRowOf(beneath.heroes[0]!), 'front');
    assert.equal(beneath.heroes[0]?.statuses.aloft, 3);
    assert.equal(beneath.travelRows, (ready.travelRows ?? 0) + 2);
    assert.equal(canPlayCard({ ...beneath, hand: ['backhand'] }, 0), false);
    assert.equal(offeredMovement(beneath), 'charge');
    assert.equal(beneath.player.statuses.momentum, 2);
    const landed = playCard({ ...beneath, energy: 4, hand: ['beckon'] }, 0, approached.uid);
    assert.equal(landed.heroes[0]?.statuses.aloft, 0, 'Pull 1 grounds him at Horizon 1');
    assert.equal(landed.heroes[0]?.row, 'front');
    assert.equal(canPlayCard({ ...landed, energy: 4, hand: ['backhand'] }, 0), true);
    assert.equal(offeredMovement(landed), 'backStep');
    const farther = move({ ...beneath, trainingInfiniteEnergy: true }, 'charge');
    assert.equal(farther.travelRows, (ready.travelRows ?? 0) + 3);
    assert.equal(farther.heroes[0]?.statuses.aloft, 3);
    assert.equal(offeredMovement(farther), 'charge');
    assert.equal(farther.player.statuses.momentum, 2);
    assert.equal(move(farther, 'charge').player.statuses.momentum, 2);
    const grounded = { ...createHeroUnit('squire', approached.uid + 1, 1), row: 'front' as const, col: 0 };
    assert.equal(offeredMovement({ ...farther, heroes: [...farther.heroes, grounded] }), 'backStep');
    const pulled = playCard({ ...charged, heroes: [{ ...approached, statuses: { ...approached.statuses, aloft: 1 } }],
      hand: ['beckon'] }, 0, approached.uid).heroes[0]!;
    assert.equal(pulled.statuses.aloft, 0);
    assert.equal(pulled.row, 'back');
    const retreated = move(charged, 'backStep');
    assert.equal(combatRowOf(retreated.heroes[0]!), 'horizon');
    assert.equal(retreated.travelRows, ready.travelRows ?? 0);
  }
});

void test('Mikhael knocks the villain back even when he lands from Aloft to strike', () => {
  const start = startCombat({ hp: 999, maxHp: 999, deck: ['backhand'], heroIds: ['archangelMikhael'], might: 1, seed: 9 });
  const knockers = [
    { name: 'Divide the Earth', phase: undefined },
    { name: 'Spear of the Last Seal', phase: 2 },
  ] as const;
  for (const { name, phase } of knockers) {
    const base = { ...createHeroUnit('archangelMikhael', 1, 1), row: 'front' as const, col: 1 };
    const unit: HeroUnit = phase ? { ...base, phase } : base;
    const moveIndex = (phase ? getHero('archangelMikhael').secondPhase!.moves : getHero('archangelMikhael').moves)
      .findIndex(heroMove => heroMove.name === name);
    const diving = { ...unit, moveIndex, statuses: { ...unit.statuses, aloft: 2 } };
    const step = endTurnSteps({ ...start, heroes: [diving] }).find(beat => beat.move?.name === name);
    assert.ok(step, name);
    assert.equal(step.state.forcedMovement?.distance, 1, name);
    assert.equal(step.state.heroes[0]?.row, 'back', name);
  }
});
