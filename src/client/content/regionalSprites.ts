import type { HeroId } from '../../shared/game/heroes';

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
  'abbess': 0.797,
  'astral-mage': 0.712,
  'battle-nun': 0.667,
  'choir-nun': 0.667,
  'constellation-guard': 0.692,
  'desert-blade': 0.987,
  'desert-prince': 1.063,
  'dragon-rider-captain': 1.952,
  'dragon-tamer': 0.730,
  'drake-archer': 0.694,
  'drake-squire': 0.576,
  'druid': 0.733,
  'dune-spearman': 0.500,
  'dwarf-cannon': 1.197,
  'dwarf-crossbow': 0.820,
  'dwarf-king': 1.094,
  'dwarf-miner': 0.793,
  'dwarf-musketeer': 0.750,
  'dwarf-shieldbearer': 0.773,
  'eclipse-mage': 0.667,
  'elf-archer': 0.580,
  'elf-bladedancer': 0.590,
  'elf-queen': 0.839,
  'ent-sapling': 0.841,
  'frost-trapper': 0.667,
  'frostborn-spearman': 0.667,
  'glacier-warden': 0.667,
  'griffon-knight': 0.730,
  'grove-warden': 0.614,
  'harpoon-whaler': 0.667,
  'hearth-priest': 0.667,
  'hedge-wizard': 0.667,
  'hero-of-the-north': 0.667,
  'hero-of-the-south': 0.908,
  'mammoth-rider': 0.667,
  'moon-knight': 0.734,
  'penitent-blade': 0.508,
  'previous-lord-of-wrath': 0.916,
  'princes-marksman': 0.640,
  'reliquary-sister': 0.544,
  'rime-witch': 0.667,
  'royal-guard': 0.725,
  'rune-priest': 0.683,
  'runesmith': 0.942,
  'sand-archer': 0.544,
  'sand-strider-rider': 0.675,
  'snow-ranger': 0.667,
  'star-archer': 0.667,
  'star-blade': 0.628,
  'star-cleric': 0.989,
  'sun-knight': 0.721,
  'sun-mage': 0.667,
  'sun-priest': 0.667,
  'thorn-caller': 0.667,
  'town-crossbowman': 0.717,
  'tunnel-cutter': 0.784,
  'winged-lancer': 0.912,
  'wyvern-rider': 1.131
};

export const regionalAspectOf = (id: HeroId): number | undefined => ASPECT_BY_ART[artNameOf(id)];
