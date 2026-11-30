import { traitPointsAvailable, type TraitId } from '../src/shared/game/character.ts';
import { canPlayCard, combatOutcome, playCard, positionForCard, targetsFor } from '../src/shared/game/combat.ts';
import { canMove, move } from '../src/shared/game/movement.ts';
import { createRun, replayRun, runReducer, type PlayCardAction, type RunAction } from '../src/shared/game/run.ts';
import { CONQUEST_VERSION, hasAreaApproaches } from '../src/shared/game/conquestAreas.ts';
import { canChooseRegion } from '../src/shared/game/regionRoutes.ts';
import { getHero, type HeroId } from '../src/shared/game/heroes.ts';
import { getCard, type CardId } from '../src/shared/game/cards.ts';
import { starterDeck, starterNames, type StarterName } from '../src/shared/game/starters.ts';
import { areaVisitCount } from '../src/shared/game/areaMap.ts';
import type { CombatState } from '../src/shared/game/types.ts';
import assert from 'node:assert/strict';
const SUPPORT = new Map<HeroId, boolean>();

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



const args = Object.fromEntries(process.argv.slice(2).map(arg => arg.replace(/^--/, '').split('=')));
const day = args.seed ?? 'story-playtest-a';
const style = starterNames.find(name => name === args.style) ?? 'Archer';
const route = args.route === '1' ? 1 : 0;
const actionLimit = Number(args.limit ?? 20000);
const takeSecret = args.secret !== 'off';
const priorWins = Math.max(0, Math.trunc(Number(args.wins ?? 0)));
const initial = () => createRun(day, undefined, 0, priorWins, [], undefined, 1, undefined, false, CONQUEST_VERSION, 0);
let run = initial();
const log: RunAction[] = [];
const acquired: { card: CardId; source: string; stop: number; rarity: string }[] = [];
const clears: { stop: number; battle: number; site: string; hp: number; level: number; totalWaves: number }[] = [];
const secretSeen = new Set<string>();
const tracks = { Archer: 'dexterity', Warrior: 'strength', Mage: 'intelligence', Hexer: 'scorn' } as const;
const traitOrder: readonly TraitId[] = ['vigor', tracks[style], 'vigor', 'endurance', tracks[style]];
const paths = { Archer: [[2,1],[0,1],[3,0]], Warrior: [[1,1],[0,0],[3,0]], Mage: [[2,0],[0,1],[3,0]], Hexer: [[4,0],[4,1],[3,0]] } as const;
function send(action: RunAction, optional = false) {
  const next = runReducer(run, action);
  if (next === run) {
    if (optional) return false;
    throw Error('Rejected ' + JSON.stringify(action) + ' in ' + run.phase.kind + '/' + run.stop);
  }
  const beforeArea = run.area;
  if (run.phase.kind === 'combat' && (next.phase.kind === 'reward' || next.phase.kind === 'sealing') && beforeArea) {
    clears.push({ stop: run.stop, battle: beforeArea.battle, site: beforeArea.site.name, hp: next.hp,
      level: next.character.level, totalWaves: beforeArea.battles[beforeArea.battle]!.waves.length });
  }
  const added = next.deck.length > run.deck.length ? next.deck.slice(run.deck.length) : [];
  if (action.type !== 'starterDeck') for (const card of added) acquired.push({ card, source: action.type, stop: run.stop, rarity: getCard(card).rarity });
  log.push(action);
  run = next;
  return true;
}

function upgrade() {
  let attempts = traitOrder.length;
  while (traitPointsAvailable(run.character) > 0 && attempts > 0) {
    const spent = Object.values(run.character.traits).reduce((total, x) => total + (x ?? 0), 0);
    const trait = traitOrder[(spent + traitOrder.length - attempts) % traitOrder.length]!;
    if (send({ type: 'allocateTrait', trait }, true)) attempts = traitOrder.length;
    else attempts--;
  }
  for (const [branch, slot] of paths[style]) {
    send({ type: 'buySkill', pick: {branch,tier:0,slot:0} }, true);
    for (let tier = 1; tier <= 4; tier++) {
      for (let i=0;i<5;i++) if (!send({ type: 'buySkill', pick: {branch,tier,slot} }, true)) break;
    }
  }
}

function rewardWeight(id: CardId) {
  const card = getCard(id);
  const type = {Warrior:'melee',Mage:'magic',Hexer:'curse',Archer:'range'}[style];
  const copies = run.deck.filter(x => x === id).length;
  const picked = { common: 0, uncommon: 1, rare: 3, legendary: 5 }[card.rarity] ?? 0;
  return (card.type === type ? 7 : 0) + picked + (card.cost <= 1 ? 3 : 0) - copies * 4 +
    card.effects.reduce((n,e) => n + (e.kind === 'damage' ? Math.min(8,e.amount*e.hits*.65) :
      e.kind === 'heal' ? 7 : e.kind === 'guard' ? 4 : e.kind === 'draw' ? 3 : 1), 0);
}

