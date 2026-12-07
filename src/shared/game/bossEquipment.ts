import type { HeroId } from './heroes.ts';
import type { AreaBattle } from './conquestAreas.ts';
import { nextInt } from './rng.ts';

export type BossDropSource = 'city' | 'region' | 'secret' | 'dragon';
type Trigger = 'multi' | 'multiMagic' | 'range' | 'sharp' | 'guard' | 'heal' | 'knockback' | 'wait' | 'hex' | 'summon' | 'charge' | 'fire' | 'frost' | 'shock' | 'trinity' | 'protection' | 'poison' | 'bleed' | 'kill';
type Boon = 'guard' | 'protection' | 'frost' | 'shock' | 'pin' | 'cleanse' | 'armor' | 'draw' | 'hex' | 'sharpBuff' | 'energy' | 'burn' | 'guardEnergy' | 'ward' | 'brace' | 'poisonHeal' | 'bleed' | 'heal' | 'guardHeal' | 'wrath';
type BossDropRow = readonly [BossDropSource, HeroId, string, string, 'ring' | 'amulet', Trigger, Boon, number, string, string];

// One named heirloom per boss appearance tier; Sol and Fulgur can have distinct encounters.
const rows = [
  ["city","twinAxeKnight","giltgate-cross","Giltgate Cross","ring","multi","guard",5,"ruby","Khan’s axes crossed once before the gates of Giltgate."],
  ["city","holyKing","crown-aegis","Crown Aegis","amulet","guard","protection",1,"gold","Arturus bore the scars of every kingdom he made one."],
  ["city","heroOfTheNorth","last-hearth","Last Hearth","ring","multi","frost",3,"ice","At Frostwatch, children learned his victories before their letters."],
  ["city","grandGriffon","oathbound-talon","Oathbound Talon","ring","multi","shock",4,"violet","The name is worn away. The oath remains."],
  ["city","elfQueen","briar-diadem","Briar Diadem","ring","range","pin",1,"green","In Veilcross, the branches drew back for her alone."],
  ["city","abbess","nave-reliquary","Nave Reliquary","amulet","heal","cleanse",1,"pearl","The Abbess carried it through the empty nave."],
  ["city","dwarfKing","gatebreaker-seal","Gatebreaker Seal","ring","knockback","armor",2,"amber","The forge doors of Redstone Gate bear its mark."],
  ["city","mageBorneAstra","astral-echo","Astral Echo","amulet","wait","draw",1,"violet","In the Astral Sanctum, the echo was heard before the word."],
  ["city","mageBorneAzula","seventh-eye","Seventh Eye","ring","hex","hex",2,"violet","In the Sable Vault, six eyes closed. One remained."],
  ["city","lightLordMori","moris-benediction","Mori’s Benediction","amulet","heal","guard",7,"pearl","Mori kept the lamps burning at the High Observatory."],
  ["city","heroOfTheSouth","sunblade-signet","Sunblade Signet","ring","sharp","burn",4,"ember","Embercrest remembers the trail his blade left in the sand."],
  ["city","desertPrince","basin-standard","Basin Standard","amulet","summon","guard",8,"amber","The Basin’s escort guarded the wells before it guarded the crown."],
  ["city","dragonRiderCaptain","roost-spur","Roost Spur","ring","charge","sharpBuff",2,"ice","The captain took the highest perch, and was always first to dive."],
  ["city","holyDragon","sunward-scale","Sunward Scale","ring","fire","guard",6,"gold","Sunward’s gates never shone so bright as beneath Sol’s wings."],
  ["region","grandangelCambiel","eclipse-signet","Eclipse Signet","ring","hex","guard",12,"violet","Cambiel bore witness beneath the Gilded Eclipse."],
  ["region","grandangelGeonosis","winter-mantle","Winter Mantle","amulet","frost","protection",2,"ice","The dead came to the Glacier Chapel cold. None left it so."],
  ["region","grandangelRaziel","eightfold-seal","Eightfold Seal","ring","multiMagic","draw",2,"violet","Raziel gave them seven words. The eighth remained sealed."],
  ["region","cervielSword","threefold-accord","Threefold Accord","amulet","trinity","energy",2,"pearl","Sword, bow, and staff answered to one name."],
  ["region","zadkielOfDominations","final-edict","Final Edict","amulet","heal","protection",2,"gold","Mercy and sentence bore the same seal in Zadkiel’s hand."],
  ["region","grandangelCherubiel","shattered-halo","Shattered Halo","ring","shock","guard",14,"ice","One piece of the halo still sang after it fell."],
  ["region","archangelUriel","crimson-verdict","Crimson Verdict","ring","fire","burn",9,"ember","Uriel’s wingfire left red glass where stone had stood."],
  ["region","archangelZeruel","twin-suns","Twin Suns","amulet","summon","guardEnergy",14,"gold","Alpha and Omega rose on either side of Zeruel."],
  ["region","archangelMikhael","last-seal","Last Seal","amulet","protection","ward",15,"pearl","The Taxiarch set his sword aside. The seal held."],
  ["secret","greed","gluttons-tithe","Glutton’s Tithe","amulet","guard","energy",2,"gold","The Gold Glutton counted every coin that rang on his vault floor."],
  ["secret","sloth","basalt-sleep","Basalt Sleep","amulet","guard","brace",2,"stone","Ice grew over the stone in the Frozen Hall. Sloth did not stir."],
  ["secret","envy","viridian-mirror","Viridian Mirror","ring","poison","poisonHeal",6,"green","In the Heart of the Marsh, the reflection always follows late."],
  ["secret","pride","sovereigns-cut","Sovereign’s Cut","ring","sharp","bleed",8,"ruby","The Pinnacle of Strength left the Fallen Chapel without bowing."],
  ["secret","lust","velvet-thrall","Velvet Thrall","ring","bleed","bleed",5,"ruby","At the Star Garden, every crimson thread was tied at both ends."],
  ["secret","gluttony","devourers-coil","Devourer’s Coil","amulet","kill","heal",12,"green","The Feast Hall was quiet only between courses."],
  ["secret","holyDragon","halo-of-sol","Halo of Sol","amulet","fire","guardHeal",12,"gold","They say the light went out before the fire at Sunspire Aerie."],
  ["secret","fulgurDragonknight","skybreaker-spur","Skybreaker Spur","ring","shock","guardEnergy",10,"ice","Thunderbreak Roost shook long after the last rider fell."],
  ["secret","previousLordOfWrath","seventh-seal","Seventh Seal","ring","sharp","wrath",3,"ruby","Seven seals held. None could give back seven hundred years."],
  ["dragon","tempestWyrm","vaels-storm","Vael’s Storm","ring","multi","shock",8,"ice","The Eye of the Tempest was still only when Vael drew breath."],
  ["dragon","fulgurDragonknight","thunderclaw","Thunderclaw","ring","knockback","shock",7,"ice","The Thunder Eyrie used to have a second peak."],
] as const satisfies readonly BossDropRow[];

