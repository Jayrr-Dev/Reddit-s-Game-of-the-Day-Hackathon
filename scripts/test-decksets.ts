/** Paired late-game boss encounters. This pilot uses visible forecasts/intent, not future RNG. */
import { readFileSync } from 'node:fs';
import { rowDepth } from '../src/shared/game/battlefield.ts';
import {
  getCard,
  isCardId,
  isCardInPlay,
  type CardId,
} from '../src/shared/game/cards.ts';
import {
  characterBonuses,
  createCharacter,
} from '../src/shared/game/character.ts';
import {
  aimCritChance,
  aimHitChance,
  canPlayCard,
  handCardCost,
  positionForCard,
  potentialEnemyHpLoss,
  targetsFor,
  targetDamageFactor,
} from '../src/shared/game/combat.ts';
import {
  afflictionAmount,
  attackDamage,
} from '../src/shared/game/combatant.ts';
import { decksetBattleDeck } from '../src/shared/game/sandboxDecks.ts';
import { taxiarchMagicFactor } from '../src/shared/game/mikhaelCampaign.ts';
import {
  ARCHANGEL_BOSSES,
  buildAreaBattles,
  conquestStops,
} from '../src/shared/game/conquestAreas.ts';
import {
  cardNeedsTarget,
  describeHeroIntent,
} from '../src/shared/game/describe.ts';
import { imbueSlotsFor } from '../src/shared/game/imbue.ts';
import { canMove, move } from '../src/shared/game/movement.ts';
import { regionBalanceOf } from '../src/shared/game/regionBalance.ts';
import { STOPS_PER_REGION } from '../src/shared/game/rules.ts';
import {
  beginAreaBattle,
  createRun,
  runReducer,
  type PlayCardAction,
  type RunAction,
} from '../src/shared/game/run.ts';
import {
  isCustomDeckList,
  sandboxDeckCards,
  type SandboxDeckId,
} from '../src/shared/game/sandboxDecks.ts';
import { buySkill, skillCap } from '../src/shared/game/skills.ts';
import type {
  CardDef,
  CombatState,
  HeroUnit,
} from '../src/shared/game/types.ts';

const THEMES = [
  'archerSet',
  'rangerSet',
  'meleeSet',
  'bluntSet',
  'rogueSet',
  'assassinSet',
  'magicSet',
  'cursedSet',
  'guardSet',
  'movementSet',
  'imbueSet',
  'otherSet',
  'fireSet',
  'frostSet',
  'lightningSet',
  'healingSet',
] as const;
type Theme = (typeof THEMES)[number];
type Focus = 'strength' | 'dexterity' | 'intelligence' | 'scorn';
const FOCUS: Record<Theme, Focus> = {
  archerSet: 'dexterity',
  rangerSet: 'dexterity',
  meleeSet: 'strength',
  bluntSet: 'strength',
  rogueSet: 'scorn',
  assassinSet: 'scorn',
  magicSet: 'intelligence',
  cursedSet: 'scorn',
  guardSet: 'strength',
  movementSet: 'strength',
  imbueSet: 'dexterity',
  otherSet: 'strength',
  fireSet: 'scorn',
  frostSet: 'intelligence',
  lightningSet: 'scorn',
  healingSet: 'intelligence',
};
const PATHS: Record<Focus, readonly [number, number][]> = {
  strength: [
    [1, 1],
    [0, 0],
    [3, 0],
    [0, 1],
    [3, 1],
  ],
  dexterity: [
    [2, 1],
    [0, 1],
    [3, 0],
    [3, 1],
  ],
  intelligence: [
    [2, 0],
    [0, 1],
    [3, 0],
    [3, 1],
  ],
  scorn: [
    [4, 0],
    [4, 1],
    [3, 0],
    [0, 1],
    [3, 1],
  ],
};
const option = (name: string) =>
  process.argv
    .find((a) => a.startsWith('--' + name + '='))
    ?.split('=')
    .slice(1)
    .join('=');
const pairedSeeds = Math.max(1, Math.min(64, Number(option('seeds') ?? 6)));
const seedOffset = Number(option('seed-offset') ?? 0);
const maxTurns = Math.max(5, Math.min(100, Number(option('max-turns') ?? 45)));
const recipeFile = option('recipes');
const fileDecks: Partial<Record<Theme, unknown>> = recipeFile
  ? JSON.parse(readFileSync(recipeFile, 'utf8'))
  : {};
const catalogFile = option('catalog');
const catalogs: Partial<Record<Theme, CardId[]>> = catalogFile
  ? JSON.parse(readFileSync(catalogFile, 'utf8'))
  : {};
