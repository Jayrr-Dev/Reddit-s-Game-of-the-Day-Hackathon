// --- BOSS ARENAS ---
// Encounter IDs are stable across scenario names, and unlisted encounters
// keep the regional map. Every boss plays the shared boss theme (mapAudio).
import { cityBossArenaMeta } from '../../shared/game/cityBossArenaManifest';
import type { AreaSite } from '../../shared/game/conquestAreas';
import { PURGATORY_ARENA_TITLE } from '../../shared/game/conquestAreas';
import { isAmbushFight, type RunState } from '../../shared/game/run';
import kemorArena from '../assets/terrain/boss/kemor-eclipse.webp';
import scene0 from '../assets/terrain/boss/zeruel-twin-eclipse-citadel.webp';
import scene1 from '../assets/terrain/boss/fulgur-thunderbreak-roost.webp';
import scene2 from '../assets/terrain/boss/cerviel-threefold-sanctum.webp';
import scene3 from '../assets/terrain/boss/mori-penitent-court.webp';
import scene4 from '../assets/terrain/boss/azula-astral-archive.webp';
import scene5 from '../assets/terrain/boss/cherubiel-constellation-vault.webp';
import scene6 from '../assets/terrain/boss/zadkiel-dominion-hall.webp';
import scene7 from '../assets/terrain/boss/astra-silent-cloister.webp';
import cambielGoldenRooftop from '../assets/terrain/boss/cambiel-golden-rooftop.webp';
import scene9 from '../assets/terrain/boss/geonosis-glacier-chapel.webp';
import scene10 from '../assets/terrain/boss/raziel-veiled-scriptorium.webp';
import scene11 from '../assets/terrain/boss/holy-dragon-sunspire-aerie.webp';
import scene12 from '../assets/terrain/boss/vael-thunder-gorge-cloud-floor.webp';
import scene13 from '../assets/terrain/boss/holy-king-crown-basilica.webp';
import frostwatchArena from '../assets/terrain/boss/frostwatch-north-gate.webp';
import dawnfireBasilica from '../assets/terrain/boss/dawnfire-basilica.webp';
import taxiarchArena from '../assets/terrain/boss/mikhael-ruined-citadel.webp';

import slothArena from '../assets/terrain/cave.webp';
import prideArena from '../assets/terrain/royal-court.webp';
import lustArena from '../assets/terrain/monastery.webp';
import gluttonyArena from '../assets/terrain/dungeon.webp';
import highVigilArena from '../assets/terrain/boss/cerviel-threefold-sanctum.webp';
import pilgrimsCrownArena from '../assets/terrain/boss/holy-king-crown-basilica.webp';

export type BossArenaAmbience = 'stone' | 'highland' | 'civic';
export type BossArena = {
  name: string;
  image: string;
  ambience: BossArenaAmbience;
  vanishingX: number;
  horizon: number;
  motion?: 'taxiarch' | 'kemor';
  /** Keep grounded actors on the bottom half of this arena's art. */
  groundPlane?: 'half';
  /** Keep the edge of the flight deck at the center of the visible backdrop. */
  midpointHorizon?: boolean;
};

export const BOSS_ARENAS: Readonly<Partial<Record<string, BossArena>>> = {
  kemor: { name: 'Eclipse Basin', image: kemorArena, ambience: 'stone', vanishingX: 50, horizon: 50, motion: 'kemor', groundPlane: 'half' },
  sloth: { name: 'Basalt Hollows', image: slothArena, ambience: 'stone', vanishingX: 50, horizon: 38 },
  pride: { name: 'Hall of Mirrors', image: prideArena, ambience: 'stone', vanishingX: 50, horizon: 38 },
  lust: { name: 'The Veiled Sanctuary', image: lustArena, ambience: 'stone', vanishingX: 50, horizon: 38 },
  gluttony: { name: 'The Hollow Maw', image: gluttonyArena, ambience: 'stone', vanishingX: 50, horizon: 38 },
  archangelMikhael: { name: PURGATORY_ARENA_TITLE, image: taxiarchArena, ambience: 'stone', vanishingX: 50, horizon: 51, motion: 'taxiarch', groundPlane: 'half' },
  archangelUriel: { name: 'Dawnfire Basilica', image: dawnfireBasilica, ambience: 'stone', vanishingX: 50, horizon: 42 },
  archangelZeruel: { name: 'Twin Eclipse Citadel', image: scene0, ambience: 'stone', vanishingX: 50, horizon: 38 },
  fulgurDragonknight: { name: 'Thunderbreak Roost', image: scene1, ambience: 'highland', vanishingX: 50, horizon: 33 },
  cervielSword: { name: 'Threefold Sanctum', image: scene2, ambience: 'stone', vanishingX: 50, horizon: 37 },
  grandangelApollyon: { name: 'High Vigil', image: highVigilArena, ambience: 'stone', vanishingX: 50, horizon: 37 },
  grandangelSariel: { name: "Pilgrim's Crown", image: pilgrimsCrownArena, ambience: 'stone', vanishingX: 50, horizon: 40 },
  lightLordMori: { name: 'Penitent Court', image: scene3, ambience: 'stone', vanishingX: 50, horizon: 41 },
  mageBorneAzula: { name: 'Astral Archive', image: scene4, ambience: 'stone', vanishingX: 50, horizon: 41 },
  grandangelCherubiel: { name: 'Constellation Vault', image: scene5, ambience: 'highland', vanishingX: 50, horizon: 39 },
  zadkielOfDominations: { name: 'Dominion Hall', image: scene6, ambience: 'civic', vanishingX: 50, horizon: 39 },
  mageBorneAstra: { name: 'Silent Cloister', image: scene7, ambience: 'stone', vanishingX: 50, horizon: 40 },
  grandangelCambiel: { name: 'Gilded Eclipse', image: cambielGoldenRooftop, ambience: 'highland', vanishingX: 50, horizon: 36 },
  grandangelGeonosis: { name: 'Glacier Chapel', image: scene9, ambience: 'highland', vanishingX: 50, horizon: 40 },
  grandangelRaziel: { name: 'Veiled Scriptorium', image: scene10, ambience: 'stone', vanishingX: 50, horizon: 41 },
  holyDragon: { name: 'Sunspire Aerie', image: scene11, ambience: 'highland', vanishingX: 50, horizon: 40 },
  tempestWyrm: { name: 'Thunder Gorge', image: scene12, ambience: 'highland', vanishingX: 50, horizon: 43 },
  heroOfTheNorth: { name: 'Frostwatch North Gate', image: frostwatchArena, ambience: 'highland', vanishingX: 50, horizon: 51 },
  holyKing: { name: 'Crown Basilica', image: scene13, ambience: 'stone', vanishingX: 50, horizon: 40 },
};

