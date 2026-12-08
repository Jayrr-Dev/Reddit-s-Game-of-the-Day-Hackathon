import type { FeaturedDecksetId } from '../../shared/game/decksetCatalog';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getVolume, playHammerBurst, subscribeVolume } from './gameAudio';
import { readAudioAsset } from './apiClient';
import type { MAP_NAMES } from '../components/game/combat/Backdrop';
import type { BossArenaAmbience } from '../content/bossArenas';
import type { StarterName } from '../../shared/game/starters';
import { getHero, type HeroId } from '../../shared/game/heroes';
import { BOSS_BATTLE_MUSIC, bossBattleMusicOf } from './bossBattleMusic';

import wild from '../assets/audio/ambience-wild.ogg';
import civic from '../assets/audio/ambience-civic.ogg';
import stone from '../assets/audio/ambience-stone.ogg';
import shopHearth from '../assets/audio/ambience-metatron-shop.ogg';
import water from '../assets/audio/ambience-water.ogg';
import highland from '../assets/audio/ambience-highland.ogg';
import fire from '../assets/audio/ambience-fire-soft.ogg';
import campfireCrickets from '../assets/audio/ambience-campfire-crickets.ogg';
import titleBurningBush from '../assets/audio/ambience-title-burning-bush.ogg';
import forgeFire from '../assets/audio/eleven-ambience/gar-fireforge-fire.ogg';
import waysideInnScore from '../assets/audio/eleven-ambience/wayside-inn-score.ogg';
import waysideInnCrowd from '../assets/audio/eleven-ambience/wayside-inn-crowd.ogg';
import wander from '../assets/audio/score-wander.ogg';
import home from '../assets/audio/score-home.ogg';
import gatewayOfSouls from '../assets/audio/score-gateway-of-souls.ogg';
import undertow from '../assets/audio/score-undertow.ogg';
import battleOrchestral from '../assets/audio/score-battle-orchestral.ogg';
import boss from '../assets/audio/boss-army-of-minotaur.ogg';
import raptureSealLoop from '../assets/audio/mikhael-rapture-circle-loop.ogg';
import villageGreenScore from '../assets/audio/score-map-village-green.ogg';
import kingsRoadScore from '../assets/audio/score-map-kings-road.ogg';
import monasteryScore from '../assets/audio/score-map-monastery.ogg';
import castleGatesScore from '../assets/audio/score-map-castle-gates.ogg';
import royalCourtScore from '../assets/audio/score-map-royal-court.ogg';
import throneHallScore from '../assets/audio/score-map-throne-hall.ogg';
import marshScore from '../assets/audio/score-map-marsh.ogg';
import deepForestScore from '../assets/audio/score-map-deep-forest.ogg';
import mountainPassScore from '../assets/audio/score-map-mountain-pass.ogg';
import oldAqueductScore from '../assets/audio/score-map-old-aqueduct.ogg';
import birchGroveScore from '../assets/audio/score-map-birch-grove.ogg';
import volcanicPassScore from '../assets/audio/score-map-volcanic-pass.ogg';
import elvenForestScore from '../assets/audio/score-map-elven-forest.ogg';
import citySquareScore from '../assets/audio/score-map-city-square.ogg';
import ancientRuinsScore from '../assets/audio/score-map-ancient-ruins.ogg';
import duneSeaScore from '../assets/audio/score-map-dune-sea.ogg';
import waysideRoadScore from '../assets/audio/score-map-wayside-road.ogg';
import riverBridgeScore from '../assets/audio/score-map-river-bridge.ogg';
import minesScore from '../assets/audio/score-map-mines.ogg';
import caveScore from '../assets/audio/score-map-cave.ogg';
import dungeonScore from '../assets/audio/score-map-dungeon.ogg';
import greedTheme from '../assets/audio/score-greed-theme.ogg';
import envyTheme from '../assets/audio/score-envy-theme.ogg';
import prideTheme from '../assets/audio/score-pride-theme.ogg';
import lustTheme from '../assets/audio/score-lust-theme.ogg';
import wrathTheme from '../assets/audio/score-wrath-theme.ogg';
import gluttonyTheme from '../assets/audio/score-gluttony-theme.ogg';
import slothTheme from '../assets/audio/score-sloth-theme.ogg';

