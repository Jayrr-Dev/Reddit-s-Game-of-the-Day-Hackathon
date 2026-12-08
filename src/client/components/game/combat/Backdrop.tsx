// --- BATTLEFIELD TERRAIN ---
import { memo } from 'react';
import { activeRows } from '../../../../shared/game/battlefield';
import { sameMapName } from '../../../../shared/game/routeLocation';
import type { HeroRow } from '../../../../shared/game/types';
import { depthStyle } from '../../../lib/cssVars';
import type { BossArena } from '../../../content/bossArenas';

import scene0 from '../../../assets/terrain/village.webp';
import scene1 from '../../../assets/terrain/kings-road.webp';
import scene2 from '../../../assets/terrain/monastery.webp';
import scene3 from '../../../assets/terrain/castle-gates.webp';
import scene4 from '../../../assets/terrain/royal-court.webp';
import scene5 from '../../../assets/terrain/throne-hall.webp';
import scene6 from '../../../assets/terrain/marsh.webp';
import scene7 from '../../../assets/terrain/forest.webp';
import scene8 from '../../../assets/terrain/mountain-pass.webp';
import aqueduct from '../../../assets/terrain/aqueduct.webp';
import birchGrove from '../../../assets/terrain/birch-grove.webp';
import volcanicPass from '../../../assets/terrain/volcanic-pass.webp';

import elvenForest from '../../../assets/terrain/elven-forest.webp';
import citySquare from '../../../assets/terrain/city-square.webp';
import fallenCity from '../../../assets/terrain/fallen-city.webp';
import ancientRuins from '../../../assets/terrain/ancient-ruins.webp';
import duneSea from '../../../assets/terrain/dune-sea.webp';
import waysideRoad from '../../../assets/terrain/wayside-road.webp';
import mines from '../../../assets/terrain/mines.webp';
import cave from '../../../assets/terrain/cave.webp';
import dungeon from '../../../assets/terrain/dungeon.webp';
import snowfield from '../../../assets/terrain/snowfield.webp';
import frozenLake from '../../../assets/terrain/frozen-lake.webp';
import iceCave from '../../../assets/terrain/ice-cave.webp';
import cathedralNave from '../../../assets/terrain/cathedral-nave.webp';
import dwarfForgeHall from '../../../assets/terrain/dwarf-forge-hall.webp';
import starfallPlateau from '../../../assets/terrain/starfall-plateau.webp';
import dragonRoost from '../../../assets/terrain/dragon-roost.webp';
import oasis from '../../../assets/terrain/oasis.webp';
import desertPalace from '../../../assets/terrain/desert-palace.webp';
import riverBridge from '../../../assets/terrain/river-bridge.webp';
import { MikhaelArenaMotion, MikhaelStormSky, MikhaelStormCharge } from './MikhaelArenaMotion';
import { MikhaelJudgment, RaptureSky } from './MikhaelJudgment';
import { useProgressiveImage } from '../../../hooks/useProgressiveImage';

import './ambushBackdrop.css';

// The campaign atlas order; old or out-of-range saves use the Lowlands grade.
const AMBUSH_PALETTES = ['lowlands', 'glacier', 'wilds', 'threefold', 'escarpment', 'astral', 'dawnfire', 'eclipse', 'summit'] as const;

// Each artwork's vanishing point (x) and the line where walkable ground starts (y),
// in image percentages. y must be the floor line, not a far vista seen through a gate,
// or the back row stands on the wall (Castle Gates was 42 = the vista; 50 = the wall base).
const scenes = [
  [scene0, 52, 32, "Village Green"], [scene1, 49, 31, "King’s Road"], [scene2, 53, 39, "Monastery"],
  [scene3, 53, 50, "Castle Gates"], [scene4, 52, 35, "Royal Court"], [scene5, 50, 30, "Throne Hall"],
  [scene6, 51, 33, "Marsh"], [scene7, 54, 34, "Deep Forest"], [scene8, 51, 39, "Mountain Pass"],
  [aqueduct, 53, 38, "Old Aqueduct"], [birchGrove, 55, 27, "Birch Grove"], [volcanicPass, 51, 34, "Volcanic Pass"],
  [elvenForest, 51, 37, "Elven Forest"], [citySquare, 50, 34, "City Square"], [fallenCity, 50, 37, "Fallen City"],
  [ancientRuins, 50, 28, "Ancient Ruins"], [duneSea, 52, 22, "Dune Sea"], [waysideRoad, 51, 20, "Wayside Road"],
  [riverBridge, 52, 26, "River Bridge"],
  [mines, 52, 32, "Mines"], [cave, 48, 40, "Cave"], [dungeon, 50, 39, "Dungeon"],
  [snowfield, 50, 43, "Snowfield"],
  [frozenLake, 50, 43, "Frozen Lake"],
  [iceCave, 50, 46, "Ice Cave"],
  [cathedralNave, 50, 46, "Cathedral Nave"],
  [dwarfForgeHall, 50, 47, "Dwarf Forge Hall"],
  [starfallPlateau, 50, 44, "Starfall Plateau"],
  [dragonRoost, 50, 46, "Dragon Roost"],
  [oasis, 50, 41, "Oasis"],
  [desertPalace, 50, 43, "Desert Palace"],
] as const;

export const MAP_IMAGES = scenes.map(([image]) => image);
export const MAP_NAMES = scenes.map(([, , , name]) => name);
export const mapNameOf = (index: number) => MAP_NAMES[index % scenes.length] ?? scenes[0][3];
/** The scene index for a map name, or -1 when the map has no scene. */
export const mapIndexOf = (name: string | undefined) => name === undefined ? -1 : MAP_NAMES.findIndex(known => sameMapName(known, name));

