import type { HeroId } from '../../shared/game/heroes';

export type PaintedPose = Readonly<{
  asset: string;
  idleWidth: number;
  idleHeight: number;
  cellWidth: number;
  cellHeight: number;
  attackFrames?: 3;
}>;

// Packed cells are anticipation, contact, optional follow-through, then raised weapon or casting item.
export const paintedPoseManifest: Readonly<Partial<Record<HeroId, PaintedPose>>> = {
  abbess: { asset: 'abbess', idleWidth: 504, idleHeight: 632, cellWidth: 720, cellHeight: 720, attackFrames: 3 },
  angelArcher: { asset: 'angel-archer', idleWidth: 506, idleHeight: 480, cellWidth: 521, cellHeight: 528 },
  angelAssassin: { asset: 'angel-assassin', idleWidth: 374, idleHeight: 480, cellWidth: 449, cellHeight: 528 },
  angelMage: { asset: 'angel-mage', idleWidth: 606, idleHeight: 700, cellWidth: 616, cellHeight: 770 },
  archmage: { asset: 'archmage', idleWidth: 350, idleHeight: 700, cellWidth: 368, cellHeight: 770 },
  astralMage: { asset: 'astral-mage', idleWidth: 335, idleHeight: 480, cellWidth: 472, cellHeight: 528 },
  battleNun: { asset: 'battle-nun', idleWidth: 327, idleHeight: 480, cellWidth: 461, cellHeight: 536 },
  brannoc: { asset: 'brannoc', idleWidth: 1047, idleHeight: 1503, cellWidth: 1155, cellHeight: 1511 },
  choirNun: { asset: 'choir-nun', idleWidth: 250, idleHeight: 480, cellWidth: 369, cellHeight: 528 },
  constellationGuard: { asset: 'constellation-guard', idleWidth: 293, idleHeight: 480, cellWidth: 408, cellHeight: 543 },
  desertBlade: { asset: 'desert-blade', idleWidth: 455, idleHeight: 480, cellWidth: 473, cellHeight: 528 },
  dragonTamer: { asset: 'dragon-tamer', idleWidth: 335, idleHeight: 480, cellWidth: 349, cellHeight: 528 },
  drakeArcher: { asset: 'drake-archer', idleWidth: 335, idleHeight: 480, cellWidth: 397, cellHeight: 528 },
  drakeSquire: { asset: 'drake-squire', idleWidth: 281, idleHeight: 480, cellWidth: 470, cellHeight: 528 },
  druid: { asset: 'druid', idleWidth: 268, idleHeight: 480, cellWidth: 399, cellHeight: 528 },
  duneSpearman: { asset: 'dune-spearman', idleWidth: 272, idleHeight: 480, cellWidth: 324, cellHeight: 572 },
  dwarfCannon: { asset: 'dwarf-cannon', idleWidth: 525, idleHeight: 480, cellWidth: 574, cellHeight: 536 },
  dwarfCrossbow: { asset: 'dwarf-crossbow', idleWidth: 356, idleHeight: 480, cellWidth: 452, cellHeight: 528 },
  dwarfMiner: { asset: 'dwarf-miner', idleWidth: 377, idleHeight: 480, cellWidth: 449, cellHeight: 528 },
  dwarfMusketeer: { asset: 'dwarf-musketeer', idleWidth: 354, idleHeight: 480, cellWidth: 436, cellHeight: 528 },
  dwarfShieldbearer: { asset: 'dwarf-shieldbearer', idleWidth: 357, idleHeight: 480, cellWidth: 455, cellHeight: 528 },
  eclipseMage: { asset: 'eclipse-mage', idleWidth: 295, idleHeight: 480, cellWidth: 383, cellHeight: 528 },
  elfArcher: { asset: 'elf-archer', idleWidth: 265, idleHeight: 480, cellWidth: 375, cellHeight: 528 },
  elfBladedancer: { asset: 'elf-bladedancer', idleWidth: 352, idleHeight: 620, cellWidth: 576, cellHeight: 652, attackFrames: 3 },
  entSapling: { asset: 'ent-sapling', idleWidth: 397, idleHeight: 480, cellWidth: 464, cellHeight: 528 },
  griffonKnight: { asset: 'griffon-knight', idleWidth: 341, idleHeight: 480, cellWidth: 434, cellHeight: 528 },
  groveWarden: { asset: 'grove-warden', idleWidth: 308, idleHeight: 480, cellWidth: 398, cellHeight: 528, attackFrames: 3 },
  holt: { asset: 'holt', idleWidth: 1086, idleHeight: 1448, cellWidth: 317, cellHeight: 528 },
  hornedSentinel: { asset: 'horned-sentinel', idleWidth: 512, idleHeight: 520, cellWidth: 512, cellHeight: 520 },
  inquisitor: { asset: 'inquisitor', idleWidth: 348, idleHeight: 480, cellWidth: 432, cellHeight: 528 },
  maren: { asset: 'maren', idleWidth: 395, idleHeight: 681, cellWidth: 680, cellHeight: 720 },
  moonKnight: { asset: 'moon-knight', idleWidth: 331, idleHeight: 480, cellWidth: 382, cellHeight: 528 },
  paladin: { asset: 'paladin', idleWidth: 395, idleHeight: 700, cellWidth: 440, cellHeight: 770 },
  penitentBlade: { asset: 'penitent-blade', idleWidth: 256, idleHeight: 480, cellWidth: 498, cellHeight: 570 },
  princesMarksman: { asset: 'princes-marksman', idleWidth: 352, idleHeight: 480, cellWidth: 387, cellHeight: 528 },
  reliquarySister: { asset: 'reliquary-sister', idleWidth: 268, idleHeight: 480, cellWidth: 429, cellHeight: 528 },
  royalGuard: { asset: 'royal-guard', idleWidth: 366, idleHeight: 480, cellWidth: 395, cellHeight: 528 },
  runePriest: { asset: 'rune-priest', idleWidth: 322, idleHeight: 480, cellWidth: 443, cellHeight: 528 },
  runesmith: { asset: 'runesmith', idleWidth: 413, idleHeight: 480, cellWidth: 513, cellHeight: 548 },
  sandArcher: { asset: 'sand-archer', idleWidth: 297, idleHeight: 480, cellWidth: 307, cellHeight: 528 },
  sandStriderRider: { asset: 'sand-strider-rider', idleWidth: 303, idleHeight: 480, cellWidth: 402, cellHeight: 528 },
  seris: { asset: 'seris', idleWidth: 311, idleHeight: 480, cellWidth: 433, cellHeight: 528 },
  sevenEyedOracle: { asset: 'seven-eyed-oracle', idleWidth: 257, idleHeight: 505, cellWidth: 365, cellHeight: 596 },
  starArcher: { asset: 'star-archer', idleWidth: 262, idleHeight: 480, cellWidth: 349, cellHeight: 528 },
  starBlade: { asset: 'star-blade', idleWidth: 309, idleHeight: 480, cellWidth: 411, cellHeight: 528 },
  starCleric: { asset: 'star-cleric', idleWidth: 486, idleHeight: 480, cellWidth: 496, cellHeight: 528 },
  stormLancer: { asset: 'storm-lancer', idleWidth: 250, idleHeight: 480, cellWidth: 426, cellHeight: 528 },
  sunKnight: { asset: 'sun-knight', idleWidth: 339, idleHeight: 480, cellWidth: 414, cellHeight: 535 },
  sunMage: { asset: 'sun-mage', idleWidth: 316, idleHeight: 480, cellWidth: 368, cellHeight: 528 },
  sunPriest: { asset: 'sun-priest', idleWidth: 349, idleHeight: 480, cellWidth: 369, cellHeight: 528 },
  swordPrelate: { asset: 'sword-prelate', idleWidth: 396, idleHeight: 700, cellWidth: 624, cellHeight: 824 },
  templar: { asset: 'templar', idleWidth: 247, idleHeight: 480, cellWidth: 448, cellHeight: 554 },
  thornCaller: { asset: 'thorn-caller', idleWidth: 277, idleHeight: 480, cellWidth: 447, cellHeight: 528 },
  tunnelCutter: { asset: 'tunnel-cutter', idleWidth: 322, idleHeight: 480, cellWidth: 524, cellHeight: 528 },
  valen: { asset: 'valen', idleWidth: 294, idleHeight: 480, cellWidth: 480, cellHeight: 624 },
  wingedArcher: { asset: 'winged-archer', idleWidth: 433, idleHeight: 480, cellWidth: 461, cellHeight: 528 },
  wingedLancer: { asset: 'winged-lancer', idleWidth: 428, idleHeight: 480, cellWidth: 498, cellHeight: 532 },
  wyvernRider: { asset: 'wyvern-rider', idleWidth: 408, idleHeight: 480, cellWidth: 422, cellHeight: 528 },
};