export type MapAudioOptions = {
  mapId: string;
  active: boolean;
  bossActive: boolean;
  /** Actual boss identity, never inferred from the selected arena. */
  bossMusicId?: HeroId | undefined;
  bossAmbience?: BossArenaAmbience | undefined;
  alternateBattle?: boolean;
  respiteActive?: boolean;
  musicOverride?: string | undefined;
  ambienceOverride?: string | undefined;
  /** Retains the score across views of the same multi-wave battle. */
  musicContinuity?: BattleMusicContinuity | undefined;
  musicVolume: number;
  sfxVolume: number;
  /** Let scene layers trail briefly into the next screen instead of cutting off. */
  fadeOnExit?: boolean;
  raptureSealActive?: boolean;
  whiteoutActive?: boolean;
  /** Extra gain on the music and ambience layers for one scene (2 = twice as loud). Beds have headroom for 2. */
  sceneGain?: number;
};

export const STARTER_THEMES = {
  Warrior: 'Castle Gates',
  Mage: 'Volcanic Pass',
  Hexer: 'Deep Forest',
  Archer: 'King’s Road',
} satisfies Record<StarterName, (typeof MAP_NAMES)[number]>;

/** Draft music per deckset (Sam, 2026-12-08: "a theme for every deck"); unlisted decksets play Birch Grove. */
export const DECKSET_THEMES: Partial<Record<FeaturedDecksetId, (typeof MAP_NAMES)[number]>> = {
  meleeSet: 'Castle Gates', lightningSet: 'Mountain Pass', fireSet: 'Volcanic Pass', healingSet: 'Elven Forest',
  bluntSet: 'Throne Hall', magicSet: 'Ancient Ruins', cursedSet: 'Deep Forest',
};

const bossAmbiences: Record<BossArenaAmbience, string> = { stone, highland, civic };

const scenes: Record<string, readonly [ambience: string, score: string]> = {
  Home: [wild, home],
  'Gateway of Souls': [shopHearth, gatewayOfSouls],
  'Wayside Inn': [waysideInnCrowd, waysideInnScore],
  'Village Green': [wild, villageGreenScore],
  "King’s Road": [highland, kingsRoadScore],
  Monastery: [stone, monasteryScore],
  'Castle Gates': [highland, castleGatesScore],
  'Royal Court': [civic, royalCourtScore],
  'Throne Hall': [stone, throneHallScore],
  Marsh: [water, marshScore],
  'Deep Forest': [wild, deepForestScore],
  'Mountain Pass': [highland, mountainPassScore],
  'Old Aqueduct': [water, oldAqueductScore],
  'Birch Grove': [wild, birchGroveScore],
  'Volcanic Pass': [fire, volcanicPassScore],
  'Elven Forest': [wild, elvenForestScore],
  'City Square': [civic, citySquareScore],
  'Fallen City': [highland, undertow],
  'Ancient Ruins': [stone, ancientRuinsScore],
  'Dune Sea': [highland, duneSeaScore],
  'Wayside Road': [wild, waysideRoadScore],
  'River Bridge': [water, riverBridgeScore],
  Mines: [stone, minesScore],
  Cave: [water, caveScore],
  Dungeon: [stone, dungeonScore],
  "Snowfield": [highland, mountainPassScore],
  "Frozen Lake": [highland, birchGroveScore],
  "Ice Cave": [water, caveScore],
  "Cathedral Nave": [stone, monasteryScore],
  "Dwarf Forge Hall": [fire, minesScore],
  "Starfall Plateau": [highland, ancientRuinsScore],
  "Dragon Roost": [highland, volcanicPassScore],
  "Oasis": [water, duneSeaScore],
  "Desert Palace": [civic, royalCourtScore],
} satisfies Record<(typeof MAP_NAMES)[number] | "Home" | "Gateway of Souls" | "Wayside Inn", readonly [ambience: string, score: string]>;

