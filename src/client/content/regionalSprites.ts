import type { HeroId } from '../../shared/game/heroes';
import { paintedPoseManifest } from './paintedPoseManifest';
import { rosterPosesOf } from './rosterAttackPoses';

const regionalSprites = import.meta.glob('../assets/heroes/regions/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const artNameOf = (id: HeroId): string => id.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());

export const regionalSpriteOf = (id: HeroId): string | undefined =>
  regionalSprites[`../assets/heroes/regions/${artNameOf(id)}.webp`];

// Canvas ratios from the mounted WebPs. Use the real silhouette aspect to size it on the field.
const ASPECT_BY_ART: Readonly<Record<string, number>> = {
  'paladin': 0.5643,
  'seven-eyed-oracle': 0.5089,
  'archmage': 0.5000,
  'sword-prelate': 0.5657,
  'horned-sentinel': 1.3060,
  'angelknight-yulael': 1199 / 1312,
  'angel-mage': 0.8657,
  'abbess': 0.797,
  'astral-mage': 0.68,
  'battle-nun': 0.652,
  'choir-nun': 0.523,
  'constellation-guard': 0.601,
  'desert-blade': 0.988,
  'desert-prince': 0.919,
  'dragon-rider-captain': 1.949,
  'dragon-tamer': 0.73,
  'drake-archer': 0.695,
  'drake-squire': 0.577,
  'druid': 0.604,
  'dune-spearman': 0.502,
  'dwarf-cannon': 1.190,
  'dwarf-crossbow': 0.82,
  'dwarf-king': 1.013,
  'dwarf-miner': 0.793,
  'dwarf-musketeer': 0.75,
  'dwarf-shieldbearer': 0.774,
  'eclipse-mage': 0.648,
  'elf-archer': 0.58,
  'elf-bladedancer': 0.59,
  'elf-queen': 0.839,
  'ent-sapling': 0.842,
  'frost-trapper': 0.876,
  'frostborn-spearman': 0.583,
  'glacier-warden': 0.792,
  'griffon-knight': 0.73,
  'grove-warden': 0.615,
  'harpoon-whaler': 0.837,
  'hearth-priest': 0.698,
  'hedge-wizard': 0.619,
  'hero-of-the-north': 1.075,
  'hero-of-the-south': 0.908,
  'mammoth-rider': 298 / 436,
  'moon-knight': 0.734,
  'penitent-blade': 0.509,
  'previous-lord-of-wrath': 0.914,
  'princes-marksman': 0.641,
  'reliquary-sister': 0.544,
  'rime-witch': 0.636,
  'royal-guard': 0.725,
  'rune-priest': 0.683,
  'runesmith': 0.942,
  'sand-archer': 0.545,
  'sand-strider-rider': 0.675,
  'snow-ranger': 0.57,
  'star-archer': 0.518,
  'star-blade': 0.628,
  'star-cleric': 1.206,
  'sun-knight': 0.721,
  'sun-mage': 0.52,
  'sun-priest': 0.669,
  'thorn-caller': 0.633,
  'town-crossbowman': 0.719,
  'kings-hand-tyrell': 1,
  'tunnel-cutter': 0.782,
  'winged-lancer': 0.912,
  'winterfall-stag': 1,
  'wyvern-rider': 0.873
};

export const regionalAspectOf = (id: HeroId): number | undefined => {
  const roster = rosterPosesOf(id);
  if (roster) return roster.width / roster.height;
  const pose = paintedPoseManifest[id];
  return pose ? pose.idleWidth / pose.idleHeight : ASPECT_BY_ART[artNameOf(id)];
};
