/** Balance probe for actual V4 route battles. No artificial damage or stat changes mid-battle. */
import { characterBonuses, createCharacter } from '../src/shared/game/character.ts';
import { canPlayCard, combatOutcome, playCard, positionForCard, targetsFor } from '../src/shared/game/combat.ts';
import { canMove, move } from '../src/shared/game/movement.ts';
import { beginAreaBattle, createRun, runReducer, type PlayCardAction, type RunAction } from '../src/shared/game/run.ts';
import { ARCHANGEL_BOSSES, GRANDANGEL_BOSSES, buildAreaBattles, conquestStops } from '../src/shared/game/conquestAreas.ts';
import { regionBalanceOf } from '../src/shared/game/regionBalance.ts';
import { COST_CURVE_CONFIG } from '../src/shared/balance/costCurveConfig.ts';
import { unitPower } from '../src/shared/balance/unitPower.ts';
import { getHero, REGIONAL_UNIT_IDS, type HeroId } from '../src/shared/game/heroes.ts';
import { getCard, type CardId } from '../src/shared/game/cards.ts';
import { STOPS_PER_REGION } from '../src/shared/game/rules.ts';
import { buySkill, skillCap } from '../src/shared/game/skills.ts';
import { starterDeck, type StarterName } from '../src/shared/game/starters.ts';
import type { CombatState } from '../src/shared/game/types.ts';

const STYLES = ['Archer', 'Warrior', 'Mage', 'Hexer'] as const;
const bonusCards: Record<StarterName, CardId[]> = {
  Archer: ['barbedVolley','steadyAim','spiteBolt','blackArrow','wildVolley','venomDart','deadeye'],
  Warrior: ['flurry','twinDaggers','quickJab','bulkSmash','battleFury','drain','stormOfBlades','impale'],
  Mage: ['wardingBolt','shadowBarrage','forkedBolt','darkSurge','mend','siphonBolt'],
  Hexer: ['whisperHex','mourningCurse','reap','sapStrength','sneer','plague','forcePull','scramble'],
};
const paths: Record<StarterName, [number, number][]> = {
  Archer: [[2,1],[0,1],[3,0]], Warrior: [[1,1],[0,0],[3,0]],
  Mage: [[2,0],[0,1],[3,0]], Hexer: [[4,0],[4,1],[3,0]],
};
const getArg = (name: string, fallback: number) => Number(process.argv.find(x => x.startsWith('--' + name + '='))?.split('=')[1] ?? fallback);
const seeds = Math.min(40, Math.max(1, getArg('fights', 2)));
const offset = getArg('seed-offset', 0);
const mightOverride = getArg('boss-might', 0);
const regionOption = getArg('region', 0);
const raw = process.argv.includes('--json');
const isolate = process.argv.includes('--waves') || process.argv.includes('--boss-wave');
const bossOnly = process.argv.includes('--boss-wave');
const noSkills = process.argv.includes('--no-skills');
const selectedStyles = process.argv.find(x => x.startsWith('--style='))?.split('=')[1]?.split(',');
const selectedFinish = process.argv.find(x => x.startsWith('--finish='))?.split('=')[1]?.split(',');
const SUPPORT = new Map<HeroId, boolean>();
const REGION_NAMES = ['Gilded Lowlands', 'Glacier March', 'Veiled Wilds', 'Threefold Reach', 'Dominion Escarpment',
  'Astral Highlands', 'Dawnfire Basin', 'Twin Eclipse Range', 'World Summit'];