const generatedExplorationTracks = import.meta.glob<string>('../assets/audio/eleven-ambience/map-*.ogg', {
  eager: true, query: '?url', import: 'default',
});
function explorationTrackOf(mapId: string): string | undefined {
  const slug = mapId.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-');
  return generatedExplorationTracks['../assets/audio/eleven-ambience/map-' + slug + '.ogg'];
}

function namedExplorationTrack(mapId: string, name: string) {
  const url = explorationTrackOf(mapId);
  return url ? [{ name, url }] : [];
}

// Resolve URLs without fetching audio until the encounter (or an explicit preview).
const bossTrackAssets = import.meta.glob<string>('../assets/audio/boss/*.ogg', {
  eager: true, query: '?url', import: 'default',
});
const bossTrackUrl = (stem: string) => bossTrackAssets['../assets/audio/boss/' + stem + '.ogg'];
function bossTrackOf(id: HeroId | undefined): string {
  const music = bossBattleMusicOf(id);
  return (music && bossTrackUrl(music.stem)) ?? boss;
}

// --- SOUND LIBRARY: MUSIC AND AMBIENCE ---
/** One named loop the Sounds tab can preview. */
export type AudioTrack = { name: string; url: string };

/** Every music loop the game plays, scene themes first, battle and boss last. */
export const MUSIC_TRACKS: readonly AudioTrack[] = [
  ...Object.entries(scenes).map(([name, [, url]]) => ({ name, url })),
  ...Object.keys(scenes).flatMap(name => {
    const url = explorationTrackOf(name);
    return url ? [{ name: name + ' (exploration)', url }] : [];
  }),
  ...namedExplorationTrack('Fiery Corruption', 'The Ember Beneath (Corruption)'),
  { name: 'Wandering', url: wander },
  { name: 'Battle (orchestral)', url: battleOrchestral },
  { name: 'Boss: Army of Minotaur', url: boss },
  ...(Object.entries(BOSS_BATTLE_MUSIC) as [HeroId, NonNullable<ReturnType<typeof bossBattleMusicOf>>][]).flatMap(([id, cue]) => {
    const url = bossTrackUrl(cue.stem);
    return url ? [{ name: getHero(id).name + ': ' + cue.title, url }] : [];
  }),
];

/** Every ambience bed, one row per sound file. */
export const AMBIENCE_TRACKS: readonly AudioTrack[] = Object.entries({ 'Wayside Inn crowd': waysideInnCrowd, 'Gar Fireforge fire': forgeFire, 'campfire crickets': campfireCrickets, 'title burning bush': titleBurningBush, wild, civic, stone, water, highland, fire, 'shop hearth': shopHearth })
  .map(([name, url]) => ({ name: name[0]?.toUpperCase() + name.slice(1), url }));

type Playing = { url: string; source: AudioBufferSourceNode; gain: GainNode; targetLevel: number };
type Layer = { fading: Set<Playing>; playing?: Playing | undefined; pending?: { url: string } | undefined };
type BattleMusicContinuity = { layer: Layer };
const musicLeases = new WeakMap<BattleMusicContinuity, { owner: symbol; readLevel: () => number }>();

/** Music belongs to a battle, even when a new wave resets and remounts its UI. */
export const createBattleMusicContinuity = (): BattleMusicContinuity => ({ layer: { fading: new Set() } });

// Decoded music is much larger than its .ogg. Keep only recent scenes in memory.
const MAX_CACHED_AUDIO_BUFFERS = 8;
const buffers = new Map<string, Promise<AudioBuffer>>();
const gestureListeners = new Set<() => void>();
let context: AudioContext | undefined;

// Capture the click/key that enters a battle even before React mounts its view.
function unlock(event: Event) {
  if (!event.isTrusted || document.hidden) return;
  if (!context && window.AudioContext) context = new AudioContext();
  if (context && context.state !== 'running') void context.resume().catch(() => {});
  gestureListeners.forEach((sync) => sync());
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerup', unlock, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('click', unlock, true);
}