const themes = THEMES.filter(
  (theme) => !option('set') || option('set')!.split(',').includes(theme)
);
const bosses = ARCHANGEL_BOSSES.map((id, i) => ({ id, region: i + 6 })).filter(
  (b) =>
    !option('boss') ||
    option('boss')!
      .split(',')
      .some((x) => b.id.toLowerCase().endsWith(x.toLowerCase()))
);
if (
  !themes.length ||
  !bosses.length ||
  !Number.isInteger(pairedSeeds) ||
  !Number.isInteger(seedOffset) ||
  !Number.isInteger(maxTurns)
) {
  throw Error(
    'Expected known --set and/or --boss filters and integer --seeds, --seed-offset and --max-turns.'
  );
}

function buildProfile(theme: Theme, focus: Focus, level: number) {
  const vigor = Math.min(64, Math.floor(level * 2 * 0.45));
  const attack = Math.min(64, Math.floor(level * 2 * 0.37));
  const remaining = level * 2 - vigor - attack;
  const secondary =
    theme === 'fireSet' || theme === 'lightningSet' || theme === 'cursedSet'
      ? 'intelligence'
      : theme === 'frostSet'
        ? 'scorn'
        : undefined;
  const extra = secondary ? Math.min(24, Math.floor(remaining * 0.43)) : 0;
  const traits = {
    ...createCharacter().traits,
    vigor,
    [focus]: attack,
    ...(secondary && { [secondary]: extra }),
    endurance: Math.min(64, remaining - extra),
  };
  const equipment = {
    ...createCharacter().equipment,
    amulet: 'travelers-amulet' as const,
  };
  const base = { ...createCharacter(), level, traits, equipment };
  const picks = PATHS[focus].flatMap(([branch, slot]) => [
    { branch, tier: 0, slot: 0 },
    ...[1, 2, 3].flatMap((tier) =>
      Array.from({ length: skillCap(tier) }, () => ({ branch, tier, slot }))
    ),
  ]);
  const character = picks.reduce(buySkill, base);
  const hp = characterBonuses(
    character.traits,
    character.equipment,
    character.traitNodes
  ).maxHp;
  return { character, hp };
}

type Counters = {
  starDeflects: number;
  ringCracks: number;
  phase2: number;
  protectedTurns: number;
  blockedMeleeTurns: number;
};
type FightResult = {
  seed: number;
  status: 'victory' | 'death' | 'stall';
  boss: string;
  might: number;
  level: number;
  turns: number;
  hp: number;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
  counters: Counters;
};