const PLAN_MIGHT = [1.85, 3.1, 3.8, 3.75, 6.2, 7.5, 2.65, 1.95, 1.3];
const PLAN_BADGES = [698, 2479, 3523, 5906, 10417, 14625, 12584, 13643, 13961];
if (process.argv.includes('--power')) {
  [...GRANDANGEL_BOSSES, ...ARCHANGEL_BOSSES].forEach((id, region) => {
    if (regionOption && region + 1 !== regionOption) return;
    const { challenge, scale, bossMight } = regionBalanceOf(region);
    const estimate = Math.round(unitPower(COST_CURVE_CONFIG, id).power * bossMight ** 2);
    console.log([region + 1, REGION_NAMES[region], id, 'L' + challenge, 'mob scale ' + scale,
      'boss might ' + bossMight, 'estimated boss power ' + estimate, 'original estimate ' + PLAN_BADGES[region]].join(' | '));
  });
  process.exit(0);
}
function score(before: CombatState, after: CombatState) {
  if (combatOutcome(after) === 'lost') return -1e7;
  if (combatOutcome(after) === 'won') return 1e7;
  let dealt = 0;
  for (const foe of before.heroes) {
    if (!SUPPORT.has(foe.heroId)) SUPPORT.set(foe.heroId, getHero(foe.heroId).moves.some(x => x.effects.some(e => e.kind === 'heal')));
    const next = after.heroes.find(x => x.uid === foe.uid);
    if (!next) { dealt += 35 + foe.hp * (SUPPORT.get(foe.heroId) ? 1.45 : 1); continue; }
    // A phase transition restores HP but is progress, not healing the opponent.
    if (next.phase === 2 && foe.phase !== 2) { dealt += foe.hp + 85; continue; }
    dealt += (foe.hp - next.hp) * (SUPPORT.get(foe.heroId) ? 1.45 : 1) + (foe.guard - next.guard) * .48;
    dealt += (next.statuses.hex - foe.statuses.hex) * 1.15 + (next.statuses.burn - foe.statuses.burn) * .66 +
      (next.statuses.bleed - foe.statuses.bleed) * .29 + (next.statuses.poison - foe.statuses.poison) * .65 +
      (next.statuses.shock - foe.statuses.shock) * .6 + (foe.statuses.protection - next.statuses.protection) * 9 +
      ((foe.taxiarch?.rings ?? 0) - (next.taxiarch?.rings ?? 0)) * 65 +
      (next.statuses.weaken - foe.statuses.weaken) * 7 + (next.statuses.enfeeble - foe.statuses.enfeeble) * 7 +
      (Math.min(16, next.disruptedOutput ?? 0) - Math.min(16, foe.disruptedOutput ?? 0)) * .48;
  }
  const guardGain = Math.min(42, after.player.guard) - Math.min(42, before.player.guard);
  return dealt + guardGain * (before.player.hp < before.player.maxHp / 2 ? .95 : .57) +
    (after.player.hp - before.player.hp) * 1.6 + (after.player.statuses.protection - before.player.statuses.protection) * 10 +
    (after.energy - before.energy) * 2 + (after.hand.length - before.hand.length) * .9 +
    (after.player.statuses.cloak - before.player.statuses.cloak) * 9;
}
function bestCard(state: CombatState) {
  let action: PlayCardAction | undefined;
  let value = 0;
  for (let handIndex = 0; handIndex < state.hand.length; handIndex++) {
    if (!canPlayCard(state, handIndex)) continue;
    const id = state.hand[handIndex]!;
    const choices = targetsFor(positionForCard(state, id, handIndex), id);
    for (const target of choices.length ? choices : [{ uid: 0 }]) {
      const targetUid = target.uid;
      const targetUids = getCard(id).targets > 1 ? Array(getCard(id).targets).fill(targetUid) as number[] : undefined;
      const next = playCard(state, handIndex, targetUid, targetUids);
      if (next === state) continue;
      const v = score(state, next);
      if (v > value) {
        action = { type: 'playCard', handIndex, targetUid, ...(targetUids && { targetUids }) };
        value = v;
      }
    }
  }
  return { action, value };
}

