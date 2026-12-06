import type { HeroId } from './heroes.ts';
import { pickOne, type RngState } from './rng.ts';

export type RegionalScenarioTier = 'skirmish' | 'standard' | 'elite';
type ScenarioRow = readonly [string, string, string, readonly HeroId[]];

/** Deliberate battle lineups, kept in authored campaign order. */
const lineups = [
  [
    ["lane-levy","Lane Levy","A shield blocks the lane while a crossbow pressures from behind.",["shieldmaiden","townCrossbowman"]],
    ["cutpurses","Roadside Cutpurses","A guard occupies the front while a rogue works the flank.",["squire","rogue"]],
    ["hedge-ward","Hedge Ward","A shield protects a hedgewizard and a priest.",["shieldmaiden","hedgeWizard","priest"]],
    ["banner-retinue","Banner Retinue","A bard backs a shield and swordsman while the archer pressures the rear.",["shieldmaiden","squire","bard","archer"]],
  ],
  [
    ["rime-watch","Rime Watch","A glacier warden shelters a ranger from early pressure.",["glacierWarden","snowRanger"]],
    ["snare-track","Snare Track","A spearman holds the lane while a trapper limits movement.",["frostbornSpearman","frostTrapper"]],
    ["white-harpoon","White Harpoon","A warden screens a harpoon thrower and a rime witch.",["glacierWarden","harpoonWhaler","rimeWitch"]],
    ["mammoth-charge","Mammoth Charge","A mammoth draws attention while a priest and ranger support the line.",["mammothRider","hearthPriest","snowRanger"]],
  ],
  [
    ["briar-ambush","Briar Ambush","A sapling screens an archer in the grove.",["entSapling","elfArcher"]],
    ["fangs-under-leaves","Fangs Under Leaves","A warden faces you while a werewolf hunts the flank.",["groveWarden","ivoryWerewolf"]],
    ["thorn-screen","Thorn Screen","A sapling buys time for a thorn caller and druid.",["entSapling","thornCaller","druid"]],
    ["grove-pincer","Grove Pincer","The warden and sapling hold while an archer and blade dancer attack.",["entSapling","groveWarden","elfArcher","elfBladedancer"]],
  ],
  [
    ["reliquary-watch","Reliquary Watch","A battle nun shields a relic bearer’s ranged attacks.",["battleNun","reliquarySister"]],
    ["penitent-patrol","Penitent Patrol","A templar occupies the front while the penitent blade applies pressure.",["templar","penitentBlade"]],
    ["chapel-sanction","Chapel Sanction","A guard and choir support an inquisitor’s spellcasting.",["battleNun","inquisitor","choirNun"]],
    ["procession","Penitent Procession","Two defenders screen an oracle and choir singer.",["battleNun","templar","sevenEyedOracle","choirNun"]],
  ],
  [
    ["crank-watch","Crank Watch","A shieldbearer guards a dwarf crossbow.",["dwarfShieldbearer","dwarfCrossbow"]],
    ["mine-breach","Mine Breach","A miner holds the line while a tunnel cutter pressures the flank.",["dwarfMiner","tunnelCutter"]],
    ["runed-bastion","Runed Bastion","A shieldbearer protects a runesmith and a rune priest.",["dwarfShieldbearer","runesmith","runePriest"]],
    ["gun-line","Forgemaster’s Gun Line","A shield and miner keep enemies away from the cannon and musketeer.",["dwarfShieldbearer","dwarfMiner","dwarfCannon","dwarfMusketeer"]],
  ],
  [
    ["starward","Starward","A constellation guard screens an archer.",["constellationGuard","starArcher"]],
    ["observatory-patrol","Observatory Patrol","A star blade holds the approach while an astral mage casts from cover.",["starBlade","astralMage"]],
    ["astral-lattice","Astral Lattice","A guard shields a mage and a cleric.",["constellationGuard","astralMage","starCleric"]],
    ["high-orrery","High Orrery Guard","Two close defenders buy time for the archmage and star archer.",["constellationGuard","starBlade","archmage","starArcher"]],
  ],
  [
    ["cistern-toll","Cistern Toll","A royal guard protects the prince’s marksman.",["royalGuard","princesMarksman"]],
    ["dune-pursuit","Dune Pursuit","A spearman presses the front while a desert blade moves in.",["duneSpearman","desertBlade"]],
    ["mirage-screen","Mirage Screen","A royal guard protects a sun mage and a sun priest.",["royalGuard","sunMage","sunPriest"]],
    ["sunroad-escort","Sunroad Escort","A royal screen buys time for a sand archer and sun mage.",["royalGuard","duneSpearman","sandArcher","sunMage"]],
  ],
  [
    ["moon-roost","Moon Roost","A moon knight screens a drake archer.",["moonKnight","drakeArcher"]],
    ["eclipse-patrol","Eclipse Patrol","A drake squire protects an eclipse mage.",["drakeSquire","eclipseMage"]],
    ["wyvern-watch","Wyvern Watch","A sun knight shields a tamer while the wyvern rider pressures the field.",["sunKnight","wyvernRider","dragonTamer"]],
    ["twin-ward","Twin Ward","Sun and moon knights guard an archer and eclipse mage.",["sunKnight","moonKnight","drakeArcher","eclipseMage"]],
  ],
  [
    ["winged-watch","Winged Watch","A horned sentinel shelters a winged archer.",["hornedSentinel","wingedArcher"]],
    ["veiled-lance","Veiled Lance","A lancer draws attention while an angel assassin strikes.",["wingedLancer","angelAssassin"]],
    ["high-gate-aegis","High Gate Aegis","A sentinel shields a mage while an angel archer supports the line.",["hornedSentinel","angelMage","angelArcher"]],
    ["trumpet-retinue","Trumpet Retinue","A sentinel and lancer screen the Seraph and a winged archer.",["hornedSentinel","wingedLancer","apollyonSeraph","wingedArcher"]],
  ],
] as const satisfies readonly (readonly ScenarioRow[])[];

