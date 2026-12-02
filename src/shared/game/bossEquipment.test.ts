import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS_EQUIPMENT, BOSS_DROP_CHANCE, bossHpPayment, rollBossEquipment, signatureDropFor } from './bossEquipment.ts';
import { AREA_BOSSES, buildAreaBattles, conquestStops } from './conquestAreas.ts';
import { buildSecretBattles } from './secretEncounters.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { hashSeed, nextInt } from './rng.ts';
import { implementedEquipment } from './equipmentCatalog.ts';
import { equipmentRuleLines, equipmentRuleTone } from './equipmentCopy.ts';
import { getCard } from './cards.ts';
import { playCard, startCombat, finishPlayerTurn, startPlayerTurn } from './combat.ts';
import { bossCardProcs } from './bossEquipmentRules.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { stopSeed } from './kingdom.ts';
import { characterBonuses, createCharacter, traitHealth } from './character.ts';
import { goldRewardFor } from './gold.ts';
import { existsSync } from 'node:fs';

void test('all named Conquest boss routes, including both sides, secrets, and optional dragons, have exactly one signature', () => {
  const covered = new Set<string>();
  for (const version of [1, 4, 5] as const) {
    for (let region = 0; region < 9; region++) {
      const capital = (region + 1) * STOPS_PER_REGION;
      for (const stop of [capital - 1, capital]) for (const path of [0, 1] as const) {
        for (const [index, choice] of conquestStops('boss-drops', stop, path, version).entries()) {
          if (!choice.site) continue;
          for (const battle of buildAreaBattles(choice.site, 'boss-drops', stop, index, version)) {
            if (battle.finish === 'elite') { assert.equal(signatureDropFor(battle), undefined); continue; }
            const item = signatureDropFor(battle);
            assert.ok(item, choice.site.name);
            assert.equal(item.rarity, battle.finish === 'location-boss' ? 'Epic' : 'Legendary');
            covered.add(item.id);
          }
        }
      }
      for (const battle of buildSecretBattles(region).filter(match => match.finish === 'secret-boss')) {
        const item = signatureDropFor(battle);
        assert.equal(item?.rarity, 'Legendary');
        if (item) covered.add(item.id);
      }
    }
  }
  for (const boss of AREA_BOSSES) {
    const item = signatureDropFor({ finish: 'dragon-boss', waves: [{ heroIds: [boss], name: boss }], rooms: 0, secrets: 0 });
    assert.equal(item?.rarity, 'Legendary');
    if (item) covered.add(item.id);
  }
  assert.equal(covered.size, 34);
  assert.equal(new Set(BOSS_EQUIPMENT.map(item => item.id)).size, covered.size);
  for (const item of BOSS_EQUIPMENT) {
    assert.ok(existsSync(new URL('../../../public/equipment/' + item.art, import.meta.url)), item.id);
    assert.ok(!implementedEquipment.some(gear => String(gear.id) === item.id));
    assert.equal(equipmentRuleLines(item.id)?.[1]?.modifier, true);
  }
});

void test('drop roll is deterministic, optional, exclusive to its boss, and cannot duplicate owned equipment', () => {
  const battle = buildSecretBattles(0).at(-1)!;
  const item = signatureDropFor(battle)!;
  for (let s = 0; s < 100; s++) {
    const seed = hashSeed('secret:' + s);
    const expected = nextInt(seed, 100)[0] < BOSS_DROP_CHANCE.secret ? item : undefined;
    assert.equal(rollBossEquipment(battle, seed, []), expected);
    assert.equal(rollBossEquipment(battle, seed, [item]), undefined);
  }
});

void test('Rio selects the actual surviving enemy hit and spends once per turn', () => {
  const state = startCombat({ hp: 100, maxHp: 100, seed: 678, deck: ['backhand'], heroIds: ['squire'], might: 1,
    equipment: { rings: ['vr-boss-oathbound-talon'], amulet: null } });
  const foe = { ...state.heroes[0]!, hp: 400, maxHp: 400 };
  const before = { ...state, heroes: [foe] };
  const landed = { ...before, heroes: [{ ...foe, hp: 395 }] };
  const multi = { ...getCard('backhand'), effects: [{ kind: 'damage', amount: 2, hits: 2, target: 'one' }] } as const;
  assert.equal(bossCardProcs(before, before, multi, [foe.uid], false).procs.length, 0);
  assert.equal(bossCardProcs(before, landed, multi, [foe.uid], false).procs[0]?.uid, foe.uid);
  assert.equal(bossCardProcs(before, { ...landed, equipmentCounters: { 'vr-boss-oathbound-talon': landed.turn } }, multi, [foe.uid], false).procs.length, 0);
  assert.equal(bossCardProcs(before, { ...landed, heroes: [{ ...foe, hp: 0 }] }, multi, [foe.uid], false).procs.length, 0);
});