const SECRET_ART = import.meta.glob<string>('../assets/terrain/boss/secret/*.webp',
  { eager: true, query: '?url', import: 'default' });

const SECRET_ARENA_META: Readonly<Partial<Record<string, readonly [string, string, BossArenaAmbience, number]>>> = {
  greed: ['Gilded Vault', 'gilded-vault', 'civic', 42],
  sloth: ['Frozen Hall', 'frozen-hall', 'stone', 43],
  envy: ['Heart of the Marsh', 'heart-of-the-marsh', 'highland', 44],
  pride: ['Fallen Chapel', 'fallen-chapel', 'stone', 44],
  gluttony: ['Feast Hall', 'feast-hall', 'stone', 44],
  lust: ['Star Garden', 'star-garden', 'highland', 44],
  previousLordOfWrath: ['The Seventh Seal', 'seventh-seal', 'stone', 44],
};

/** A story detour uses its own arena without replacing the training or older-run arenas. */
export function secretBossArenaOf(id: string): BossArena | undefined {
  const meta = SECRET_ARENA_META[id];
  if (!meta) return BOSS_ARENAS[id];
  const [name, stem, ambience, horizon] = meta;
  const image = SECRET_ART['../assets/terrain/boss/secret/' + stem + '.webp'];
  return image ? { name, image, ambience, horizon, vanishingX: 50 } : BOSS_ARENAS[id];
}

/** One item per arena even when several forms share the same stage. */
export const TRAINING_BOSS_ARENAS = [...new Map(
  Object.values(BOSS_ARENAS).filter((arena): arena is BossArena => arena !== undefined)
    .map(arena => [arena.name, arena] as const)
).values()];

/** Keeps an encounter's arena after its boss falls, until the wave changes. */
export const bossArenaOf = (active: readonly string[], fallen: readonly string[] = []): BossArena | undefined => {
  const arenaId = [...active, ...fallen].find(id => Object.hasOwn(BOSS_ARENAS, id));
  return arenaId === undefined ? undefined : BOSS_ARENAS[arenaId];
};

// --- CITY BOSS ARENAS ---
const CITY_ART = import.meta.glob<string>('../assets/terrain/boss/cities/*.webp',
  { eager: true, query: '?url', import: 'default' });

export function cityBossArenaOf(site: Pick<AreaSite, 'name' | 'cityBoss'>): BossArena | undefined {
  const meta = cityBossArenaMeta(site);
  if (!meta) return undefined;
  const [, , stem, name, ambience, horizon] = meta;
  const image = CITY_ART['../assets/terrain/boss/cities/' + stem + '.webp'];
  if (!image) return undefined;
  return { name, image, ambience, horizon, vanishingX: 50,
    ...(horizon === 50 && { groundPlane: 'half' as const, midpointHorizon: true }) };
}

// --- FIGHT ARENA ---
/** The boss stage a fight plays on, or undefined when it uses its area's own map art. */
export function fightArenaOf(run: RunState, endless?: boolean) {
  const area = run.area;
  const battle = area?.battles[area.battle];
  if (area?.curioAmbush?.duel === 'kemor') return bossArenaOf(['kemor']);
  if (isAmbushFight(area)) return undefined;
  if (endless && battle) return bossArenaOf(battle.waves.at(-1)?.heroIds ?? []);
  if (area && battle?.finish === 'location-boss') {
    const cityArena = cityBossArenaOf(area.site);
    if (cityArena) return cityArena;
  }
  if (area?.site.dragon) return bossArenaOf([area.site.dragon]);
  const isNewCampaign = (run.conquestVersion ?? 0) >= 4;
  const guardian = battle?.finish === 'region-boss' || battle?.finish === 'location-boss' || battle?.finish === 'secret-boss';
  const guardianArena = isNewCampaign && battle?.finish === 'secret-boss' && area?.site.secretBoss
    ? secretBossArenaOf(area.site.secretBoss) : isNewCampaign && guardian ? bossArenaOf(battle?.waves.at(-1)?.heroIds ?? []) : undefined;
  return guardianArena ?? (battle?.waves.some(part => part.heroIds.includes('archangelMikhael')) ? bossArenaOf(['archangelMikhael']) : undefined);
}