export type BattleTerrain = Readonly<{ name: string; image: string; vanishingX: number; horizon: number }>;
export function battlefieldTerrainOf(name: string | undefined): BattleTerrain | undefined {
  const entry = scenes[mapIndexOf(name)];
  return entry && { name: entry[3], image: entry[0], vanishingX: entry[1], horizon: entry[2] };
}

/** Start practice in the elven forest so the new maps can be tested together. */
export const PRACTICE_TERRAIN_START = scenes.findIndex(([image]) => image === elvenForest);

// --- TERRAIN BLUR ---
// Depth-of-field: soften distant scenery a touch so units stand out, never the
// near ground. One table so the whole backdrop's softness is tuned in one place
// (lowered 2026-11-26 so the background reads clearer).
const TERRAIN_BLUR_PX = { sky: 0.6, horizon: 0.35, back: 0.15, front: 0 } as const satisfies Record<HeroRow | 'sky', number>;

/** CSS filter for one terrain layer; 0 px skips the filter entirely. */
const terrainBlur = (layer: keyof typeof TERRAIN_BLUR_PX): string =>
  TERRAIN_BLUR_PX[layer] > 0 ? `blur(${TERRAIN_BLUR_PX[layer]}px)` : 'none';

type BackdropProps = {
  terrainIndex: number;
  ambushRegion?: number | undefined;
  bossArena?: BossArena | undefined;
  cityBackdrop?: BattleTerrain | undefined;
  depths: Record<HeroRow, number>;
  hasHorizon: boolean;
  skyChargeBeat?: -1 | 0 | 1 | 2 | undefined;
  skyTorn?: boolean | undefined;
  judgmentBeat?: number | undefined;
  judgmentClosing?: boolean | undefined;
};

/** Feather each stretch of ground into the one behind it as the camera moves. */
export const Backdrop = memo(function Backdrop({ terrainIndex, ambushRegion, bossArena, cityBackdrop, depths, hasHorizon, skyChargeBeat, skyTorn, judgmentBeat, judgmentClosing }: BackdropProps) {
  const featuredTerrain = bossArena ?? cityBackdrop;
  const [scene, vanishingX, horizon] = featuredTerrain
    ? [featuredTerrain.image, featuredTerrain.vanishingX, featuredTerrain.horizon]
    : scenes[terrainIndex % scenes.length] ?? scenes[0];
  const night = ambushRegion === undefined ? undefined : AMBUSH_PALETTES[ambushRegion] ?? 'lowlands';
  const rows = activeRows();
  const groundStarts: Record<HeroRow, number> = {
    horizon: 18,
    back: hasHorizon ? 37 : 23,
    front: hasHorizon ? 67 : 57,
  };
  const sceneImage = useProgressiveImage(scene);
  const backgroundImage = `url("${sceneImage.src}")`;
  /** Placeholder blur while the scene loads, then the layer's depth blur (CSS eases between them). */
  const layerFilter = (layer: keyof typeof TERRAIN_BLUR_PX): string =>
    sceneImage.isPlaceholder ? 'blur(var(--image-placeholder-blur))' : terrainBlur(layer);
  const litFilter = (layer: keyof typeof TERRAIN_BLUR_PX): string => {
    const blur = layerFilter(layer);
    if (!night) return blur;
    return `${blur === 'none' ? '' : blur + ' '}brightness(var(--night-exposure, .8)) saturate(var(--night-saturation, .8))`;
  };
  // Bottom-align the image so its recorded horizon lands at 20% of the frame.
  // The Taxiarch's framing keeps the hovering witnesses in view on phones.
  const terrainStyle = bossArena?.motion === 'taxiarch'
    ? { backgroundImage, backgroundPosition: 'center top', backgroundSize: '112% 100%' }
    : bossArena?.midpointHorizon
      ? { backgroundImage, backgroundPosition: 'center center', backgroundSize: '120% 100%' }
      : { backgroundImage, backgroundPositionX: `${(1.2 * vanishingX - 50) / 0.2}%`, backgroundSize: `120% ${8000 / (100 - horizon)}%`, backgroundPositionY: 'bottom' };
  const groundMaskStart = (row: HeroRow) => bossArena?.motion === 'taxiarch' ? Math.max(43, groundStarts[row]) : groundStarts[row];
  const layer = 'parallax-layer pointer-events-none absolute -inset-x-8 inset-y-0 ';
  return (
    <div aria-hidden="true" data-boss-arena={bossArena?.name} data-ambush-region={night} className="rapture-framing pointer-events-none absolute inset-0 overflow-hidden">
      <div className={layer} style={{ ...depthStyle(0.12), ...terrainStyle, filter: litFilter('sky') }} />
      {!skyTorn && bossArena?.motion === 'taxiarch' && <MikhaelStormSky />}
      {(skyTorn || bossArena?.motion === 'taxiarch') && <RaptureSky open={!!skyTorn} />}
      {[...rows].reverse().map((row) => (
        <div key={row} data-taxiarch-layer={bossArena?.motion === 'taxiarch' ? 'static-foreground' : undefined} className={layer} style={{
          ...depthStyle(depths[row]),
          ...terrainStyle,
          filter: litFilter(row),
          maskImage: `linear-gradient(transparent ${groundMaskStart(row)}%, black ${groundMaskStart(row) + 9}%)`,
        }} />
      ))}
      {night && <div className="ambush-moonlight" />}
      {!skyTorn && bossArena?.motion === 'taxiarch' && <MikhaelArenaMotion />}
      {judgmentBeat !== undefined && <MikhaelJudgment beat={judgmentBeat} closing={!!judgmentClosing} />}
      {skyChargeBeat !== undefined && <MikhaelStormCharge key={skyChargeBeat} beat={skyChargeBeat} />}
    </div>
  );
});