const cache = new Map<string, ReturnType<typeof buildProfile>>();
function buildProfile(style: StarterName, level: number, region: number) {
  const attackTrait = { Archer: 'dexterity', Warrior: 'strength', Mage: 'intelligence', Hexer: 'scorn' }[style];
  const points = level * 2;
  const vigor = Math.min(64, Math.floor(points * .45));
  const attack = Math.min(64, Math.floor(points * .37));
  const traits = { vigor, [attackTrait]: attack, endurance: Math.min(64, points - vigor - attack) };
  const equipment = { ...createCharacter().equipment, amulet: level >= 25 ? 'travelers-amulet' : null };
  const character = { ...createCharacter(), level, traits, equipment };
  const picks = [...paths[style], [0, 1] as [number, number], [3, 1] as [number, number]].flatMap(([branch, slot]) => [
    { branch, tier: 0, slot: 0 },
    ...[1, 2, 3].flatMap(tier => Array.from({ length: skillCap(tier) }, () => ({ branch, tier, slot }))),
  ]);
  const leveled = noSkills ? character : picks.reduce(buySkill, character);
  const starters = starterDeck(style);
  const promoted = region >= 1 ? bonusCards[style].slice(0, Math.min(8, region + 2)) : [];
  const cross: CardId[] = region <= 0 ? [] : ['bulwark', 'healingPotion',
    ...(region >= 2 ? ['purge' as const, 'dispel' as const] : []),
    ...(region >= 4 ? ['skyAnchor' as const, 'siegeHook' as const] : [])];
  const regional: CardId[] = style === 'Warrior' && region >= 2 ? ['wardbreaker']
    : style === 'Mage' && region >= 1 ? ['starLance'] : style === 'Hexer' && region >= 1 ? ['witherTheRoots'] : [];
  const deck = [...starters.slice(0, Math.max(Math.min(starters.length, 5), starters.length - promoted.length)), ...promoted, ...cross, ...regional];
  if (style === 'Warrior' && region >= 6) deck.push('sunderingBlow');
  if (style === 'Mage' && region >= 6) deck.push('crownOfCinders');
  if (region >= 3) deck.push('fortressOfSpite');
  return { character: leveled, deck, hp: characterBonuses(traits, equipment).maxHp };
}
type Outcome = { area: string; route: number; stop: number; kind: string; name: string; outcome: string; cleared: number; total: number; units: HeroId[]; standing: string[]; turns: number; hp: number };
function playArea(region: number, style: StarterName, day: string, stop: number, route: 0 | 1, option: number, battle: number, wave?: number): Outcome {
  const location = conquestStops(day, stop, route, 4, true)[option]!;
  const site = location.site!;
  const plans = buildAreaBattles(site, day, stop, option, 4);
  const planned = plans[battle]!;
  const testMight = process.argv.includes('--brief') ? PLAN_MIGHT[region]! : mightOverride;
  const plan = testMight > 0 && planned.finish === 'region-boss'
    ? { ...planned, waves: planned.waves.map((item, index) => index === planned.waves.length - 1 ? { ...item, might: testMight } : item) }
    : planned;
  const battles = wave === undefined ? plans.map((item, index) => index === battle ? plan : item) : [{ ...plan, waves: [plan.waves[wave]!] }];
  const position = (stop - 1) % STOPS_PER_REGION / (STOPS_PER_REGION - 1);
  const curve = regionBalanceOf(region);
  const level = region === 0 ? Math.round(1 + position * (curve.challenge - 1))
    : Math.round(curve.arrival + position * (curve.challenge - curve.arrival));
  const key = [style, level, region].join('/');
  let profile = cache.get(key);
  if (!profile) { profile = buildProfile(style, level, region); cache.set(key, profile); }
  const { hp, character, deck } = profile;
  const initial = { ...createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, 4), stop, character,
    maxHp: hp, hp, deck, rewardStarter: style };
  let run = beginAreaBattle(initial, { site, stop: { ...location, optionIndex: option }, battles, wave: 0,
    battle: wave === undefined ? battle : 0 });
  const total = wave === undefined ? plan.waves.length : 1;
  let last = battles[run.area!.battle]!.waves[0]!;
  let turns = 0;
  let waveBegan = 0;
  let battleWave = 0;
  let moved = false;
  for (let actions = 0; run.phase.kind === 'combat' && actions < total * 250 && turns - waveBegan < 36; actions++) {
    const combat = run.phase.combat;
    const area = run.area!;
    let input: RunAction;
    if (area.respite) input = { type: 'battleRespite', choice: 'rest' };
    else if (area.wavePending) input = { type: 'nextBattleWave' };
    else {
      last = battles[area.battle]!.waves[area.wave]!;
      const best = bestCard(combat);
      const charge = style === 'Warrior' && combat.heroes.length > 0 &&
        combat.heroes.every(unit => unit.row !== 'front' || !!unit.horizon);
      const step = charge ? 'charge' : 'backStep';
      const retreat = style !== 'Warrior' && combat.heroes.some(unit => unit.row === 'front');
      const stepChoice = !moved && (charge || retreat) && canMove(combat, step);
      const stepScore = stepChoice ? bestCard(move(combat, step)).value : 0;
      if (stepChoice && (charge || stepScore > best.value + 4)) {
        input = { type: 'move', move: step };
        moved = true;
      } else {
        input = best.action ?? { type: 'endTurn' };
        if (input.type === 'endTurn') { moved = false; turns++; }
      }
    }
    const prev = run;
    run = runReducer(run, input);
    if (prev === run) throw Error('No-op ' + input.type + ' at ' + site.name);
    if (run.area && run.area.wave > battleWave) {
      battleWave = run.area.wave;
      waveBegan = turns;
      moved = false;
    }
  }
  const won = ['reward', 'sealing', 'conquered'].includes(run.phase.kind);
  const ended = run.phase.kind === 'combat' ? run.phase.combat : run.phase.kind === 'fallen' ? run.phase.battlefield?.combat : undefined;
  return { area: site.name, route, stop, kind: plan.finish, name: last.name, outcome: won ? 'won' : run.phase.kind === 'fallen' ? 'lost' : 'stalled',
    cleared: won ? total : battleWave, total, units: [...last.heroIds], standing: ended?.heroes.map(x => x.heroId + ':' + x.hp + '/' + x.maxHp) ?? [], turns,
    hp: won ? run.hp / hp : 0 };
}

