import type { HeroId } from './heroes.ts';
import type { AreaSite } from './conquestAreas.ts';

type CityArenaRow = readonly [string, HeroId, string, string, 'stone' | 'highland' | 'civic', number];
export const CITY_BOSS_ARENAS = [
  ["Giltgate","grandGriffon","city-boss-giltgate-battlements","Giltgate Battlements","civic",50],
  ["Starvault","angelknightYulael","city-boss-starvault-sky-court","Starvault Sky Court","highland",50],
  ["Vesper Gate","dragonRiderCaptain","city-boss-vesper-gate-roost","Vesper Gate Roost","highland",50],
  ["Basilica Ward","holyKing","city-boss-basilica-ward-coronation-square","Coronation Square","civic",48],
  ["Frostwatch","heroOfTheNorth","city-boss-frostwatch-north-gate","Frostwatch North Gate","highland",60],
  ["Griffon's Watch","winterfallStag","city-boss-winterfall-iron-pass","Winterfall Iron Pass","highland",60],
  ["Veilcross","elfQueen","city-boss-veilcross-root-court","Veilcross Root Court","highland",53],
  ["The Sable Vault","mageBorneAzula","city-boss-sable-vault","The Sable Vault","stone",53],
  ["The Reliquary","abbess","city-boss-reliquary-nave","Reliquary Nave","stone",52],
  ["Khan's Bastion","twinAxeKnight","city-boss-khans-banner-court","Khan’s Banner Court","civic",54],
  ["Redstone Gate","dwarfKing","city-boss-redstone-royal-forge","Redstone Royal Forge","stone",53],
  ["The Ashkeep","mageBorneAstra","city-boss-ashkeep-basalt-pass","Ashkeep Basalt Pass","stone",55],
  ["The High Observatory","lightLordMori","city-boss-high-observatory-terrace","High Observatory Terrace","highland",57],
  ["Embercrest","heroOfTheSouth","city-boss-embercrest-dune-terrace","Embercrest Dune Terrace","highland",58],
  ["The Sun Court","desertPrince","city-boss-sun-court-royal-courtyard","Sun Court Royal Courtyard","civic",51],
  ["Two-Sun Keep","archangelZeruel","city-boss-two-sun-keep","Two-Sun Keep Terrace","highland",56],
  ["Pilgrim's Crown","grandangelSariel","city-boss-pilgrims-crown-shrine","Pilgrim’s Crown Shrine","highland",61],
  ["High Vigil","grandangelApollyon","city-boss-high-vigil-gate","High Vigil Gate","civic",65],
] as const satisfies readonly CityArenaRow[];

/** Match both the location and its issued boss; older saves can have a different guardian. */
export function cityBossArenaMeta(site: Pick<AreaSite, 'name' | 'cityBoss'>) {
  return CITY_BOSS_ARENAS.find(([siteName, bossId]) => site.name === siteName && site.cityBoss === bossId);
}
