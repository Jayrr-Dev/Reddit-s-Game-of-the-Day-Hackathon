// --- CURIO ARTIFACTS ---
// Sam (2026-12-06): an event may not hand out a bare "for this run" boost. A big whole-run
// boost comes as a named Artifact with card art; modest boosts only last for the current region.
// The catalogue is the one source of truth for each artifact's name, rarity and numbers; the
// event choice only names the artifact.
import { storyCurioStatText, type StoryCurioModifierStat } from './storyCurioTimedModifiers.ts';
import { STORY_CURIO_RELICS, type StoryCurioRelicId } from './storyCurioRelics.ts';

/** What an artifact does to the run. Each grant reuses an existing run ledger, so combat code is unchanged. */
export type StoryCurioArtifactGrant =
  | { readonly kind: 'timedModifier'; readonly stat: StoryCurioModifierStat; readonly percent: number }
  | { readonly kind: 'maxHpGrowth'; readonly percent: number }
  | { readonly kind: 'scornRanks'; readonly amount: 5 };

type StoryCurioArtifact = { readonly name: string; readonly rarity: 'Epic' | 'Legendary'; readonly grant: StoryCurioArtifactGrant };

/** Helper so each entry reads as one line: name, rarity, then the stat it raises. */
const modifier = (name: string, rarity: StoryCurioArtifact['rarity'], stat: StoryCurioModifierStat, percent: number): StoryCurioArtifact =>
  ({ name, rarity, grant: { kind: 'timedModifier', stat, percent } });

// --- CATALOGUE ---
export const STORY_CURIO_ARTIFACTS = {
  titheWheelTooth: modifier('Tithe Wheel Tooth', 'Epic', 'directAttackDamage', 25),
  whitefireScar: modifier('Whitefire Scar', 'Legendary', 'magicDamage', 35),
  nameDrinkerRoot: modifier('Name-Drinker Root', 'Legendary', 'afflictionDamage', 30),
  meridianShard: modifier('Meridian Shard', 'Epic', 'magicDamage', 25),
  darkenedLens: modifier('Darkened Lens', 'Legendary', 'magicDamage', 25),
  gillStone: modifier('Gill Stone', 'Epic', 'poisonDamage', 25),
  quenchedBrazier: modifier('Quenched Brazier', 'Epic', 'guardGained', 20),
  lastBell: modifier('The Last Bell', 'Legendary', 'movementDamage', 30),
  wingedCoal: modifier('Winged Coal', 'Epic', 'magicDamage', 30),
  shadowEgg: modifier('Shadow Egg', 'Epic', 'summonDamage', 20),
  upwardSpring: { name: 'Upward Spring', rarity: 'Epic', grant: { kind: 'maxHpGrowth', percent: 20 } },
  uncondemnedWeight: { name: 'Uncondemned Weight', rarity: 'Epic', grant: { kind: 'scornRanks', amount: 5 } },
  // Vital Boons (Sam, 2026-12-07): a massive max HP % and a sand Guard artifact. Max HP growth
  // stays once per run, so Seraph's Marrow and Upward Spring never stack.
  seraphsMarrow: { name: "Seraph's Marrow", rarity: 'Legendary', grant: { kind: 'maxHpGrowth', percent: 35 } },
  basinHourglass: modifier('Basin Hourglass', 'Legendary', 'guardGained', 40),
} as const satisfies Record<string, StoryCurioArtifact>;

export type StoryCurioArtifactId = keyof typeof STORY_CURIO_ARTIFACTS;
export const STORY_CURIO_ARTIFACT_IDS = Object.keys(STORY_CURIO_ARTIFACTS).filter(isStoryCurioArtifactId);

/** Narrow a saved string to a catalogue id without a cast. */
export function isStoryCurioArtifactId(id: string): id is StoryCurioArtifactId {
  return Object.hasOwn(STORY_CURIO_ARTIFACTS, id);
}

/** Look up a catalogue entry; widened so callers can switch on the grant kind. */
export function storyCurioArtifact(id: StoryCurioArtifactId): StoryCurioArtifact {
  return STORY_CURIO_ARTIFACTS[id];
}

// --- PLAYER-FACING VIEW ---
/** One effect sentence for an artifact card, read from the catalogue numbers. */
export function storyCurioArtifactEffect(id: StoryCurioArtifactId): string {
  const { grant } = storyCurioArtifact(id);
  if (grant.kind === 'maxHpGrowth') return '+' + grant.percent + '% max HP.';
  if (grant.kind === 'scornRanks') return '+' + grant.amount + ' Scorn.';
  return storyCurioStatText(grant.stat, grant.percent) + '.';
}

/** What an artifact card shows; Curio relics and Curio artifacts share the same card. */
export type CurioArtifactView = { readonly id: StoryCurioArtifactId | StoryCurioRelicId; readonly name: string; readonly rarity: string; readonly effect: string };

/** Every named event artifact the run carries, relics first (they are older), in the order they were taken. */
export function runCurioArtifacts(run: { storyCurioArtifacts?: readonly StoryCurioArtifactId[] | undefined; storyCurioRelics?: readonly StoryCurioRelicId[] | undefined }): CurioArtifactView[] {
  return [
    ...(run.storyCurioRelics ?? []).map(id => curioRelicView(id)),
    ...(run.storyCurioArtifacts ?? []).map(id => curioArtifactView(id)),
  ];
}

/** Card view for a catalogue artifact. */
export function curioArtifactView(id: StoryCurioArtifactId): CurioArtifactView {
  const { name, rarity } = storyCurioArtifact(id);
  return { id, name, rarity, effect: storyCurioArtifactEffect(id) };
}

/** Card view for one of the older Legendary Curio relics. */
export function curioRelicView(id: StoryCurioRelicId): CurioArtifactView {
  const relic = STORY_CURIO_RELICS[id];
  return { id, name: relic.name, rarity: relic.rarity, effect: relic.summary };
}
