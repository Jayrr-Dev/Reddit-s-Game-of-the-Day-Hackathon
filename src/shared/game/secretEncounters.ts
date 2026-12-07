import type { AreaBattle, AreaSite } from './conquestAreas.ts';
import type { HeroId } from './heroes.ts';
import { WRATH_DIALOGUE } from './wrathDialogue.ts';
import { GILDED_BOSS_MIGHT } from './gildedBossMight.ts';

export const SIN_IDS = ['greed', 'sloth', 'envy', 'pride', 'gluttony', 'lust'] as const;
export type SinId = (typeof SIN_IDS)[number];
export function isSinId(value: unknown): value is SinId {
  return SIN_IDS.some(id => id === value);
}
export function readDefeatedSins(value: unknown): SinId[] {
  return Array.isArray(value) ? [...new Set(value.filter(isSinId))] : [];
}

export const SUN_TRIAL_TURNS = 3;
export const SUN_TRIAL_BURN = 7;
export const SHRINE_WAVE_FROST = 2;

type TrialWave = AreaBattle['waves'][number];
type Secret = {
  boss: HeroId; title: string; map: string; unlock: string; trial: string; lore: string; aftermath: string;
  might: number; /** Might in runs issued before a balance change. */ legacyMight?: number; trialMight: number; groups: readonly (readonly HeroId[])[];
};

// --- OPTIONAL ENCOUNTERS ---
const SECRETS: readonly Secret[] = [
  { boss: 'greed', title: 'Gilded Vault', map: 'Royal Court', unlock: 'Find the door into Gold. Be curious.',
    trial: 'Gilded Toll', lore: 'Gold glints through a door left ajar.',
    aftermath: 'Greed returns to Hell, laughing at the first debt he cannot collect.', might: GILDED_BOSS_MIGHT.greed.banded, legacyMight: GILDED_BOSS_MIGHT.greed.issued, trialMight: .46,
    groups: [['squire', 'archer'], ['shieldmaiden', 'squire'], ['archer', 'rogue'], ['squire', 'priest'], ['shieldmaiden', 'archer']] },
  { boss: 'sloth', title: 'Frozen Hall', map: 'Ice Cave', unlock: 'Clear three Glacier March route stops.',
    trial: 'Thaw the Shrine', lore: '“Seven centuries, I slept. Thou hast made enough noise for seven more.”',
    aftermath: 'Sloth sinks back to Hell. The ice closes over his footprints.', might: 1.65, trialMight: .82,
    groups: [['glacierWarden'], ['glacierWarden', 'snowRanger'], ['glacierWarden', 'frostTrapper'], ['glacierWarden', 'rimeWitch'], ['glacierWarden', 'snowRanger']] },
  { boss: 'envy', title: 'Heart of the Marsh', map: 'Marsh', unlock: 'Recover the Druid’s Seed from a secret room.',
    trial: 'Marsh Lights', lore: '“They call thee lord already. Let us see what else they gave thee for nothing.”',
    aftermath: 'Envy slips away to Hell. In the water, your reflection moves a heartbeat late.', might: 2.85, trialMight: 1.22,
    groups: [['elfBladedancer', 'elfArcher'], ['entSapling', 'thornCaller'], ['ivoryWerewolf']] },
  { boss: 'pride', title: 'Fallen Chapel', map: 'Monastery', unlock: 'Defeat the Abbess at the guarded city.',
    trial: 'Penance', lore: '“I knew thy predecessor. He bowed to no one. Show me how thou didst lower him.”',
    aftermath: 'The Pinnacle of Strength goes back to Hell without bowing.', might: 3.35, trialMight: 1.70,
    groups: [['templar', 'inquisitor']] },
  { boss: 'gluttony', title: 'Feast Hall', map: 'Mines', unlock: 'Clear two depth sites.',
    trial: 'Siege of the Doors', lore: '“We have eaten the guard. Will the new lord stay for the next course?”',
    aftermath: 'Gluttony staggers home to Hell, already asking what remains for supper.', might: 4.55, trialMight: 1.90,
    groups: [['dwarfMiner', 'dwarfShieldbearer'], ['dwarfShieldbearer'], ['dwarfMiner', 'dwarfCrossbow'], ['dwarfShieldbearer', 'tunnelCutter'], ['dwarfCannon'],
      ['dwarfMiner', 'dwarfMusketeer'], ['dwarfShieldbearer', 'runePriest'], ['tunnelCutter', 'dwarfCrossbow'], ['dwarfMiner', 'runePriest'], ['dwarfCannon', 'dwarfMiner']] },
  { boss: 'lust', title: 'Star Garden', map: 'Ancient Ruins', unlock: 'Collect three Star Fragments from secret rooms.',
    trial: 'Starfall', lore: '“I wondered what desire could bring a man back from death. Thou makest it look almost gentle.”',
    aftermath: 'Lust returns to Hell with one answer and a better question.', might: 4.75, trialMight: 2.65,
    groups: [['astralMage', 'astralMage', 'archmage']] },
  { boss: 'holyDragon', title: 'Sunspire Aerie', map: 'Dune Sea', unlock: 'Reach the Oasis.',
    trial: 'Sun Trial', lore: 'The Sun Priests light the way. They do not say for whom.',
    aftermath: 'The fire retreats into the stone.', might: 3.10, trialMight: 3.45,
    groups: [['sunPriest', 'sunPriest', 'sunMage']] },
  { boss: 'fulgurDragonknight', title: 'Thunderbreak Roost', map: 'Mountain Pass', unlock: 'Defeat three Wyvern Riders.',
    trial: 'Roost Climb', lore: 'The first rider has heard what became of the last one.',
    aftermath: 'The storm moves on, leaving broken stone alive with sparks.', might: 4.80, trialMight: 3.10,
    groups: [['wyvernRider'], ['wyvernRider', 'drakeArcher'], ['wyvernRider', 'wyvernRider']] },
  { boss: 'previousLordOfWrath', title: 'The Seventh Seal', map: 'Fallen City', unlock: 'Defeat the other six Sins across runs.',
    trial: 'Seven Seals', lore: '“' + WRATH_DIALOGUE.challenge + '”',
    aftermath: 'The former Lord goes to one knee. “' + WRATH_DIALOGUE.victory + '” He returns to Hell.', might: 8.60, trialMight: 3.60,
    groups: SIN_IDS.map(id => [id]) },
];