void test('a named city boss win grants the exact item before picking a card and keeps it through a reroll', () => {
  const stopNumber = STOPS_PER_REGION * 2 - 1;
  const site = { name: "Griffon's Watch", map: 'Mountain Pass', kind: 'city', flavour: '', cityBoss: 'grandGriffon' } as const;
  let day = '';
  for (let i = 0; !day; i++) {
    const key = 'rio-loot:' + i;
    if (nextInt(stopSeed(key, 'boss-gear:0:' + site.name + ':0', stopNumber), 100)[0] < BOSS_DROP_CHANCE.city) day = key;
  }
  const battle = { finish: 'location-boss', waves: [{ name: 'City Boss', heroIds: ['grandGriffon'] }], rooms: 0, secrets: 0 } as const;
  const stop = { kind: 'horde', heroIds: [], site } as const;
  const combat = startCombat({ hp: 100, maxHp: 100, seed: 678, deck: ['backhand'], heroIds: ['grandGriffon'], might: 1 });
  const foe = { ...combat.heroes[0]!, row: 'front' as const, col: 1, hp: 1, guard: 0 };
  const state: RunState = { ...createRun(day), conquestVersion: 5, stop: stopNumber,
    area: { site, stop: { ...stop, heroIds: [] }, battles: [battle], battle: 0, wave: 0 },
    phase: { kind: 'combat', stop: { ...stop, heroIds: [] }, combat: { ...combat, heroes: [foe], energy: 5, hand: ['backhand'] } } };
  const action = { type: 'playCard', handIndex: 0, targetUid: foe.uid } as const;
  const win = runReducer(state, action);
  assert.equal(win.phase.kind, 'reward');
  if (win.phase.kind !== 'reward') return;
  const loot = win.phase.bossLoot;
  assert.equal(loot, 'vr-boss-oathbound-talon');
  assert.equal(win.character.inventory.filter(item => item.id === loot).length, 1);
  const rerolled = runReducer(win, { type: 'rerollReward' });
  assert.equal(rerolled.phase.kind === 'reward' && rerolled.phase.bossLoot, win.phase.bossLoot);
  assert.deepEqual(rerolled.character.inventory, win.character.inventory);
  const old = runReducer({ ...state, conquestVersion: 4 }, action);
  assert.equal(old.character.inventory.some(item => item.id === 'vr-boss-oathbound-talon'), false);
});

void test('Rio’s equipped ring applies exactly one Shock proc across two real multi-hit cards', () => {
  const combat = startCombat({ hp: 100, maxHp: 100, seed: 678, deck: ['twinDaggers','twinDaggers'], heroIds: ['squire'], might: 1,
    equipment: { rings: ['vr-boss-oathbound-talon'], amulet: null } });
  const target = { ...combat.heroes[0]!, hp: 500, maxHp: 500, guard: 0, row: 'front' as const, col: 1 };
  const before = { ...combat, energy: 5, hand: ['twinDaggers','twinDaggers'] as const, heroes: [target] };
  const setup = { ...before, hand: [...before.hand] };
  const hit = playCard(setup, 0, target.uid);
  assert.ok(hit.heroes[0]!.hp < target.hp);
  assert.equal(hit.heroes[0]!.statuses.shock, 4);
  assert.equal(hit.equipmentCounters?.['vr-boss-oathbound-talon'], hit.turn);
  const hitAgain = playCard(hit, 0, target.uid);
  assert.equal(hitAgain.equipmentCounters?.['vr-boss-oathbound-talon'], hitAgain.turn);
  assert.ok(hitAgain.heroes[0]!.statuses.shock <= 4);
});

void test('the dialog distinguishes penalties from beneficial cost and Wait reductions', () => {
  for (const text of ['Pay 4 HP','Damage -15%','Energy Cost +1','Breaks after use']) assert.equal(equipmentRuleTone({ text }), 'drawback');
  for (const text of ['Burn +2','Cost -1','Energy Cost -2','Wait -1']) assert.equal(equipmentRuleTone({ text }), 'benefit');
  assert.equal(equipmentRuleTone({ text: 'First card each turn', modifier: true }), 'condition');
});

