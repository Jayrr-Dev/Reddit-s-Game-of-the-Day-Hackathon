import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  characterBonuses,
  createCharacter,
  equipItem,
  traitNodeArms,
  traitNodeIds,
  traitNodeGains,
  type TraitId,
} from './character.ts';
import { combatantBonuses } from './combatant.ts';
import { replayForScore } from './replayForScore.ts';
import {
  applyCharacterAction,
  createRun,
  isRunAction,
  replayRun,
  runReducer,
  type RunAction,
} from './run.ts';
import { createSandboxWith, retryTrainingFight } from './sandbox.ts';

const chooseNode = (
  trait: TraitId,
  node: number,
  owned: boolean
) => ({ type: 'setTraitNode', trait, node, owned }) as const;
const enter = { type: 'chooseStop', option: 0 } as const;

void test('live buys start at the paid star, advance one node along a chosen arm and only refund its tip', () => {
  const day = 'connected-ranks';
  const [first, second, third] = traitNodeArms('strength').left;
  assert.ok(first && second && third);
  const fresh = createRun(day, undefined, 0, 1);
  assert.equal(runReducer(fresh, chooseNode('strength', first, true)), fresh);
  const root = chooseNode('strength', 1, true);
  const start = runReducer(fresh, root);
  assert.equal(runReducer(start, chooseNode('strength', second, true)), start);
  const actions: RunAction[] = [
    root,
    chooseNode('strength', first, true),
    chooseNode('strength', second, true),
    enter,
  ];
  const playing = replayRun(day, actions, undefined, 0, 1);
  assert.ok(playing.phase.kind === 'combat');
  assert.equal(playing.character.traits.strength, 3);
  assert.equal(
    runReducer(playing, chooseNode('strength', first, false)),
    playing
  );
  assert.equal(runReducer(playing, chooseNode('strength', 1, false)), playing);
  const refund = chooseNode('strength', second, false);
  const changed = runReducer(playing, refund);
  assert.ok(changed.phase.kind === 'combat');
  assert.deepEqual(
    traitNodeIds(
      changed.character.traits,
      changed.character.traitNodes,
      'strength'
    ),
    [1, first].sort((a, b) => a - b)
  );
  assert.deepEqual(
    combatantBonuses(changed.phase.combat.player),
    characterBonuses(
      changed.character.traits,
      changed.character.equipment,
      changed.character.traitNodes, false, false, true, 0, true, true
    )
  );
  assert.deepEqual(
    replayForScore(day, [...actions, refund], 1).phase,
    changed.phase
  );
  for (const invalid of [0, -1, 65, 2.5])
    assert.equal(isRunAction(chooseNode('strength', invalid, true)), false);
});
void test('each arm can reach its final node without spending points in the other arms', () => {
  const arms = traitNodeArms('vigor');
  assert.equal(arms.mixed.length, 0);
  for (const [arm, stat] of [[arms.left, 'maxHp'], [arms.right, 'shieldPercent']] as const) {
    assert.ok(arm.length > 0);
    for (const id of arm) {
      assert.deepEqual(Object.keys(traitNodeGains('vigor', id)), [stat]);
      assert.deepEqual(Object.keys(traitNodeGains('vigor', id, true)), [stat]);
    }
    let character = { ...createCharacter(), level: 70 };
    for (const id of [1, ...arm])
      character = applyCharacterAction(
        character,
        chooseNode('vigor', id, true)
      );
    assert.equal(character.traits.vigor, arm.length + 1);
    for (const id of [...arm].reverse())
      character = applyCharacterAction(
        character,
        chooseNode('vigor', id, false)
      );
    assert.deepEqual(
      traitNodeIds(character.traits, character.traitNodes, 'vigor'),
      [1]
    );
  }
});

void test('Strength, Dexterity, and Intelligence have two lines with no mixed rewards', () => {
  for (const [trait, leftKeys, rightKeys] of [
    ['strength', ['bluntFlat', 'bluntPercent'], ['sharpFlat', 'sharpPercent']],
    ['dexterity', ['arrowFlat', 'arrowPercent', 'accuracyPercent'], ['boltFlat', 'boltPercent', 'accuracyPercent']],
    ['intelligence', ['magicPercent'], ['elementalPercent']],
    ['scorn', ['statusFlat', 'statusDamagePercent'], ['curseFlat', 'curseDamagePercent', 'cursePotencyPercent']],
  ] as const) {
    const arms = traitNodeArms(trait);
    assert.deepEqual(arms.mixed, []);
    for (const [side, keys] of [[arms.left, leftKeys], [arms.right, rightKeys]] as const) {
      let character = { ...createCharacter(), level: 70 };
      for (const id of [1, ...side]) character = applyCharacterAction(character, chooseNode(trait, id, true));
      assert.equal(character.traits[trait], 1 + side.length);
      for (const id of side) {
        const gain = Object.keys(traitNodeGains(trait, id));
        assert.equal(gain.length, 1);
        assert.ok(keys.some(key => key === gain[0]));
      }
    }
  }
});

void test('Endurance separates Guard, Energy and Healing, and all three tips give Starting Energy', () => {
  const { left, right, mixed } = traitNodeArms('endurance');
  for (const [arm, keys] of [[left, ['shieldFlat']], [right, ['retainEnergy', 'maxEnergy', 'cardsPerTurn']], [mixed, ['healingPercent']]] as const) {
    for (const id of arm.slice(0, -1)) {
      const gain = Object.keys(traitNodeGains('endurance', id));
      assert.equal(gain.length, 1);
      assert.ok(keys.some(key => key === gain[0]));
    }
    assert.deepEqual(traitNodeGains('endurance', arm.at(-1)!), { startingEnergy: 1 });
  }
});

void test('refunding then selecting a health node again preserves story and live combat wounds', () => {
  const fresh = createRun('node-wounds');
  const node = Array.from({ length: 64 }, (_, i) => i + 1).find(
    (id) => runReducer(fresh, chooseNode('vigor', id, true)).maxHp > fresh.maxHp
  );
  assert.ok(node);
  const buy = chooseNode('vigor', node, true);
  const start = runReducer(runReducer(fresh, buy), enter);
  assert.ok(start.phase.kind === 'combat');
  const wounded = {
    ...start,
    hp: 3,
    phase: {
      ...start.phase,
      combat: {
        ...start.phase.combat,
        player: { ...start.phase.combat.player, hp: 3 },
      },
    },
  };
  const result = runReducer(
    runReducer(wounded, chooseNode('vigor', node, false)),
    buy
  );
  assert.ok(result.phase.kind === 'combat');
  assert.equal(result.hp, 3);
  assert.equal(result.phase.combat.player.hp, 3);
  assert.equal(result.maxHp, start.maxHp);
});

void test('training retries use current node choices while retaining equipment and the starting deck', () => {
  const initial = equipItem(createCharacter(), 'amulet', 'travelers-amulet');
  const character = applyCharacterAction(
    initial,
    chooseNode('endurance', 1, true)
  );
  const game = createSandboxWith(
    3,
    ['squire'],
    true,
    'all',
    character.traits,
    character.equipment,
    character.traitNodes
  );
  assert.deepEqual(game.player.traitNodes, character.traitNodes);
  const refunded = applyCharacterAction(
    character,
    chooseNode('endurance', 1, false)
  );
  const retry = retryTrainingFight(game, refunded);
  assert.deepEqual(
    combatantBonuses(retry.player),
    characterBonuses(refunded.traits, refunded.equipment, refunded.traitNodes)
  );
  assert.deepEqual(retry.hand, game.hand);
  assert.equal(retry.player.equipment?.amulet, 'travelers-amulet');
});
