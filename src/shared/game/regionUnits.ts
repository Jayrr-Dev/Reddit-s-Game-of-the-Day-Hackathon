// Campaign substitutions reuse existing poses and combat kits until bespoke art is available.
import type { HeroArchetype, HeroDef, HeroEffect, HeroMove, HeroWeapon, UnitType } from './types.ts';
import { APPROVED_ROSTER_VARIANTS, APPROVED_ROSTER_MOVES, isApprovedRosterId, type ApprovedRosterId } from './approvedRoster.ts';

type Variant<BaseId extends string = string> = readonly [
  name: string, template: BaseId, archetype: HeroArchetype, weapon: HeroWeapon,
  theme: UnitType, overrides?: Partial<HeroDef>,
];

const attack = (type: 'melee' | 'range' | 'magic', amount: number, hits = 1): HeroEffect =>
  ({ kind: 'attack', type, amount, hits });
const move = (name: string, ...effects: HeroEffect[]): HeroMove => ({ name, effects });
const guard = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'guard', amount, who });
const heal = (amount: number): HeroEffect => ({ kind: 'heal', amount, who: 'allies' });
const wrath = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'wrath', amount, who });
const protect = (who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'protect', who });
const cleanse: HeroEffect = { kind: 'cleanse', who: 'allies' };
const frost = (amount: number): HeroEffect => ({ kind: 'frost', amount });
const burn = (amount: number): HeroEffect => ({ kind: 'burn', amount });
const bleed = (amount: number): HeroEffect => ({ kind: 'bleed', amount });
const pin = (amount: number): HeroEffect => ({ kind: 'pin', amount });
const soar: HeroEffect = { kind: 'soar' };

/** Existing signed runs retain the old Sword Prelate combat rotation. */
export const INQUISITOR_KIT_CONQUEST_VERSION = 19;

export const DWARF_CANNON_FIRE = 'Cannon Fire';
export const DWARF_CANNON_GRAPESHOT = 'Grapeshot';
export const DWARF_CANNON_PELLETS = 4;
const reloadCannon = move('Reload');
const cannonFire = (lines: 1 | 2) => move(DWARF_CANNON_FIRE, attack('range', 10), { kind: 'knockBack', lines });