export const REGIONAL_SCENARIO_POOLS = lineups.map((pool, region) =>
  pool.map(([key, name, blurb, heroIds], index) => ({
    id: 'regional:' + key,
    name, blurb, heroIds, region,
    tier: (index < 2 ? 'skirmish' : index === 2 ? 'standard' : 'elite') as RegionalScenarioTier,
    startsInPlace: true as const,
  }))
);
/** Alternative tactics at the same threat tier. The original four remain stable for older runs. */
const veteranLineups = [
  [
    ["crossfire-toll","Crossfire Toll","Two shooters divide pressure while a squire contests the front.",["squire","archer","townCrossbowman"]],
    ["cutpurse-choir","Cutpurse Choir","A rogue threatens exposed lanes while a bard and priest keep the hedge wizard casting.",["rogue","hedgeWizard","bard","priest"]],
  ],
  [
    ["whiteout-hunt","Whiteout Hunt","A trapper closes escape routes while two ranged fighters pressure from different lanes.",["frostTrapper","snowRanger","harpoonWhaler"]],
    ["mammoth-snare","Mammoth Snare","A mammoth and spearman take space while a trapper and witch punish movement.",["mammothRider","frostbornSpearman","frostTrapper","rimeWitch"]],
  ],
  [
    ["canopy-raiders","Canopy Raiders","A blade dancer and werewolf press melee while an archer threatens from cover.",["elfBladedancer","ivoryWerewolf","elfArcher"]],
    ["rootbound-circle","Rootbound Circle","A warden keeps you busy while a thorn caller and two grove allies sustain the line.",["groveWarden","thornCaller","druid","wolfCentaur"]],
  ],
  [
    ["relic-hunters","Relic Hunters","A penitent closes in while a relic bearer and inquisitor force a choice of targets.",["penitentBlade","reliquarySister","inquisitor"]],
    ["sealed-vespers","Sealed Vespers","An oracle and inquisitor cast behind one battle nun, with a priest sustaining them.",["battleNun","sevenEyedOracle","inquisitor","priest"]],
  ],
  [
    ["rolling-crossfire","Rolling Crossfire","A tunnel cutter protects the angle between a crossbow and a musket.",["tunnelCutter","dwarfCrossbow","dwarfMusketeer"]],
    ["runes-under-fire","Runes Under Fire","A shieldbearer covers a cannon while a runesmith and rune priest demand attention.",["dwarfShieldbearer","dwarfCannon","runesmith","runePriest"]],
  ],
  [
    ["falling-stars","Falling Stars","A griffon closes the gap while an archer and mage spread pressure across the rear.",["griffonKnight","starArcher","astralMage"]],
    ["astral-choir","Astral Choir","A constellation guard buys time for two casters and a cleric.",["constellationGuard","archmage","astralMage","starCleric"]],
  ],
  [
    ["dune-crossfire","Dune Crossfire","A desert blade closes in as two distinct marksmen hold the rear.",["desertBlade","sandArcher","princesMarksman"]],
    ["cistern-raiders","Cistern Raiders","A rider and spearman threaten the front; a priest and mage keep pressure up behind them.",["sandStriderRider","duneSpearman","sunMage","sunPriest"]],
  ],
  [
    ["eclipse-hunt","Eclipse Hunt","A wyvern rider pressures the approach while an archer and mage hold the rear.",["wyvernRider","drakeArcher","eclipseMage"]],
    ["drake-sanctuary","Drake Sanctuary","A sun knight and squire buy time for a tamer and eclipse mage to act.",["sunKnight","drakeSquire","dragonTamer","eclipseMage"]],
  ],
  [
    ["choir-pursuit","Choir Pursuit","A lancer and assassin close in while an angel archer backs them from a distance.",["wingedLancer","angelAssassin","angelArcher"]],
    ["heavenly-crossfire","Heavenly Crossfire","An assassin and sentinel keep you occupied while two casters threaten the field.",["angelAssassin","hornedSentinel","angelMage","apollyonSeraph"]],
  ],
] as const satisfies readonly (readonly ScenarioRow[])[];

const veteranPools = veteranLineups.map((pool, region) =>
  pool.map(([key, name, blurb, heroIds], index) => ({
    id: 'regional:' + key, name, blurb, heroIds, region,
    tier: (index === 0 ? 'standard' : 'elite') as RegionalScenarioTier,
    startsInPlace: true as const,
  })));
export const REGIONAL_SCENARIOS = REGIONAL_SCENARIO_POOLS.flatMap((pool, region) => [...pool, ...veteranPools[region]!]);

/** Use a whole lineup. Compact skirmishes never pick a main-battle formation. */
export function pickRegionalScenario(region: number, seed: RngState, tier: RegionalScenarioTier = 'skirmish', expanded = false, exclude?: ReadonlySet<string>) {
  const base = REGIONAL_SCENARIO_POOLS[region] ?? [];
  const pool = expanded ? [...base, ...(veteranPools[region] ?? [])] : base;
  const candidates = pool.filter(scenario => scenario.tier === tier && !exclude?.has(scenario.id));
  return candidates.length ? pickOne(seed, candidates)[0] : undefined;
}
