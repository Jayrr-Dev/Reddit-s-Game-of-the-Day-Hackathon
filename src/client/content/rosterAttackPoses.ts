import type { HeroId } from '../../shared/game/heroes';

type Clip = {
  pose: string;
  width: number;
  height: number;
  frames: readonly number[];
  cells?: readonly number[];
  columns?: number;
  /** Explicit grid rows when the playback revisits an authored cel. */
  rows?: number;
  impactFrame?: number;
  span?: number;
  /** Actual move names, not broad action styles, so a shove never fires a projectile. */
  moves: readonly string[];
};

const atlases = import.meta.glob([
  '../assets/heroes/roster-attack-poses/*.webp',
  '!../assets/heroes/roster-attack-poses/*-flow-poses.webp',
], {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

// Columns describe idle, anticipation, impact, and recovery.
const FOUR = [0, 0.22, 0.57, 0.82];
const FLOW_FRAMES = Array.from({ length: 16 }, (_, index) => index / 16);
const CLIPS: Readonly<Record<string, Clip>> = {
  // Two distinct timed swings from the approved cels, with a reset between contacts.
  gildedHalberdier: { pose: 'gilded-halberdier', width: 420, height: 420, columns: 4, rows: 1,
    frames: [0, .14, .34, .49, .66, .83], cells: [0, 1, 2, 1, 2, 3], impactFrame: 4, moves: ['Halberd Sweep'] },
  gildedArbalist: { pose: 'gilded-arbalist', width: 440, height: 440, frames: FOUR, moves: ['Heavy Bolt'] },
  ragnaFrostmantle: { pose: 'ragna-frostmantle', width: 420, height: 420, frames: FOUR, moves: ['Rime Cleave'] },
  frostTrebuchet: { pose: 'frost-trebuchet', width: 512, height: 512, frames: FOUR, moves: ['Winch'] },
  // The pod travels separately toward the player; skip the baked-in traveling cels.
  thornpodBombard: { pose: 'thornpod-bombard', width: 480, height: 480, columns: 5,
    frames: [0, 0.22, 0.57], cells: [0, 1, 4], moves: ['Thornpod Volley'] },
  vesperThreeBells: { pose: 'vesper-three-bells', width: 440, height: 449, frames: FOUR, moves: ['First Bell', 'Second Bell', 'Third Bell'] },
  hymnEngine: { pose: 'hymn-engine', width: 512, height: 512, frames: FOUR, moves: ['Hymn Blast'] },
  hildeBrassbeard: { pose: 'hilde-brassbeard', width: 440, height: 449, frames: FOUR, moves: ['Mark the Range'] },
  orreryKeeperAldric: { pose: 'orrery-keeper-aldric', width: 440, height: 449, frames: FOUR, moves: ['Conjunction'] },
  starfallLens: { pose: 'starfall-lens', width: 512, height: 512, frames: FOUR, moves: ['Focus'] },
  sunCaptainAzhar: { pose: 'sun-captain-azhar', width: 480, height: 480, frames: FOUR, moves: ['Noon Charge'] },
  sunMirror: { pose: 'sun-mirror', width: 512, height: 512, frames: FOUR, moves: ['Gather Light'] },
  eclipseMarshalDaerys: { pose: 'eclipse-marshal-daerys', width: 480, height: 480, frames: FOUR, moves: ['Total Eclipse'] },
  dragonfireSiphon: { pose: 'dragonfire-siphon', width: 512, height: 512, frames: FOUR, moves: ['Stoke the Bellows'] },
  judgmentEngine: { pose: 'judgment-engine', width: 512, height: 512, frames: FOUR, moves: ['Halo Charge'] },
};

type RuntimeClip = Clip & { src: string; fallback?: RuntimeClip };

// Flow must never re-draw a face, weapon, wing or wheel. Only the authored
// glow cores in these effect-only atlases are blended across otherwise exact poses.
const GLOW_ONLY = new Set(['frostTrebuchet', 'starfallLens', 'sunMirror', 'dragonfireSiphon']);
const BY_ID = new Map<string, RuntimeClip>();
for (const [id, clip] of Object.entries(CLIPS)) {
  const originalSrc = atlases[`../assets/heroes/roster-attack-poses/${clip.pose}-attack-poses.webp`];
  const fallback = originalSrc ? { ...clip, src: originalSrc } : undefined;
  const smooth = GLOW_ONLY.has(id) ? atlases[`../assets/heroes/roster-attack-poses/${clip.pose}-glow-poses.webp`] : undefined;
  if (smooth) BY_ID.set(id, {
    ...clip,
    src: smooth,
    columns: 4,
    frames: FLOW_FRAMES,
    impactFrame: clip.frames.length === 5 ? 8 : 9,
    ...(fallback && { fallback }),
  });
  else if (fallback) BY_ID.set(id, fallback);
}

/** Return the stable clip reference, so unrelated combat rerenders don't restart it. */
export const rosterPosesOf = (id: HeroId) => BY_ID.get(id);

// Payoff clips have separately drawn anticipation, impact and recovery keys.
// A 2×2 sheet holds only the crisp, original poses; no whole-body blending.
const PAYOFFS = {
  holt: ['holt-break-the-line', 'Break the Line', 384, 384],
  lysa: ['lysa-marked-volley', 'Marked Volley', 384, 384],
  ivoryWerewolf: ['ivory-werewolf-blood-hunt', 'Blood Hunt', 384, 384],
  wolfCentaur: ['wolf-centaur-pack-ambush', 'Pack Ambush', 384, 384],
  apollyonSeraph: ['apollyon-sixfold-verdict', 'Sixfold Verdict', 384, 384],
  frostTrebuchet: ['frost-trebuchet-glacier-stone', 'Glacier Stone', 512, 512],
  starfallLens: ['starfall-lens-starbeam', 'Starbeam', 512, 512],
  sunMirror: ['sun-mirror-solar-lance', 'Solar Lance', 512, 512],
  dragonfireSiphon: ['dragonfire-siphon-dragonbreath', 'Dragonbreath', 512, 512],
  judgmentEngine: ['judgment-engine-spear-of-heaven', 'Spear of Heaven', 512, 512],
  hildeBrassbeard: ['hilde-brassbeard-powder-keg', 'Powder Keg', 440, 449],
  ballista: ['ballista-skewer', 'Pinning Bolt', 480, 393, 1.5],
  dwarfCannon: ['dwarf-cannon-broadside', 'Cannon Fire', 525, 480],
} as const;

const TRAVEL_PAYOFFS: Partial<Record<HeroId, Pick<Clip, 'columns' | 'frames' | 'cells' | 'impactFrame'>>> = {
  holt: { columns: 4, frames: [0, .22, .49, .57, .82], cells: [0, 1, 4, 2, 3], impactFrame: 3 },
  lysa: { columns: 4, frames: [0, .22, .57, .75, .82], cells: [0, 1, 2, 4, 3], impactFrame: 2 },
};

// Unlike the two-hit sweep, the hook and guard use their own drawn actions.
const HALBERDIER_TRACKS = [
  { pose: 'gilded-halberdier-hook-and-haul', move: 'Hook and Haul', timing: [0, .16, .48, .78] },
  { pose: 'gilded-halberdier-set-the-line', move: 'Set the Line', timing: [0, .14, .35, .88] },
] as const;
export const GILDED_HALBERDIER_POSES: readonly RuntimeClip[] = HALBERDIER_TRACKS.flatMap(({ pose, move, timing }) => {
  const src = atlases[`../assets/heroes/roster-attack-poses/${pose}-poses.webp`];
  return src ? [{ pose, moves: [move], src, frames: timing, width: 640, height: 420, columns: 2, impactFrame: 2, span: 640 / 420 }] : [];
});

const BY_PAYOFF = new Map<string, RuntimeClip>();
for (const [id, [pose, move, width, height, span]] of Object.entries(PAYOFFS)) {
  const src = atlases[`../assets/heroes/roster-attack-poses/${pose}-poses.webp`];
  if (src) BY_PAYOFF.set(id, {
    pose, moves: [move], width, height, src, frames: FOUR, columns: 2, impactFrame: 2,
    ...TRAVEL_PAYOFFS[id as HeroId],
    ...(span === undefined ? {} : { span }),
  });
}

/** New payoff art takes precedence; an absent atlas leaves the old keyed pose intact. */
export const rosterPayoffOf = (id: HeroId) => BY_PAYOFF.get(id);