export const REGIONAL_VARIANTS = {
  ...APPROVED_ROSTER_VARIANTS,
  townCrossbowman: ['Town Crossbowman', 'archer', 'sniper', 'crossbow', 'human', { maxHp: 10 }],
  hedgeWizard: ['Hedge Wizard', 'archmage', 'mage', 'spell', 'human', { tier: 'grunt', size: 1, innateMight: 0.7 }],
  frostbornSpearman: ['Frostborn Spearman', 'squire', 'fighter', 'sharp', 'human'],
  glacierWarden: ['Glacier Warden', 'shieldmaiden', 'tank', 'blunt', 'human'],
  mammothRider: ['Mammoth Rider', 'paladin', 'tank', 'blunt', 'human'],
  frostTrapper: ['Frost Trapper', 'rogue', 'assassin', 'thrown', 'human', {
    moves: [move('Rime Dart', attack('range', 3), frost(4)), move('Cold Steel', attack('range', 3, 2), frost(2))],
  }],
  snowRanger: ['Snow Ranger', 'archer', 'ranged', 'bow', 'human', {
    moves: [move('Rime Volley', attack('range', 2, 3), frost(2)), move('Cold Shot', attack('range', 3, 2), frost(2))],
  }],
  harpoonWhaler: ['Harpoon Whaler', 'archer', 'sniper', 'crossbow', 'human'],
  rimeWitch: ['Rime Witch', 'angelMage', 'mage', 'spell', 'human'],
  hearthPriest: ['Hearth Priest', 'priest', 'support', 'none', 'human'],
  entSapling: ['Ent Sapling', 'shieldmaiden', 'tank', 'blunt', 'beast', { maxHp: 28 }],
  groveWarden: ['Grove Warden', 'squire', 'fighter', 'sharp', 'demiHuman'],
  elfBladedancer: ['Elf Bladedancer', 'rogue', 'assassin', 'sharp', 'demiHuman', {
    row: 'front', moves: [move('Twin Knives', attack('melee', 3, 2), bleed(1)), move('Leaf Step', guard(4))],
  }],
  elfArcher: ['Elf Archer', 'archer', 'ranged', 'longbow', 'demiHuman', {
    moves: [move('Canopy Volley', attack('range', 3, 3), bleed(1)), move('Greenwood Shot', attack('range', 4, 2), bleed(1))],
  }],
  thornCaller: ['Thorn Caller', 'archmage', 'mage', 'spell', 'demiHuman', {
    moves: [move('Grasping Roots', attack('magic', 5, 2), pin(1)), move('Briar Mantle', guard(8))],
  }],
  druid: ['Druid', 'priest', 'support', 'none', 'demiHuman'],
  battleNun: ['Battle Nun', 'shieldmaiden', 'tank', 'blunt', 'human'],
  templar: ['Templar', 'paladin', 'fighter', 'blunt', 'human'],
  penitentBlade: ['Penitent Blade', 'rogue', 'assassin', 'sharp', 'human', {
    row: 'front', moves: [move('Penance', attack('melee', 3, 2), bleed(1)), move('Vow', guard(4))],
  }],
  reliquarySister: ['Reliquary Sister', 'archer', 'sniper', 'crossbow', 'human'],
  inquisitor: ['Inquisitor', 'swordPrelate', 'support', 'sharp', 'human', {
    tier: 'elite',
    moves: [
      move('Edict of Might', { kind: 'might', amount: 6, who: 'allies' }),
      move('Oathbreaker', attack('magic', 6), { kind: 'dispel', amount: 1 }),
      move('Absolution', cleanse, guard(4, 'allies')),
      move('Judgment Blade', attack('melee', 12), { kind: 'weaken', amount: 1 }),
      move('Penance', attack('magic', 8), { kind: 'hex', amount: 2 }),
      move('Last Rites', heal(4)),
    ],
  }],
  choirNun: ['Choir Nun', 'bard', 'support', 'none', 'human'],
  dwarfShieldbearer: ['Dwarf Shieldbearer', 'shieldmaiden', 'tank', 'blunt', 'demiHuman', { armor: 3 }],
  dwarfMiner: ['Dwarf Miner', 'squire', 'fighter', 'sharp', 'demiHuman'],
  tunnelCutter: ['Tunnel Cutter', 'rogue', 'assassin', 'sharp', 'demiHuman', {
    row: 'front', moves: [move('Tunnel Ambush', attack('melee', 4, 2), bleed(1)), move('Take Cover', guard(4))],
  }],
  dwarfCrossbow: ['Dwarf Crossbow', 'archer', 'sniper', 'crossbow', 'demiHuman'],
  dwarfMusketeer: ['Dwarf Musketeer', 'archer', 'sniper', 'gun', 'demiHuman', {
    moves: [move('Musket Fire', attack('range', 5)), move('Reload')],
  }],
  dwarfCannon: ['Dwarf Cannon', 'ballista', 'ranged', 'gun', 'demiHuman', {
    passives: ['anchored', 'longRange'], moves: [
      cannonFire(2), reloadCannon,
      { ...move(DWARF_CANNON_GRAPESHOT, attack('range', 3, DWARF_CANNON_PELLETS)), closeRangeShove: true },
      reloadCannon,
    ],
  }],
  runesmith: ['Runesmith', 'archmage', 'mage', 'spell', 'demiHuman', {
    moves: [{ ...move('Scalding Rune', attack('magic', 8), burn(2)), element: 'fire' }, move('Rune Ward', guard(12))],
  }],
  runePriest: ['Rune Priest', 'priest', 'support', 'none', 'demiHuman', {
    moves: [move('Rune Stitch', heal(5), cleanse), move('Rune Ward', guard(5, 'allies'))],
  }],
  constellationGuard: ['Constellation Guard', 'hornedSentinel', 'tank', 'blunt', 'human'],
  starBlade: ['Star Blade', 'squire', 'fighter', 'sharp', 'human'],
  griffonKnight: ['Griffon Knight', 'stormLancer', 'assassin', 'sharp', 'human', {
    moves: [move('Take Wing', soar), move('Starfall Dive', attack('melee', 14), { kind: 'shock', amount: 3 })],
  }],
  starArcher: ['Star Archer', 'wingedArcher', 'ranged', 'longbow', 'human'],
  astralMage: ['Astral Mage', 'angelMage', 'mage', 'spell', 'human'],
  starCleric: ['Star Cleric', 'angelArcher', 'support', 'none', 'human'],
  duneSpearman: ['Dune Spearman', 'squire', 'fighter', 'sharp', 'human'],
  royalGuard: ['Royal Guard', 'hornedSentinel', 'tank', 'blunt', 'human'],
  desertBlade: ['Desert Blade', 'rogue', 'assassin', 'sharp', 'human', {
    row: 'front', moves: [{ ...move('Searing Steel', attack('melee', 4, 2), burn(1)), element: 'fire' }, move('Sand Step', guard(4))],
  }],
  sandStriderRider: ['Sand-Strider Rider', 'wolfCentaur', 'assassin', 'blunt', 'human', { tier: 'elite' }],
  sandArcher: ['Sand Archer', 'archer', 'ranged', 'bow', 'human', {
    moves: [move('Sundown Volley', attack('range', 2, 3), burn(1)), move('Ember Arrows', attack('range', 3, 2), burn(1))],
  }],
  princesMarksman: ["Prince's Marksman", 'wingedArcher', 'sniper', 'longbow', 'human'],
  sunMage: ['Sun Mage', 'angelMage', 'mage', 'spell', 'human', {
    moves: [move('Sunward', protect('allies'), guard(5, 'allies')), { ...move('Solar Pulse', attack('magic', 6), burn(3)), element: 'fire' }],
  }],
  sunPriest: ['Sun Priest', 'priest', 'support', 'none', 'human'],
  moonKnight: ['Moon Knight', 'hornedSentinel', 'tank', 'blunt', 'human'],
  sunKnight: ['Sun Knight', 'paladin', 'tank', 'sharp', 'human'],
  drakeSquire: ['Drake Squire', 'squire', 'fighter', 'sharp', 'human'],
  wyvernRider: ['Wyvern Rider', 'stormLancer', 'assassin', 'sharp', 'human', {
    moves: [move('Take Wing', soar), move('Thunder Dive', attack('melee', 14), { kind: 'shock', amount: 3 })],
  }],
  drakeArcher: ['Drake Archer', 'archer', 'sniper', 'crossbow', 'human'],
  eclipseMage: ['Eclipse Mage', 'archmage', 'mage', 'spell', 'human'],
  dragonTamer: ['Dragon Tamer', 'bard', 'support', 'none', 'human'],
  wingedLancer: ['Winged Lancer', 'stormLancer', 'fighter', 'sharp', 'angel'],
  heroOfTheNorth: ['Hero of the North', 'valen', 'tank', 'sharp', 'human', {
    tier: 'boss', row: 'front', moves: [
      move('Saga Shield', guard(12), protect()), move('Frost Axe', attack('melee', 9, 2), frost(4)),
      move('Final Verdict', attack('melee', 25)),
    ],
  }],
  elfQueen: ['Elf Queen Lisan', 'lysa', 'ranged', 'longbow', 'demiHuman', {
    tier: 'boss', size: 1, moves: [
      move('Call the Grove', { kind: 'summon', heroId: 'entSapling', count: 2 }),
      move('Hail of Arrows', attack('range', 4, 3), bleed(1)), move('Snare', pin(1), guard(6)),
      move('Crownshot', attack('range', 7, 2), bleed(1)),
    ],
  }],
  abbess: ['The Abbess', 'maren', 'support', 'none', 'human', {
    tier: 'boss', moves: [
      move('Sanctuary', guard(6, 'allies'), protect('allies')),
      move('Absolution', heal(7), cleanse),
      { ...move('Holy Fire', attack('magic', 11), burn(2)), element: 'fire' },
    ],
  }],
  dwarfKing: ['The Dwarf King', 'brannoc', 'tank', 'blunt', 'demiHuman', {
    tier: 'boss', armor: 5, moves: [
      move('Sound the Deep', { kind: 'summon', heroId: 'dwarfCannon', count: 1, onceAt: { row: 'back', col: 0 } }),
      move('Iron Wall', guard(15)), move('Gatebreaker', attack('melee', 18), pin(1)),
      move('Hammer Blows', attack('melee', 8, 2)),
    ],
  }],
  heroOfTheSouth: ['Hero of the South', 'seris', 'assassin', 'sharp', 'human', {
    tier: 'boss', moves: [
      move('Dance of Embers', attack('melee', 4, 4), burn(1)),
      move('Feint', guard(8)), move('Sunblade', attack('melee', 20), burn(3)),
    ],
  }],
  desertPrince: ['The Desert Prince', 'holt', 'support', 'sharp', 'human', {
    tier: 'boss', row: 'back', moves: [
      move('Royal Escort', { kind: 'summon', heroId: 'royalGuard', count: 1, onceAt: { row: 'back', col: 0 } }),
      move('Banner of the Basin', wrath(2, 'allies'), guard(6, 'allies')), move('Sun Command', attack('magic', 9)),
    ],
  }],
  dragonRiderCaptain: ['Dragon Rider Captain', 'twinAxeKnight', 'assassin', 'sharp', 'human', {
    tier: 'boss', moves: [
      move('Wyvern Ascent', soar), move('Sky Rend', attack('melee', 13, 2), bleed(2)),
      move('Wyvern Ascent', soar), move('Dragonfall', attack('melee', 25), { kind: 'knockBack', lines: 1 }),
    ],
  }],
  previousLordOfWrath: ['The Previous Lord of Wrath', 'pride', 'fighter', 'sharp', 'sin', { tier: 'boss', hue: 7 }],
} as const satisfies Record<RegionalVariantId, Variant>;