export type BossEquipmentId = `vr-boss-${(typeof rows)[number][2]}`;
const triggerText: Record<Trigger, string> = {
  multi: 'First landed multi-hit attack each turn', multiMagic: 'First landed multi-hit spell each turn',
  range: 'First landed Projectile each turn', sharp: 'First landed Sharp attack each turn',
  guard: 'First card that gives you Guard each turn', heal: 'First Heal card each turn',
  knockback: 'First landed attack with Knockback each turn', wait: 'First Wait spell to resolve each turn',
  hex: 'First card that targets an enemy with Hex each turn', summon: 'First card that places a summon each turn',
  charge: 'First landed Charge attack each turn', fire: 'First offensive Fire or Burn card each turn',
  frost: 'First offensive Ice or Frost card each turn', shock: 'First offensive Lightning or Shock card each turn',
  trinity: 'After playing a Melee, Projectile and Magic card in one turn', protection: 'First card that gives you Protection each turn',
  poison: 'First card that targets an enemy with Poison each turn',
  bleed: 'First card that applies Bleed each turn', kill: 'First enemy you defeat with a card each turn',
};
const boonText: Record<Boon, (n: number) => string> = {
  guard: n => 'Guard ' + n, protection: n => 'Protection ' + n, frost: n => 'Frost ' + n,
  shock: n => 'Shock ' + n, pin: n => 'Pin ' + n, cleanse: n => 'Cleanse ' + n,
  armor: n => 'Armour ' + n, draw: n => 'Draw ' + n, hex: n => 'Hex ' + n,
  sharpBuff: n => 'Hone ' + n + ' this turn', energy: n => 'Energy ' + n, burn: n => 'Burn ' + n,
  guardEnergy: n => 'Guard ' + n + ', Energy 1', ward: n => 'Guard ' + n + ', Cleanse 1',
  brace: n => 'Brace ' + n, poisonHeal: n => 'Poison ' + n + ', Heal 4',
  bleed: n => 'Bleed ' + n, heal: n => 'Heal ' + n,
  guardHeal: n => 'Guard ' + n + ', Heal 5', wrath: n => 'Wrath ' + n,
};
type TradeKind = 'hpPercent' | 'maxHpPercent' | 'guard' | 'targetHex' | 'targetShock' | 'selfPin' | 'selfPoison' | 'selfWeaken' | 'selfBurn' | 'selfHex' | 'selfShock' | 'drawPerTurn' | 'fatigue' | 'noReserve' | 'gold' | 'dropOdds' | 'summonTrigger' | 'once';
type Tradeoff = readonly [TradeKind, number];
const trades: Readonly<Partial<Record<(typeof rows)[number][2], Tradeoff>>> = {
  'eclipse-signet': ['targetHex', 3],
  'winter-mantle': ['selfPin', 1],
  'eightfold-seal': ['drawPerTurn', 1],
  'threefold-accord': ['once', 1],
  'final-edict': ['guard', 8],
  'shattered-halo': ['targetShock', 3],
  'crimson-verdict': ['selfBurn', 6],
  'twin-suns': ['summonTrigger', 1],
  'last-seal': ['hpPercent', 12],
  'gluttons-tithe': ['gold', 25],
  'basalt-sleep': ['noReserve', 1],
  'viridian-mirror': ['selfPoison', 3],
  'sovereigns-cut': ['hpPercent', 10],
  'velvet-thrall': ['hpPercent', 5],
  'devourers-coil': ['once', 1],
  'halo-of-sol': ['dropOdds', 10],
  'skybreaker-spur': ['fatigue', 1],
  'seventh-seal': ['maxHpPercent', 10],
  'vaels-storm': ['selfShock', 3],
  thunderclaw: ['selfWeaken', 1],
};
const tradeText: Record<TradeKind, (n: number) => string> = {
  hpPercent: n => 'Pay ' + n + '% of Max HP from current HP',
  maxHpPercent: n => 'Max HP −' + n + '% while equipped',
  guard: n => 'Spend ' + n + ' Guard',
  targetHex: n => 'Devour ' + n + ' Hex from the target',
  targetShock: n => 'Devour ' + n + ' Shock from the target',
  selfPin: n => 'Pin ' + n + ' on yourself',
  selfPoison: n => 'Poison ' + n + ' on yourself',
  selfWeaken: n => 'Weaken ' + n + ' on yourself',
  selfBurn: n => 'Burn ' + n + ' on yourself',
  selfHex: n => 'Hex ' + n + ' on yourself',
  selfShock: n => 'Shock ' + n + ' on yourself',
  drawPerTurn: n => 'Draw ' + n + ' fewer at turn start while equipped',
  fatigue: n => 'Fatigue ' + n + ' on yourself next turn',
  noReserve: () => 'No Energy carryover this turn',
  gold: n => 'Earn ' + n + '% less Gold from this battle',
  dropOdds: n => 'Boss drop chance −' + n + ' percentage points this battle',
  summonTrigger: n => 'New summon loses ' + n + ' Trigger',
  once: () => 'Once per battle',
};

