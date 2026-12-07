import { heroWeaponOf, type HeroId } from '../../shared/game/heroes.ts';
import { DWARF_CANNON_GRAPESHOT } from '../../shared/game/regionUnits.ts';

export type EnemyProjectileLook =
  | 'rimeArrow' | 'emberArrow' | 'leafArrow' | 'holyArrow' | 'starArrow' | 'sunArrow'
  | 'gildedBolt' | 'drakeBolt' | 'siegeBolt' | 'fireSiegeBolt' | 'harpoon'
  | 'dart' | 'rimeDart' | 'knife' | 'rimeKnife' | 'holyKnife' | 'javelin'
  | 'iceBoulder' | 'thornpod' | 'dragonFlame' | 'powderKeg'
  | 'hymnRing' | 'starBeam' | 'solarLance' | 'judgmentSpear';

type ShotKind = 'arrow' | 'quarrel' | 'musket' | 'throw' | 'spear' | 'cannonball' | 'grapeshot' | 'bolt';
export type EnemyShotArt = { kind: ShotKind; look?: EnemyProjectileLook };

const MAGIC_SIEGE = {
  hymnEngine: ['Hymn Blast', 'hymnRing'],
  starfallLens: ['Starbeam', 'starBeam'],
  sunMirror: ['Solar Lance', 'solarLance'],
  judgmentEngine: ['Spear of Heaven', 'judgmentSpear'],
} as const satisfies Partial<Record<HeroId, readonly [string, EnemyProjectileLook]>>;

const PHYSICAL_LOOKS: Partial<Record<HeroId, EnemyShotArt>> = {
  angelArcher: { kind: 'arrow', look: 'holyArrow' },
  wingedArcher: { kind: 'arrow', look: 'holyArrow' },
  cervielBow: { kind: 'arrow', look: 'holyArrow' },
  starCleric: { kind: 'arrow', look: 'starArrow' },
  starArcher: { kind: 'arrow', look: 'starArrow' },
  princesMarksman: { kind: 'arrow', look: 'sunArrow' },
  snowRanger: { kind: 'arrow', look: 'rimeArrow' },
  sandArcher: { kind: 'arrow', look: 'emberArrow' },
  elfArcher: { kind: 'arrow', look: 'leafArrow' },
  elfQueen: { kind: 'arrow', look: 'leafArrow' },
  reliquarySister: { kind: 'quarrel', look: 'gildedBolt' },
  gildedArbalist: { kind: 'quarrel', look: 'gildedBolt' },
  drakeArcher: { kind: 'quarrel', look: 'drakeBolt' },
  harpoonWhaler: { kind: 'spear', look: 'harpoon' },
  stormLancer: { kind: 'spear', look: 'javelin' },
  wingedLancer: { kind: 'spear', look: 'javelin' },
  angelAssassin: { kind: 'throw', look: 'holyKnife' },
  grandangelSariel: { kind: 'throw', look: 'holyKnife' },
  frostTrebuchet: { kind: 'throw', look: 'iceBoulder' },
  thornpodBombard: { kind: 'throw', look: 'thornpod' },
  dragonfireSiphon: { kind: 'throw', look: 'dragonFlame' },
  hildeBrassbeard: { kind: 'throw', look: 'powderKeg' },
};

export function enemyShotArt(hero: HeroId | undefined, style: string, move?: string, taxiarchSpear = false): EnemyShotArt | undefined {
  if (style === 'magic') {
    const signature = hero && Object.hasOwn(MAGIC_SIEGE, hero) ? MAGIC_SIEGE[hero as keyof typeof MAGIC_SIEGE] : undefined;
    return signature && move === signature[0] ? { kind: 'bolt', look: signature[1] } : undefined;
  }
  if (style !== 'range') return undefined;
  if (taxiarchSpear) return { kind: 'spear' };
  if (hero === 'dwarfCannon') return { kind: move === DWARF_CANNON_GRAPESHOT ? 'grapeshot' : 'cannonball' };
  if (hero === 'ballista') return { kind: 'quarrel', look: move === 'Fire Bolt' ? 'fireSiegeBolt' : 'siegeBolt' };
  if (hero === 'rogue') return { kind: 'throw', look: move === 'Poisoned Dart' ? 'dart' : 'knife' };
  if (hero === 'frostTrapper') return { kind: 'throw', look: move === 'Rime Dart' ? 'rimeDart' : 'rimeKnife' };
  if (hero && PHYSICAL_LOOKS[hero]) return PHYSICAL_LOOKS[hero];
  const weapon = hero && heroWeaponOf(hero);
  return { kind: weapon === 'crossbow' ? 'quarrel' : weapon === 'gun' ? 'musket' : weapon === 'thrown' ? 'throw' : 'arrow' };
}