function secretAt(index: number, swapped: boolean) {
  return SECRETS[swapped ? index === 3 ? 6 : index === 6 ? 3 : index : index];
}

export function makeSecretSite(index: number, unlocked = false, swapped = false): AreaSite | undefined {
  const encounter = secretAt(index, swapped);
  const requirement = swapped && (index === 3 || index === 6) ? SECRETS[index]?.unlock : encounter?.unlock;
  return encounter && { name: encounter.title, map: encounter.map, kind: 'secret', secretBoss: encounter.boss,
    secretLocked: !unlocked, flavour: unlocked ? encounter.lore : requirement ?? encounter.unlock };
}

export function buildSecretBattles(index: number, swapped = false, legacyMight = false): AreaBattle[] {
  const encounter = secretAt(index, swapped);
  if (!encounter) return [];
  const waves: TrialWave[] = encounter.groups.map(heroIds => ({ name: encounter.trial, heroIds, might: encounter.trialMight }));
  return [{ waves, finish: 'elite', rooms: 0, secrets: 0 },
    { waves: [{ name: encounter.title, heroIds: [encounter.boss], might: legacyMight ? encounter.legacyMight ?? encounter.might : encounter.might }], finish: 'secret-boss', rooms: 0, secrets: 0 }];
}

export function secretAftermath(index: number, swapped = false): string | undefined {
  return secretAt(index, swapped)?.aftermath;
}

export type SecretProgress = {
  completed?: readonly number[];
  defeatedSins?: readonly SinId[];
  door?: true;
  vaultCacheStops?: readonly number[];
  glacierStops?: number;
  seed?: true;
  abbess?: true;
  depths?: number;
  fragments?: number;
  oasis?: true;
  riders?: number;
};

export function secretUnlocked(index: number, progress: SecretProgress = {}, usesVaultKey = false): boolean {
  if (progress.completed?.includes(index)) return false;
  switch (index) {
    case 0: return usesVaultKey ? [1, 2, 3].every(stop => progress.vaultCacheStops?.includes(stop)) : !!progress.door;
    case 1: return (progress.glacierStops ?? 0) >= 3;
    case 2: return !!progress.seed;
    case 3: return !!progress.abbess;
    case 4: return (progress.depths ?? 0) >= 2;
    case 5: return (progress.fragments ?? 0) >= 3;
    case 6: return !!progress.oasis;
    case 7: return (progress.riders ?? 0) >= 3;
    case 8: return SIN_IDS.every(id => progress.defeatedSins?.includes(id));
    default: return false;
  }
}
