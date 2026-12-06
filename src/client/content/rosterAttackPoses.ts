import type { HeroId } from '../../shared/game/heroes';

type Clip = {
  pose: string;
  width: number;
  height: number;
  frames: readonly number[];
  /** Actual move names, not broad action styles, so a shove never fires a projectile. */
  moves: readonly string[];
};

const atlases = import.meta.glob('../assets/heroes/roster-attack-poses/*.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

// Columns describe idle, anticipation, impact, and recovery. Thornpod has a second traveling pose.
const FOUR = [0, 0.22, 0.57, 0.82];
const FIVE = [0, 0.22, 0.51, 0.65, 0.83];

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

const BY_ID = new Map(Object.entries(CLIPS).flatMap(([id, clip]) => {
  const src = atlases[`../assets/heroes/roster-attack-poses/${clip.pose}-attack-poses.webp`];
  return src ? [[id, { ...clip, src }] as const] : [];
}));

/** Return the stable clip reference, so unrelated combat rerenders don't restart it. */
export const rosterPosesOf = (id: HeroId) => BY_ID.get(id);