function decode(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const existing = buffers.get(url);
  if (existing) {
    buffers.delete(url);
    buffers.set(url, existing);
    return existing;
  }
  const promise = readAudioAsset(url).then((bytes) => ctx.decodeAudioData(bytes)).catch((error: unknown) => {
    if (buffers.get(url) === promise) buffers.delete(url);
    throw error;
  });
  buffers.set(url, promise);
  if (buffers.size > MAX_CACHED_AUDIO_BUFFERS) {
    const oldest = buffers.keys().next().value;
    if (oldest !== undefined) buffers.delete(oldest);
  }
  return promise;
}

const CROSSFADE_SECONDS = 0.9;

function dispose(track: Playing) {
  track.source.disconnect();
  track.gain.disconnect();
}

function stop(layer: Layer) {
  layer.pending = undefined;
  if (layer.playing) {
    layer.playing.source.stop();
    dispose(layer.playing);
    layer.playing = undefined;
  }
  for (const track of layer.fading) {
    track.source.stop();
    dispose(track);
  }
  layer.fading.clear();
}

function setLevel(track: Playing, level: number, ctx: AudioContext, fade = 0.09) {
  if (track.targetLevel === level) return;
  track.targetLevel = level;
  const gain = track.gain.gain;
  gain.setTargetAtTime(level, ctx.currentTime, fade);
}

function fadeOut(layer: Layer, ctx: AudioContext, track: Playing, seconds: number, fade = seconds / 4) {
  layer.fading.add(track);
  track.source.onended = () => {
    layer.fading.delete(track);
    dispose(track);
  };
  setLevel(track, 0, ctx, fade);
  track.source.stop(ctx.currentTime + seconds);
}

function syncLayer(layer: Layer, url: string, level: number, currentLevel: () => number, releaseSeconds = 0) {
  const ctx = context;
  if (!level || !ctx) {
    layer.pending = undefined;
    if (ctx && releaseSeconds > 0) {
      if (layer.playing) fadeOut(layer, ctx, layer.playing, releaseSeconds);
      layer.playing = undefined;
    } else stop(layer);
    return;
  }
  if (layer.playing?.url === url) {
    layer.pending = undefined;
    setLevel(layer.playing, level, ctx);
    return;
  }
  if (layer.pending?.url === url) return;
  const pending = { url };
  layer.pending = pending;
  void decode(ctx, url).then((buffer) => {
    if (layer.pending !== pending) return;
    layer.pending = undefined;
    const latest = currentLevel();
    if (!latest || document.hidden) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(ctx.destination);
    const track = { url, source, gain, targetLevel: 0 };
    source.start();
    const previous = layer.playing;
    layer.playing = track;
    if (previous) {
      // Keep the old loop playing until the replacement has decoded.
      const fade = CROSSFADE_SECONDS / 4;
      fadeOut(layer, ctx, previous, CROSSFADE_SECONDS + 0.25, fade);
      setLevel(track, latest, ctx, fade);
    } else {
      setLevel(track, latest, ctx);
    }
  }).catch(() => {
    if (layer.pending === pending) layer.pending = undefined;
  });
}

const volume = (value: number) => Math.max(0, Math.min(1, value)) ** 2;

/** Atlas surfaces borrow the existing SFX loops, not the combat score. */
export function useAtlasAmbience(mapId: string, active = true, sceneGain = 1) {
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  useMapAudio({ mapId, active, bossActive: false, musicVolume: 0, sfxVolume: sfxVolume / 100, sceneGain });
}

/** Newly scored areas use a quiet music bed; old maps retain their existing ambience. */
export function useLocalAreaAudio(mapId: string, active = true, scoreMapId = mapId) {
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  const musicOverride = explorationTrackOf(scoreMapId) ?? explorationTrackOf(mapId);
  useMapAudio({ mapId, active, bossActive: false, musicOverride, musicVolume: musicOverride ? musicVolume * .8 / 100 : 0, sfxVolume: sfxVolume / 100 });
}