send({ type: 'starterDeck', name: style, cards: starterDeck(style), favorStarter: true });
let moved = false, stuck = '';
let waveTurns = 0;
for (let i=0;i<actionLimit;i++) {
  const phase = run.phase;
  if (phase.kind === 'conquered' || phase.kind === 'fallen') break;
  if (phase.kind === 'sealing') { send({type:'finishSealing'}); continue; }
  if (phase.kind === 'route') {
    upgrade();
    if (canChooseRegion(run)) { send({ type:'chooseRegion', option:route }); continue; }
    phase.options.filter(o => o.site?.kind === 'secret').forEach(o => secretSeen.add(o.site!.name + (o.site!.secretLocked ? ' [locked]' : ' [unlocked]')));
    const secret = takeSecret ? phase.options.findIndex(o => o.site?.kind === 'secret' && !o.site.secretLocked) : -1;
    const option = secret >= 0 ? secret : phase.options[route]?.site?.kind !== 'secret' && phase.options[route] ? route : 0;
    const site = phase.options[option]?.site;
    send({ type:'chooseStop', option, ...(site && hasAreaApproaches(site) && { approach:route }) });
    waveTurns=0; moved=false; continue;
  }
  if (phase.kind === 'reward') {
    const offers = phase.offers.map((id,oi) => [oi,rewardWeight(id)] as const).sort((a,b) => b[1]-a[1]);
    const best = offers[0];
    send({type:'pickCard',offerIndex:best && best[1] >= (run.deck.length < 18 ? 6 : 12) && run.deck.length < 26 ? best[0] : null});
    continue;
  }
  if (phase.kind === 'greed-bargain') { send({type:'greedChoice',cardIndex:null}); continue; }
  if (phase.kind === 'area-camp') {
    upgrade();
    const area=run.area!;
    const battle=area.battles[area.battle]!;
    let explored=false;
    for(let r=0;r<areaVisitCount(area.site,battle);r++) if (send({type:'areaCamp',choice:'explore',room:r},true)) {
      explored=true; break;
    }
    if(!explored) {send({type:'areaCamp',choice:'continue'}); waveTurns=0; moved=false;}
    continue;
  }
  if (phase.kind !== 'combat') { stuck='Unhandled phase '+phase.kind; break; }
  const combat=phase.combat, area=run.area!;
  if (area.respite) {
    const choice = args.explore === 'on' && combat.player.hp > combat.player.maxHp * .8 ? 'explore' : 'rest';
    send({type:'battleRespite',choice}); continue;
  }
  if (area.wavePending) { send({type:'nextBattleWave'}); waveTurns=0; moved=false; continue; }
  if (waveTurns >= 45) {stuck='45-turn wave limit'; break;}
  const best = bestCard(combat);
  const charge = style === 'Warrior' && combat.heroes.length > 0 && combat.heroes.every(unit => unit.row !== 'front' || !!unit.horizon);
  const retreat = style !== 'Warrior' && combat.heroes.some(unit => unit.row === 'front');
  const step = charge ? 'charge' : 'backStep';
  if (!moved && (charge || retreat) && canMove(combat,step) && (charge || bestCard(move(combat,step)).value > best.value+4)) {
    send({type:'move',move:step}); moved=true; continue;
  }
  if (best.action) {send(best.action);continue;}
  send({type:'endTurn'});
  waveTurns++;
  moved=false;
}
const replayed = replayRun(day,log,undefined,0,priorWins,[],undefined,1,undefined,false,CONQUEST_VERSION,0);
assert.deepEqual(replayed,run,'reducer actions replay to the same state');
const standing = run.phase.kind === 'combat' ? run.phase.combat : run.phase.kind === 'fallen' ? run.phase.battlefield?.combat : undefined;
console.log(JSON.stringify({seed:day,style,route,takeSecret,priorWins,phase:run.phase.kind,stop:run.stop,
  site:run.area?.site.name,wave:run.area?.wave, level:run.character.level, hp:standing?.player.hp ?? run.hp,
  maxHp:run.maxHp, turnsInFinalWave:waveTurns, stood:standing?.heroes.map(h => [h.heroId,h.hp,h.maxHp]),
  stuck, wavesCleared:run.stats.wavesCleared, regionsConquered:run.stats.regionsConquered,
  totalActions:log.length, clears, acquired, secretSeen:[...secretSeen], replayEqual:true }));