void test('Last Seal takes rounded-up current HP from a Max HP percentage and never changes the cap', () => {
  assert.equal(bossHpPayment(101, 12), 13);
  const ready = startCombat({ hp: 101, maxHp: 101, seed: 21, deck: ['bulwark'], heroIds: ['squire'], might: 1,
    equipment: { rings: [], amulet: 'vr-boss-last-seal' } });
  const before = { ...ready, energy: 10, hand: ['bulwark' as const] };
  const paid = playCard(before, 0, -1);
  assert.equal(paid.player.hp, 88);
  assert.equal(paid.player.maxHp, 101);
  assert.equal(paid.player.hpPaid, 13);
  assert.equal(paid.player.guard, 15);
  const low = playCard({ ...before, player: { ...before.player, hp: 13 } }, 0, -1);
  assert.equal(low.player.hp, 13);
  assert.equal(low.player.guard, 0);
});

void test('Basalt Sleep blocks banking, not current Energy or the next turn refill', () => {
  const retained = { rings: ['iron-ring'], amulet: null };
  const amulet = { ...retained, amulet: 'vr-boss-basalt-sleep' };
  const start = startCombat({ hp: 100, maxHp: 100, seed: 29, deck: ['glacierSeal'], heroIds: ['squire'], might: 1, equipment: amulet });
  const before = { ...start, energy: 10, hand: ['glacierSeal' as const] };
  const used = playCard(before, 0, -1);
  assert.equal(before.energy - used.energy, getCard('glacierSeal').cost);
  assert.equal(used.player.statuses.brace, 2);
  const bankable = finishPlayerTurn({ ...used, player: { ...used.player, equipment: retained }, equipmentCounters: {} });
  const blocked = finishPlayerTurn(used);
  assert.equal(bankable.reserve, 1);
  assert.equal(blocked.reserve, 0);
  const plainTurn = startPlayerTurn({ ...bankable, reserve: 0 });
  assert.equal(startPlayerTurn(blocked).energy, plainTurn.energy);
});

void test('Eightfold Seal reduces standard draw, and taking off the Seventh Seal restores the cap without healing', () => {
  assert.equal(characterBonuses({}, { rings: ['vr-boss-eightfold-seal'], amulet: null }).cardsPerTurn,
    characterBonuses().cardsPerTurn - 1);
  const fresh = createCharacter();
  const marked = { ...fresh, equipment: { ...fresh.equipment, rings: ['vr-boss-seventh-seal'] } };
  const lowered = traitHealth(100, 100, {}, marked, 0, 100);
  assert.deepEqual(lowered, { hp: 90, maxHp: 90 });
  assert.deepEqual(traitHealth(50, lowered.maxHp, {}, fresh, 0, 100), { hp: 50, maxHp: 100 });
});

void test('Greed’s activated tithe discounts battle Gold, and the Halo reduces only the boss roll threshold', () => {
  const battle = buildSecretBattles(0).at(-1)!;
  let seed = 0;
  for (; nextInt(seed, 100)[0] < 15 || nextInt(seed,100)[0] >= 25; seed++) { /* find a normal-only win */ }
  assert.ok(rollBossEquipment(battle, seed, []));
  assert.equal(rollBossEquipment(battle, seed, [], 10), undefined);
  const unpenalized = goldRewardFor('tithe', 4, 'elite');
  assert.equal(goldRewardFor('tithe', 4, 'elite', undefined, undefined, undefined, 0, 25), Math.floor(unpenalized * .75));
  const ready = startCombat({ hp: 100, maxHp: 100, seed: 42, deck: ['glacierSeal'], heroIds: ['squire'], might: 1,
    equipment: { rings: [], amulet: 'vr-boss-gluttons-tithe' } });
  const used = playCard({ ...ready, energy: 4, hand: ['glacierSeal'] }, 0, -1);
  assert.equal(used.equipmentCounters?.bossGoldPenalty, 25);
});

void test('Lust’s Velvet Thrall rings once after a real Bleed application and pays current HP', () => {
  const combat = startCombat({ hp: 100, maxHp: 100, seed: 678, deck: ['reapingCuts', 'reapingCuts'], heroIds: ['squire'], might: 1,
    equipment: { rings: ['vr-boss-velvet-thrall'], amulet: null } });
  const target = { ...combat.heroes[0]!, hp: 500, maxHp: 500, guard: 0, row: 'front' as const, col: 1 };
  const hand: typeof combat.hand = ['reapingCuts', 'reapingCuts'];
  const setup = { ...combat, energy: 5, hand, heroes: [target] };
  const first = playCard(setup, 0, target.uid);
  assert.equal(first.player.hp, 95);
  assert.equal(first.player.maxHp, 100);
  const unringed = playCard({ ...setup, player: { ...setup.player, equipment: { rings: [], amulet: null } } }, 0, target.uid);
  assert.equal(first.heroes[0]!.statuses.bleed, unringed.heroes[0]!.statuses.bleed + 5);
  const second = playCard(first, 0, target.uid);
  assert.equal(second.player.hp, 95);
  assert.equal(second.equipmentCounters?.['vr-boss-velvet-thrall'], first.turn);
});