export type RegionalVariantId =
  | ApprovedRosterId
  | 'townCrossbowman'
  | 'hedgeWizard'
  | 'frostbornSpearman'
  | 'glacierWarden'
  | 'mammothRider'
  | 'frostTrapper'
  | 'snowRanger'
  | 'harpoonWhaler'
  | 'rimeWitch'
  | 'hearthPriest'
  | 'entSapling'
  | 'groveWarden'
  | 'elfBladedancer'
  | 'elfArcher'
  | 'thornCaller'
  | 'druid'
  | 'battleNun'
  | 'templar'
  | 'penitentBlade'
  | 'reliquarySister'
  | 'inquisitor'
  | 'choirNun'
  | 'dwarfShieldbearer'
  | 'dwarfMiner'
  | 'tunnelCutter'
  | 'dwarfCrossbow'
  | 'dwarfMusketeer'
  | 'dwarfCannon'
  | 'runesmith'
  | 'runePriest'
  | 'constellationGuard'
  | 'starBlade'
  | 'griffonKnight'
  | 'starArcher'
  | 'astralMage'
  | 'starCleric'
  | 'duneSpearman'
  | 'royalGuard'
  | 'desertBlade'
  | 'sandStriderRider'
  | 'sandArcher'
  | 'princesMarksman'
  | 'sunMage'
  | 'sunPriest'
  | 'moonKnight'
  | 'sunKnight'
  | 'drakeSquire'
  | 'wyvernRider'
  | 'drakeArcher'
  | 'eclipseMage'
  | 'dragonTamer'
  | 'wingedLancer'
  | 'heroOfTheNorth'
  | 'elfQueen'
  | 'abbess'
  | 'dwarfKing'
  | 'heroOfTheSouth'
  | 'desertPrince'
  | 'dragonRiderCaptain'
  | 'previousLordOfWrath';