function handScore(
  c: CombatState,
  card: CardDef,
  index: number,
  unit: HeroUnit | undefined,
  threat: number
) {
  const player = c.player;
  const price = handCardCost(c, index);
  const missing = player.maxHp - player.hp;
  const imminent = threat > 0;
  const status = unit?.statuses;
  const wings =
    !!unit?.taxiarch?.wings &&
    unit?.taxiarch?.evadedTurn !== c.turn &&
    !status?.pin;
  const halo = (unit?.taxiarch?.rings ?? 0) > 0;
  const chance = unit && !wings ? aimHitChance(c, index, unit) : 1;
  const crit = unit && !wings ? aimCritChance(c, index, unit) : 0;
  const rangeFactor = unit
    ? targetDamageFactor(unit, card, player.skillPicks)
    : 1;
  const threatWeight = threat >= player.hp ? 2.45 : imminent ? 1.2 : 0.3;
  if (unit?.taxiarchStar && card.type === 'range') return 140 - price * 4;
  let worth = 0;
  for (const e of card.effects) {
    switch (e.kind) {
      case 'damage': {
        const perHit =
          attackDamage(
            e.amount,
            player,
            card.type,
            card.keywords.includes('rampage'),
            e.hits,
            card.edge
          ) * rangeFactor;
        const hit = perHit * (unit ? taxiarchMagicFactor(unit, card.type) : 1);
        const ring =
          halo &&
          !wings &&
          ((card.type === 'magic' && perHit >= 60) ||
            ((card.type === 'range' || card.type === 'melee') && perHit >= 30));
        if (wings) {
          worth += Math.max(0, 8 - price * 2);
          break;
        }
        const damage = hit * e.hits * chance * (1 + crit);
        const finish = unit && damage >= unit.hp + unit.guard;
        worth +=
          damage *
            (status?.protection ? 0.49 : 1) *
            (e.target === 'all'
              ? Math.max(1, c.heroes.length * 0.58)
              : card.targets) +
          (finish ? 45 : 0) +
          (ring ? 52 : 0);
        break;
      }
      case 'guard':
        worth += e.amount * threatWeight;
        break;
      case 'heal':
        worth += Math.min(missing, e.amount) * 1.55;
        break;
      case 'protect':
        worth += threatWeight * (player.statuses.protection ? 18 : 26);
        break;
      case 'armor':
        worth += e.amount * (imminent ? 6 : 2);
        break;
      case 'brace':
        worth += player.guard > 8 ? e.amount * 7 : 0;
        break;
      case 'wrath':
        worth += e.amount * 12;
        break;
      case 'cloak':
        worth += imminent ? 35 : 7;
        break;
      case 'draw':
        worth += e.amount * (c.hand.length <= 4 ? 10 : 6);
        break;
      case 'energy':
        worth += e.amount * 10;
        break;
      case 'buff':
        worth +=
          e.amount *
          (e.buff === 'might' || e.buff === 'surge' || e.buff === 'sharpshooter'
            ? 11
            : 6);
        break;
      case 'burn':
        worth +=
          afflictionAmount(e.amount, player, 'burn', unit) * 2.6 * chance;
        break;
      case 'bleed':
        worth +=
          afflictionAmount(e.amount, player, 'bleed', unit) * 1.8 * chance;
        break;
      case 'poison':
        worth +=
          afflictionAmount(e.amount, player, 'poison', unit) * 1.8 * chance;
        break;
      case 'frost':
        worth +=
          afflictionAmount(e.amount, player, 'frost', unit) * 2.4 * chance;
        break;
      case 'shock':
        worth +=
          afflictionAmount(e.amount, player, 'shock', unit) * 2.8 * chance;
        break;
      case 'hex':
        worth += halo
          ? 0
          : afflictionAmount(e.amount, player, 'hex', unit) * 2.4 +
            (status?.hex ?? 0) * 1.15;
        break;
      case 'reap':
        worth += (status?.hex ?? 0) * e.multiplier * 1.2;
        break;
      case 'pin':
        worth += wings
          ? 42
          : unit && unit.taxiarch?.landingCol !== undefined
            ? 0
            : 6 * e.amount;
        break;
      case 'amplify':
        worth += (status?.shock ?? 0) * (e.factor - 1) * 2.6;
        break;
      case 'weaken':
      case 'enfeeble':
        worth += imminent ? 24 : 9;
        break;
      case 'disrupt':
        worth += (status?.hex ?? 0) + e.amount * (imminent ? 2.3 : 1);
        break;
      case 'dispel':
        worth +=
          (status?.protection ?? 0) * 12 +
          ((status?.armor ?? 0) + (status?.aloft ?? 0)) * 4;
        break;
      case 'cleanse':
        worth +=
          (player.statuses.burn +
            player.statuses.hex +
            player.statuses.frost +
            player.statuses.shock +
            player.statuses.poison) *
          2.2;
        break;
      case 'pull':
      case 'push': {
        const landing = unit?.taxiarch?.landingCol;
        const rubble = unit?.taxiarch?.rubbleCol;
        if (landing !== undefined && rubble !== undefined && landing !== rubble)
          worth += 42;
        else if (landing !== undefined && landing === rubble) worth -= 45;
        else if (
          e.kind === 'pull' &&
          unit &&
          rowDepth(unit.row) > 0 &&
          c.hand.some((id) => getCard(id).type === 'melee')
        )
          worth += 12;
        else if (
          e.kind === 'push' &&
          unit?.row === 'front' &&
          imminent &&
          c.hand.every((id) => getCard(id).type !== 'melee')
        )
          worth += 9;
        worth += status?.hex ?? 0;
        break;
      }
      case 'displacement':
        worth += (status?.hex ?? 0) + 5;
        break;
      case 'imbue':
        worth += 15;
        break;
      case 'charge':
      case 'momentum':
        worth += c.hand.some((id) => getCard(id).type === 'melee') ? 12 : 3;
        break;
      case 'backStep':
      case 'move':
      case 'rush':
        worth += 3;
        break;
      default:
        break;
    }
  }
  return worth - price * 4;
}

