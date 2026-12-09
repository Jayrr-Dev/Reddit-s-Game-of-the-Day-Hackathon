import { buildNodeGains, TRAIT_CAP, traitNodeIds, type CharacterState, type TraitId } from '../../../shared/game/character.ts';

export type TraitStatKey = keyof ReturnType<typeof buildNodeGains>;
type Progress = { earned: number; max: number };

/** An individual board’s contribution, excluding gear and temporary buffs. */
export function traitStatProgress(character: CharacterState, trait: TraitId): ReadonlyMap<TraitStatKey, Progress> {
  const owned = new Set(traitNodeIds(character.traits, character.traitNodes, trait));
  const progress = new Map<TraitStatKey, Progress>();
  for (let node = 1; node <= TRAIT_CAP; node++) {
    const gains = buildNodeGains(character, trait, node);
    for (const key of Object.keys(gains) as TraitStatKey[]) {
      const value = gains[key] ?? 0;
      if (value <= 0) continue;
      let entry = progress.get(key);
      if (!entry) {
        entry = { earned: 0, max: 0 };
        progress.set(key, entry);
      }
      entry.max += value;
      if (owned.has(node)) entry.earned += value;
    }
  }
  return progress;
}

/** Keep flat and percentage caps separate, but combine bonuses that affect the same hit. */
export function traitRowProgress(progress: ReadonlyMap<TraitStatKey, Progress>, keys: readonly TraitStatKey[]) {
  return (['', '%'] as const).flatMap(unit => {
    const total = keys.reduce((sum, key) => {
      if (key.endsWith('Percent') !== (unit === '%')) return sum;
      const entry = progress.get(key);
      return entry ? { earned: sum.earned + entry.earned, max: sum.max + entry.max } : sum;
    }, { earned: 0, max: 0 });
    return total.max > 0 ? [{ ...total, unit }] : [];
  });
}