export const regionalVisualTemplate = (id: RegionalVariantId) => REGIONAL_VARIANTS[id][1];

export const LEGACY_REGIONAL_UNIT_IDS = [
  { tank: ['shieldmaiden'], fighter: ['squire'], assassin: ['rogue'], ranged: ['archer', 'townCrossbowman'], mage: ['hedgeWizard'], support: ['priest', 'bard'] },
  { tank: ['glacierWarden', 'mammothRider'], fighter: ['frostbornSpearman'], assassin: ['frostTrapper'], ranged: ['snowRanger', 'harpoonWhaler'], mage: ['rimeWitch'], support: ['hearthPriest'] },
  { tank: ['entSapling'], fighter: ['groveWarden'], assassin: ['elfBladedancer', 'ivoryWerewolf'], ranged: ['elfArcher'], mage: ['thornCaller'], support: ['druid', 'wolfCentaur'] },
  { tank: ['battleNun'], fighter: ['templar'], assassin: ['penitentBlade'], ranged: ['reliquarySister'], mage: ['inquisitor', 'sevenEyedOracle'], support: ['choirNun', 'priest'] },
  { tank: ['dwarfShieldbearer'], fighter: ['dwarfMiner'], assassin: ['tunnelCutter'], ranged: ['dwarfCrossbow', 'dwarfMusketeer', 'dwarfCannon'], mage: ['runesmith'], support: ['runePriest'] },
  { tank: ['constellationGuard'], fighter: ['starBlade'], assassin: ['griffonKnight'], ranged: ['starArcher'], mage: ['astralMage', 'archmage'], support: ['starCleric'] },
  { tank: ['royalGuard'], fighter: ['duneSpearman'], assassin: ['desertBlade', 'sandStriderRider'], ranged: ['sandArcher', 'princesMarksman'], mage: ['sunMage'], support: ['sunPriest'] },
  { tank: ['moonKnight', 'sunKnight'], fighter: ['drakeSquire'], assassin: ['wyvernRider'], ranged: ['drakeArcher'], mage: ['eclipseMage'], support: ['dragonTamer'] },
  { tank: ['hornedSentinel'], fighter: ['wingedLancer'], assassin: ['angelAssassin'], ranged: ['wingedArcher'], mage: ['angelMage', 'apollyonSeraph'], support: ['angelArcher'] },
] as const satisfies readonly Readonly<Record<Exclude<HeroArchetype, 'sniper'>, readonly string[]>>[];