// SIN THEMES: a sin with its own song plays it in every scene where you meet them
// (lair, Hell gift, shop, bargain). Files are pre-mixed to sit at our score level
// (Greed 12, Pride 13, Wrath 14, Gluttony 12 and Sloth 9 dB down, Lust 4 dB up from the source). mapId picks the ambience bed under it.
const SIN_THEMES: Readonly<Record<string, { score: string; mapId: string }>> = {
  greed: { score: greedTheme, mapId: 'Royal Court' },
  envy: { score: envyTheme, mapId: 'Marsh' },
  pride: { score: prideTheme, mapId: 'Monastery' },
  lust: { score: lustTheme, mapId: 'Ancient Ruins' },
  wrath: { score: wrathTheme, mapId: 'Home' },
  gluttony: { score: gluttonyTheme, mapId: 'Mines' },
  sloth: { score: slothTheme, mapId: 'Ancient Ruins' },
};

/** The Pride theme's file, for the Daily ready screen (Sam, 2026-12-08). */
export const PRIDE_THEME_URL = prideTheme;

/** Whether this sin has a theme song of their own. */
export const hasSinTheme = (sin: string | undefined) => sin !== undefined && sin in SIN_THEMES;

/** Play the sin's theme song while active; silent for sins without one. */
export function useSinTheme(sin: string | undefined, active: boolean, sceneGain = 1) {
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  const theme = sin === undefined ? undefined : SIN_THEMES[sin];
  useMapAudio({ mapId: theme?.mapId ?? 'Home', active: active && theme !== undefined, bossActive: false,
    musicOverride: theme?.score, musicVolume: musicVolume / 100, sfxVolume: sfxVolume * .6 / 100, sceneGain });
}

/** Rest-site layers use the player's separate Music and SFX sliders. */
export function useWaysideInnAudio(active: boolean) {
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  useMapAudio({ mapId: 'Wayside Inn', active, bossActive: false, musicVolume: musicVolume / 100, sfxVolume: sfxVolume * .72 / 100 });
}

/** The title screen's ambient bed (Sam's burning-bush sound), pre-mixed to the -39 LUFS of the other beds. */
export const TITLE_AMBIENCE = titleBurningBush;

/** Faint night insects looping under the roadside campfire; no score. */
export function useCampfireAudio(active: boolean) {
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  useMapAudio({ mapId: 'Home', active, bossActive: false, ambienceOverride: campfireCrickets, musicVolume: 0, sfxVolume: sfxVolume / 100, fadeOnExit: true });
}

// --- BLACKSMITH HAMMERING ---
/** Quiet pause between bursts, so the smith works now and then rather than nonstop. */
const HAMMER_GAP_MIN_MS = 3500;
const HAMMER_GAP_SPREAD_MS = 6500;

/** While active, play a random hammering burst after a random pause, again and again. */
function useForgeHammering(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let timer: number;
    const strikeLater = () => {
      timer = window.setTimeout(() => {
        playHammerBurst();
        strikeLater();
      }, HAMMER_GAP_MIN_MS + Math.random() * HAMMER_GAP_SPREAD_MS);
    };
    strikeLater();
    return () => window.clearTimeout(timer);
  }, [active]);
}

/** One quiet mix across the blacksmith's entrance, wares, and imbue screens. */
export function useBlacksmithForgeAudio(active: boolean) {
  useForgeHammering(active);
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  useMapAudio({
    mapId: 'Dwarf Forge Hall', active, bossActive: false,
    musicOverride: explorationTrackOf('Dwarf Forge Hall'), ambienceOverride: forgeFire,
    musicVolume: musicVolume * 0.72 / 100, sfxVolume: sfxVolume * 0.68 / 100,
    fadeOnExit: true,
  });
}

