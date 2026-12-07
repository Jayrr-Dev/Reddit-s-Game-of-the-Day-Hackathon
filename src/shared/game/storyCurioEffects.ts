// --- STORY CURIO EFFECT RESOLUTION ---
// Event choices author artifacts and region-scoped boosts; the run reducer works on the
// resolved ledger shapes it has always used (timed modifier, max HP growth, Scorn ranks).
import { storyCurioArtifact } from './storyCurioArtifacts.ts';
import type { StoryCurioChoice } from './storyCurios.ts';
import type { StoryCurioChoiceDuration, StoryCurioModifierDuration, StoryCurioModifierStat } from './storyCurioTimedModifiers.ts';
import { CURIO_ARTIFACTS_CONQUEST_VERSION } from './conquestAreas.ts';

type ChoiceEffect = StoryCurioChoice['effect'];
export type ResolvedTimedModifier = { kind: 'timedModifier'; stat: StoryCurioModifierStat; percent: number; duration: StoryCurioModifierDuration };
export type ResolvedStoryCurioEffect =
  | Exclude<ChoiceEffect, { kind: 'curioArtifact' | 'timedModifier' }>
  | ResolvedTimedModifier
  | { kind: 'maxHpGrowth'; percent: number }
  | { kind: 'scornRanks'; amount: 5 };

/** Where the run is: its issued rules version and current region index. */
export type StoryCurioEffectContext = { readonly version: number; readonly region: number };

/** Region boosts end with the region from v89; older runs keep the whole-run rule they were issued with. */
export function ledgerDuration(duration: StoryCurioChoiceDuration, { version, region }: StoryCurioEffectContext): StoryCurioModifierDuration {
  if (duration.kind !== 'region') return duration;
  return version >= CURIO_ARTIFACTS_CONQUEST_VERSION ? { kind: 'region', region } : { kind: 'run' };
}

/** Turn an authored choice effect into what the reducer applies. An artifact always lasts the whole run. */
export function resolveStoryCurioEffect(effect: ChoiceEffect, context: StoryCurioEffectContext): ResolvedStoryCurioEffect {
  if (effect.kind === 'timedModifier') return { ...effect, duration: ledgerDuration(effect.duration, context) };
  if (effect.kind !== 'curioArtifact') return effect;
  const grant = storyCurioArtifact(effect.artifact).grant;
  return grant.kind === 'timedModifier' ? { ...grant, duration: { kind: 'run' } } : grant;
}

/** The stat a choice raises, whether authored directly or through an artifact; duration does not matter here. */
export function storyCurioEffectStat(effect: ChoiceEffect): StoryCurioModifierStat | undefined {
  if (effect.kind === 'timedModifier') return effect.stat;
  if (effect.kind !== 'curioArtifact') return undefined;
  const grant = storyCurioArtifact(effect.artifact).grant;
  return grant.kind === 'timedModifier' ? grant.stat : undefined;
}