for (const region of regionOption ? [regionOption - 1] : Array.from({ length: 9 }, (_, i) => i)) {
  const sampled = new Set<HeroId>();
  for (const style of STYLES.filter(x => !selectedStyles || selectedStyles.includes(x))) {
    const outcomes: Outcome[] = [];
    for (let i = 0; i < seeds; i++) {
      const day = 'balance-' + (i + offset);
      for (const route of [0,1] as const) for (let j = 0; j < STOPS_PER_REGION; j++) {
        const stop = region * STOPS_PER_REGION + 1 + j;
        const options = conquestStops(day, stop, route, 4, true);
        for (const [option, location] of options.entries()) {
          if (!location.site || location.site.secretLocked || (location.site.kind === 'secret' && route === 1)) continue;
          for (const [battle, plan] of buildAreaBattles(location.site, day, stop, option, 4).entries()) {
            if (selectedFinish && !selectedFinish.includes(plan.finish)) continue;
            if (isolate) {
              for (const [wave, lineup] of plan.waves.entries()) {
                if (bossOnly && wave !== plan.waves.length - 1) continue;
                lineup.heroIds.forEach(id => sampled.add(id));
                outcomes.push(playArea(region, style, day, stop, route, option, battle, wave));
              }
            } else {
              plan.waves.flatMap(x => x.heroIds).forEach(id => sampled.add(id));
              outcomes.push(playArea(region, style, day, stop, route, option, battle));
            }
          }
        }
      }
    }
    for (const kind of new Set(outcomes.map(x => x.kind))) {
      const rows = outcomes.filter(x => x.kind === kind);
      const wins = rows.filter(x => x.outcome === 'won');
      const lost = rows.filter(x => x.outcome === 'lost');
      const clear = Math.round(100 * rows.reduce((sum, x) => sum + x.cleared / x.total, 0) / rows.length);
      console.log(raw ? JSON.stringify({ region: region + 1, style, kind, outcomes: rows })
        : [region + 1, style, kind, wins.length + '/' + rows.length + ' wins', lost.length + ' losses',
          (rows.length - wins.length - lost.length) + ' stalls', clear + '% waves cleared'].join(' '));
    }
  }
  const missing = [...new Set(Object.values(REGIONAL_UNIT_IDS[region] ?? {}).flat() as HeroId[])].filter(id => !sampled.has(id));
  console.log(raw ? JSON.stringify({ region: region + 1, sampled: [...sampled], missing })
    : ['Region', region + 1, '|', sampled.size, 'units sampled; missing:', missing.join(', ') || 'none'].join(' '));
}