function choose(c: CombatState, threat: number, avoid: ReadonlySet<string>) {
  let best: PlayCardAction | undefined;
  let score = 0;
  for (let handIndex = 0; handIndex < c.hand.length; handIndex++) {
    if (!canPlayCard(c, handIndex)) continue;
    const id = c.hand[handIndex]!;
    const card = getCard(id);
    const options = targetsFor(positionForCard(c, id, handIndex), id);
    if (cardNeedsTarget(id) && options.length === 0) continue;
    const slots = card.type === 'imbue' ? imbueSlotsFor(c, handIndex) : [];
    if (card.type === 'imbue' && !slots.length) continue;
    const imbueIndex = slots
      .slice()
      .sort(
        (a, b) =>
          getCard(c.hand[b]!).effects.filter((e) => e.kind === 'damage')
            .length -
          getCard(c.hand[a]!).effects.filter((e) => e.kind === 'damage').length
      )[0];
    for (const unit of options.length ? options : [undefined]) {
      const targetUid = unit?.uid ?? 0;
      const action: PlayCardAction = {
        type: 'playCard',
        handIndex,
        targetUid,
        ...(card.targets > 1 && {
          targetUids: Array.from({ length: card.targets }, () => targetUid),
        }),
        ...(imbueIndex !== undefined && { imbueIndex }),
      };
      if (avoid.has(JSON.stringify(action))) continue;
      const value = handScore(c, card, handIndex, unit, threat);
      if (value > score) {
        best = action;
        score = value;
      }
    }
  }
  return { best, score };
}

function fight(
  region: number,
  theme: Theme,
  focus: Focus,
  deck: CardId[],
  seed: number
): FightResult {
  const day = 'paired-deckset-' + seed;
  const stop = region * STOPS_PER_REGION + STOPS_PER_REGION;
  const options = conquestStops(day, stop, 0, 4, true);
  const location = options.find(
    (item) => item.site && item.site.kind === 'capital'
  );
  if (!location?.site) throw Error('No capital route at region ' + region);
  const site = location.site;
  const optionIndex = options.indexOf(location);
  const plan = buildAreaBattles(site, day, stop, optionIndex, 4).find(
    (x) => x.finish === 'region-boss'
  );
  if (!plan?.waves.length) throw Error('No boss wave at ' + site.name);
  const wave = plan.waves.at(-1)!;
  const boss = ARCHANGEL_BOSSES[region - 6]!;
  if (!wave.heroIds.includes(boss))
    throw Error('Wrong boss wave in ' + site.name);
  const level = regionBalanceOf(region).challenge;
  const { character, hp } = buildProfile(theme, focus, level);
  const initial = {
    ...createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, 4),
    stop,
    character,
    maxHp: hp,
    hp,
    deck: [...deck],
  };
  let run = beginAreaBattle(initial, {
    site,
    stop: { ...location, optionIndex },
    battles: [{ ...plan, waves: [wave] }],
    wave: 0,
    battle: 0,
  });
  const counters: Counters = {
    starDeflects: 0,
    ringCracks: 0,
    phase2: 0,
    protectedTurns: 0,
    blockedMeleeTurns: 0,
  };
  let turns = 0,
    moving = 0;
  let bossHp = 0,
    bossMaxHp = 0,
    bossPhase: 1 | 2 = 1;
  const rejected = new Set<string>();
  const forecastCache = new WeakMap<CombatState, number>();
  const threatOf = (c: CombatState) => {
    const cache = forecastCache.get(c);
    if (cache !== undefined) return cache;
    const forecast = potentialEnemyHpLoss(c);
    forecastCache.set(c, forecast);
    return forecast;
  };
  for (
    let i = 0;
    run.phase.kind === 'combat' && turns < maxTurns && i < maxTurns * 35;
    i++
  ) {
    const c = run.phase.combat;
    const unit = c.heroes.find((x) => x.heroId === boss);
    if (unit) {
      bossHp = unit.hp;
      bossMaxHp = unit.maxHp;
      bossPhase = unit.phase === 2 ? 2 : 1;
    }
    const threat = threatOf(c);
    const best = choose(c, threat, rejected);
    let action: RunAction = best.best ?? { type: 'endTurn' };
    if (run.area?.wavePending) action = { type: 'nextBattleWave' };
    else if (moving < 2 && !rejected.has('move')) {
      const movement = focus === 'strength' ? 'charge' : 'backStep';
      const hasTelegraph = c.heroes.some((u) =>
        describeHeroIntent(u, c.heroes).intents.some(
          (k) => k.kind === 'attack' || k.kind === 'magic' || k.kind === 'range'
        )
      );
      const underLanding = unit?.taxiarch?.landingCol !== undefined;
      const step = underLanding && threat > 0 ? 'backStep' : movement;
      if (canMove(c, step)) {
        const shifted = move(c, step);
        const shiftedThreat =
          hasTelegraph || underLanding ? threatOf(shifted) : threat;
        const better = choose(shifted, shiftedThreat, new Set());
        if (
          threat - shiftedThreat > Math.max(16, best.score * 0.95) ||
          better.score > best.score + 8
        )
          action = { type: 'move', move: step };
      }
    }
    const next = runReducer(run, action);
    if (next === run) {
      if (action.type === 'move') rejected.add('move');
      else if (action.type === 'playCard') rejected.add(JSON.stringify(action));
      else
        throw Error(
          'Reducer refused ' +
            action.type +
            ' at ' +
            site.name +
            ' seed ' +
            seed
        );
      continue;
    }
    if (action.type === 'endTurn') {
      turns++;
      moving = 0;
      if (unit?.statuses.protection) counters.protectedTurns++;
      if (
        unit &&
        rowDepth(unit.row) > 0 &&
        c.hand.some((id) => getCard(id).type === 'melee')
      )
        counters.blockedMeleeTurns++;
    } else if (action.type === 'move') moving++;
    if (next.phase.kind === 'combat') {
      const after = next.phase.combat.heroes.find((x) => x.heroId === boss);
      if (after?.phase === 2 && unit?.phase !== 2) counters.phase2++;
      if (after?.taxiarch && unit?.taxiarch)
        counters.ringCracks += Math.max(
          0,
          unit.taxiarch.rings - after.taxiarch.rings
        );
      if (
        action.type === 'playCard' &&
        c.heroes.find((x) => x.uid === action.targetUid)?.taxiarchStar &&
        !next.phase.combat.heroes.some((x) => x.uid === action.targetUid)
      )
        counters.starDeflects++;
    }
    rejected.clear();
    run = next;
  }
  const status =
    run.phase.kind === 'fallen'
      ? 'death'
      : run.phase.kind === 'combat'
        ? 'stall'
        : ['reward', 'sealing', 'conquered', 'area-camp'].includes(
              run.phase.kind
            )
          ? 'victory'
          : undefined;
  if (!status) throw Error('Unexpected final phase ' + run.phase.kind);
  return {
    seed,
    status,
    boss,
    might: wave.might ?? 1,
    level,
    turns,
    hp: run.hp,
    bossHp: status === 'victory' ? 0 : bossHp,
    bossMaxHp,
    bossPhase,
    counters,
  };
}