/** Adds the new officers and siege engines to the region catalog. Encounter selection is version-gated. */
export const REGIONAL_UNIT_IDS = LEGACY_REGIONAL_UNIT_IDS.map((roster, act) => {
  const result: Record<Exclude<HeroArchetype, 'sniper'>, string[]> =
    { tank: [...roster.tank], fighter: [...roster.fighter], assassin: [...roster.assassin],
      ranged: [...roster.ranged], mage: [...roster.mage], support: [...roster.support] };
  for (const id of Object.keys(APPROVED_ROSTER_VARIANTS).filter(isApprovedRosterId)) {
    if (APPROVED_ROSTER_MOVES[id].act !== act + 1) continue;
    const role = APPROVED_ROSTER_VARIANTS[id][2];
    result[role === 'sniper' ? 'ranged' : role].push(id);
  }
  return result as { [K in keyof typeof result]: ReadonlyArray<(typeof LEGACY_REGIONAL_UNIT_IDS)[number][K][number] | ApprovedRosterId> };
});

type Attack = Extract<HeroEffect, { kind: 'attack' }>;

const weaponize = (effect: Attack, weapon: HeroWeapon, pellets = false): Attack => {
  if (effect.type === 'melee' && (weapon === 'sharp' || weapon === 'blunt')) return { ...effect, weapon };
  if (effect.type !== 'range') return effect;
  switch (weapon) {
    case 'thrown': return { ...effect, maxRange: 2 };
    case 'crossbow': return { ...effect, amount: Math.round(effect.amount * 1.5), hits: 1, maxRange: 2 };
    case 'longbow': return { ...effect, amount: Math.round(effect.amount * 0.75), hits: Math.min(3, Math.max(2, effect.hits)), longshot: true };
    case 'gun': return { ...effect, amount: effect.amount * (pellets ? 1 : 2), hits: pellets ? effect.hits : 1, maxRange: 3, weapon, longshot: true };
    default: return effect;
  }
};

const withWeapon = (item: HeroMove, weapon: HeroWeapon): HeroMove => ({
  ...item, effects: item.effects.map(effect => effect.kind === 'attack'
    ? weaponize(effect, weapon, item.name === DWARF_CANNON_GRAPESHOT)
    : effect),
});

/** Maintain the same gun damage, traits, and two-beat rotation on old Story replays. */
export const LEGACY_DWARF_CANNON_MOVES = [cannonFire(1), reloadCannon].map(item => withWeapon(item, 'gun'));

export function buildRegionalUnits(
  base: Readonly<Record<(typeof REGIONAL_VARIANTS)[RegionalVariantId][1], HeroDef>>,
): Record<RegionalVariantId, HeroDef> {
  const definitions = {} as Record<RegionalVariantId, HeroDef>;
  for (const id of Object.keys(REGIONAL_VARIANTS) as RegionalVariantId[]) {
    const row = REGIONAL_VARIANTS[id];
    const [name, template, archetype, weapon, unitType, overrides] = row as Variant<(typeof REGIONAL_VARIANTS)[RegionalVariantId][1]>;
    const def = { ...base[template], ...overrides, name, archetype, weapon, unitType };
    const sourceMoves = id === 'previousLordOfWrath'
      ? [...def.moves, move('Wrath Unbound', wrath(3), attack('melee', 14), bleed(2))]
      : def.moves;
    definitions[id] = { ...def, moves: sourceMoves.map(item => withWeapon(item, weapon)) };
  }
  return definitions;
}