export const BOSS_EQUIPMENT = rows.map(([source, boss, key, name, slot, trigger, boon, amount, palette, flavor]) => {
  const trade = trades[key];
  const drawback = trade ? tradeText[trade[0]](trade[1]) : undefined;
  const needsTarget = bossBoonNeedsTarget(boon) || trade?.[0] === 'targetHex' || trade?.[0] === 'targetShock';
  const condition = (trade?.[0] === 'once' ? triggerText[trigger].replace(' each turn', ' each battle') : triggerText[trigger]) + (needsTarget ? '; surviving target' : '');
  const effect = boonText[boon](amount);
  return { id: ('vr-boss-' + key) as BossEquipmentId, name, slot, rarity: source === 'city' ? 'Epic' as const : 'Legendary' as const,
    boss, source, trigger, boon, amount, trade, palette, flavor, condition, effect, drawback,
    family: 'Boss drop', description: effect + '. ' + condition + '.' + (drawback ? ' ' + drawback + '.' : ''),
    bullets: [effect, ...(drawback ? [drawback] : [])], art: 'vr-boss-' + key + '.svg', implemented: true as const, lootEligible: false as const };
});
export type BossEquipment = (typeof BOSS_EQUIPMENT)[number];
export const bossEquipmentOf = (id: string) => BOSS_EQUIPMENT.find(item => item.id === id);
export function bossPassiveTrade(equipment: { rings: readonly (string | null)[]; amulet: string | null } | undefined, kind: 'drawPerTurn' | 'maxHpPercent'): number {
  if (!equipment) return 0;
  return [...new Set([...equipment.rings, equipment.amulet])].reduce<number>((total, id) => {
    const trade = id?.startsWith('vr-boss-') ? bossEquipmentOf(id)?.trade : undefined;
    return total + (trade?.[0] === kind ? trade[1] : 0);
  }, 0);
}
export const bossHpPayment = (maxHp: number, percent: number) => Math.ceil(maxHp * percent / 100);
export function bossBoonNeedsTarget(boon: Boon) {
  return ['bleed','burn','frost','hex','pin','poisonHeal','shock'].includes(boon);
}

export const BOSS_DROP_CHANCE = { city: 20, region: 25, secret: 25, dragon: 25 } as const;
export function signatureDropFor(battle: AreaBattle | undefined) {
  const source = battle?.finish === 'location-boss' ? 'city'
    : battle?.finish === 'region-boss' ? 'region'
    : battle?.finish === 'secret-boss' ? 'secret'
    : battle?.finish === 'dragon-boss' ? 'dragon' : undefined;
  const boss = battle?.waves.at(-1)?.heroIds[0];
  return source && boss ? BOSS_EQUIPMENT.find(item => item.source === source && item.boss === boss) : undefined;
}
export function rollBossEquipment(battle: AreaBattle | undefined, seed: number, owned: readonly { id: string }[], penalty = 0, bonus = 0) {
  const item = signatureDropFor(battle);
  return item && nextInt(seed, 100)[0] < Math.min(100, Math.max(0, BOSS_DROP_CHANCE[item.source] + bonus - penalty)) && !owned.some(entry => entry.id === item.id) ? item : undefined;
}
