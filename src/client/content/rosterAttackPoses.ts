import type { HeroId } from '../../shared/game/heroes';

type Clip = {
  pose: string;
  width: number;
  height: number;
  frames: readonly number[];
  columns?: number;
  impactFrame?: number;
  span?: number;
  /** Actual move names, not broad action styles, so a shove never fires a projectile. */
  moves: readonly string[];
};

const atlases = import.meta.glob('../assets/heroes/roster-attack-poses/*.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

// Columns describe idle, anticipation, impact, and recovery. Thornpod has a second traveling pose.
const FOUR = [0, 0.22, 0.57, 0.82];
const FIVE = [0, 0.22, 0.51, 0.65, 0.83] as const;
const FLOW_FRAMES = Array.from({ length: 16 }, (_, index) => index / 16);

const CLIPS: Readonly<Record<string, Clip>> = {
  gildedHalberdier: { pose: 'gilded-halberdier', width: 420, height: 420, frames: FOUR, moves: ['Halberd Sweep'] },
  gildedArbalist: { pose: 'gilded-arbalist', width: 440, height: 440, frames: FOUR, moves: ['Heavy Bolt'] },
  ragnaFrostmantle: { pose: 'ragna-frostmantle', width: 420, height: 420, frames: FOUR, moves: ['Rime Cleave'] },
  frostTrebuchet: { pose: 'frost-trebuchet', width: 512, height: 512, frames: FOUR, moves: ['Winch'] },
  thornpodBombard: { pose: 'thornpod-bombard', width: 480, height: 480, frames: FIVE, moves: ['Thornpod Volley'] },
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

const BY_ID = new Map<string, RuntimeClip>();
for (const [id, clip] of Object.entries(CLIPS)) {
  const originalSrc = atlases[`../assets/heroes/roster-attack-poses/${clip.pose}-attack-poses.webp`];
  const fallback = originalSrc ? { ...clip, src: originalSrc } : undefined;
  const smooth = atlases[`../assets/heroes/roster-attack-poses/${clip.pose}-flow-poses.webp`];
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
// The intermediate atlas cells are row-major motion interpolation at 28.6 fps.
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

const BY_PAYOFF = new Map<string, RuntimeClip>();
for (const [id, [pose, move, width, height, span]] of Object.entries(PAYOFFS)) {
  const src = atlases[`../assets/heroes/roster-attack-poses/${pose}-poses.webp`];
  if (src) BY_PAYOFF.set(id, {
    pose, moves: [move], width, height, src, frames: FLOW_FRAMES, columns: 4, impactFrame: 9,
    ...(span === undefined ? {} : { span }),
  });
}

/** New payoff art takes precedence; an absent atlas leaves the old keyed pose intact. */
export const rosterPayoffOf = (id: HeroId) => BY_PAYOFF.get(id);