export function useMapAudio(options: MapAudioOptions) {
  const { musicContinuity, fadeOnExit } = options;
  const { mapId, active, bossActive, bossMusicId, bossAmbience, alternateBattle = false, respiteActive = false, musicOverride, ambienceOverride, musicVolume, sfxVolume, raptureSealActive = false, whiteoutActive = false, sceneGain = 1 } = options;
  const latest = useRef(options);
  const layers = useRef<{ ambience: Layer; music: Layer; seal: Layer; blizzard: Layer }>({
    ambience: { fading: new Set() }, music: { fading: new Set() }, seal: { fading: new Set() }, blizzard: { fading: new Set() },
  });
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    const { ambience, music: localMusic, seal, blizzard } = layers.current;
    const music = musicContinuity?.layer ?? localMusic;
    const owner = Symbol();
    const blizzardLevel = () => latest.current.active && latest.current.whiteoutActive && !document.hidden
      ? volume(latest.current.sfxVolume) * 0.68 : 0;
    const sealLevel = () => latest.current.active && latest.current.raptureSealActive && !document.hidden
      ? volume(latest.current.sfxVolume) * 0.75 : 0;
    const level = (channel: 'ambience' | 'music') => {
      const opts = latest.current;
      if (!opts.active || document.hidden) return 0;
      const gain = opts.sceneGain ?? 1;
      return gain * (channel === 'music'
        ? volume(opts.musicVolume) * (opts.respiteActive ? 0.44 : opts.bossActive ? 1 : 0.65)
        : volume(opts.sfxVolume) * (opts.bossActive ? 0.34 : 0.5) * (opts.whiteoutActive ? 0.28 : 1));
    };
    if (musicContinuity) musicLeases.set(musicContinuity, { owner, readLevel: () => level('music') });
    const readMusicLevel = () => musicContinuity ? musicLeases.get(musicContinuity)?.readLevel() ?? 0 : level('music');
    const sync = () => {
      const opts = latest.current;
      const [mapAmbience, mapScore] = scenes[opts.mapId] ?? [wild, wander];
      const ambienceUrl = opts.bossAmbience ? bossAmbiences[opts.bossAmbience] : opts.ambienceOverride ?? mapAmbience;
      syncLayer(ambience, ambienceUrl, level('ambience'), () => level('ambience'));
      // Mikhael and unmapped encounters keep the original boss theme.
      const battleScore = opts.bossActive ? bossTrackOf(opts.bossMusicId) : opts.musicOverride ?? (opts.alternateBattle ? battleOrchestral : mapScore);
      const score = opts.respiteActive
        ? musicContinuity ? music.playing?.url ?? battleScore : wander
        : battleScore;
      syncLayer(music, score, readMusicLevel(), readMusicLevel);
      syncLayer(seal, raptureSealLoop, sealLevel(), sealLevel, 0.22);
      syncLayer(blizzard, highland, blizzardLevel(), blizzardLevel, 0.7);
    };
    syncRef.current = sync;
    gestureListeners.add(sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      document.removeEventListener('visibilitychange', sync);
      gestureListeners.delete(sync);
      syncRef.current = () => {};
      const release = (layer: Layer) => {
        const playing = layer.playing;
        if (!fadeOnExit || !context || document.hidden || !playing) {
          stop(layer);
          return;
        }
        layer.playing = undefined;
        layer.pending = undefined;
        fadeOut(layer, context, playing, 0.32, 0.08);
      };
      release(ambience);
      if (!musicContinuity) release(music);
      else queueMicrotask(() => {
        // Passive unmount and mount share one commit. Only a true exit still owns this lease.
        if (musicLeases.get(musicContinuity)?.owner !== owner) return;
        musicLeases.delete(musicContinuity);
        stop(music);
      });
      stop(seal);
      stop(blizzard);
    };
  }, [musicContinuity, fadeOnExit]);

  useEffect(() => {
    latest.current = { mapId, active, bossActive, bossMusicId, bossAmbience, alternateBattle, respiteActive, musicOverride, ambienceOverride, musicVolume, sfxVolume, raptureSealActive, whiteoutActive, sceneGain };
    syncRef.current();
  }, [mapId, active, bossActive, bossMusicId, bossAmbience, alternateBattle, respiteActive, musicOverride, ambienceOverride, musicVolume, sfxVolume, raptureSealActive, whiteoutActive, sceneGain]);
}