function tally(rows: FightResult[]) {
  const result = { victory: 0, death: 0, stall: 0 };
  for (const row of rows) result[row.status]++;
  return result;
}
for (const theme of themes) {
  const value = recipeFile ? fileDecks[theme] : decksetBattleDeck(theme);
  const recipe =
    Array.isArray(value) && value.every(isCardId)
      ? (value as CardId[])
      : undefined;
  if (
    value !== undefined &&
    (!recipe ||
      !isCustomDeckList(recipe) ||
      !recipe.every(isCardInPlay) ||
      (recipeFile ? recipe.length !== 20 || recipe.filter(id => getCard(id).rarity === 'legendary').length !== 3
        : new Set(recipe).size !== recipe.length))
  )
    throw Error(
      (recipeFile ? 'Expected a legal 20-card recipe with three Legendary cards for '
        : 'Expected one copy per owned card for ') + theme
    );
  if (recipeFile && !recipe)
    throw Error('Missing recipe ' + theme + ' in ' + recipeFile);
  const baseline = catalogs[theme] ?? sandboxDeckCards(theme as SandboxDeckId);
  for (const { id, region } of bosses) {
    for (const [pool, deck] of [
      ['catalog', baseline],
      ...(recipe ? [['curated', recipe] as const] : []),
    ] as const) {
      if (pool === 'catalog' && process.argv.includes('--curated-only'))
        continue;
      const results = Array.from({ length: pairedSeeds }, (_, i) =>
        fight(region, theme, FOCUS[theme], deck, seedOffset + i)
      );
      const counts = tally(results);
      console.log(
        process.argv.includes('--json')
          ? JSON.stringify({
              theme,
              pool,
              boss: id,
              focus: FOCUS[theme],
              deckSize: deck.length,
              deck,
              counts,
              results,
            })
          : [
              theme,
              pool,
              id,
              'L' + results[0]?.level,
              deck.length + 'c',
              counts.victory + 'W',
              counts.death + 'D',
              counts.stall + 'S',
              'P2 ' +
                results.filter((x) => x.bossPhase === 2).length +
                '/' +
                results.length,
              'star ' +
                results.reduce((n, x) => n + x.counters.starDeflects, 0),
              'ring ' + results.reduce((n, x) => n + x.counters.ringCracks, 0),
            ].join(' ')
      );
    }
  }
}
