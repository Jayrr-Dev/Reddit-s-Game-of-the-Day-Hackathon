import { KEMOR_FOLLOWUP_CHAIN, KEMOR_QUEST_CHAIN } from './storyCurioKemor.ts';
import { PRICE_OF_GOING_BACK_CHAIN } from './storyCurioPriceOfGoingBack.ts';
import { FALLEN_MERIDIAN_CHAIN } from './storyCurioFallenMeridian.ts';
import { FOURTH_SHADOW_CHAIN } from './storyCurioFourthShadow.ts';
import { STAR_HEAVEN_CHAIN } from './storyCurioStarHeaven.ts';
import { COURT_EMPTY_CHAIRS_CHAIN } from './storyCurioCourtEmptyChairs.ts';
import { BLANK_DOCKET_CHAIN } from './storyCurioBlankDocket.ts';
import { DARK_SUN_NEST_CHAIN } from './storyCurioDarkSunNest.ts';
import { ROOT_DRINKS_NAMES_CHAIN } from './storyCurioRootDrinksNames.ts';
import { GRANARY_UNDER_RIVER_CHAIN } from './storyCurioGranaryUnderRiver.ts';
import { CISTERN_TWO_MOUTHS_CHAIN } from './storyCurioCisternTwoMouths.ts';
import { SEVENTH_BREATH_CHAIN } from './storyCurioSeventhBreath.ts';
import { WINTER_STOREHOUSE_CHAIN } from './storyCurioWinterStorehouse.ts';
import { STOPS_PER_REGION } from './rules.ts';
import type { AreaSite } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';
import { SECOND_BASIN_CHAIN } from './storyCurioChainSecondBasin.ts';

/** Chains are available only to newly issued runs. */
export const STORY_CURIO_CHAIN_MIN_VERSION = 53;

export type StoryCurioChainChoice = 0 | 1 | 2;
type ChainEdge = { kind: 'end' } | { kind: 'pending'; stageId: string; stops?: number };
type ChainStage = { event: StoryCurio; sites?: readonly string[]; siteKinds?: readonly AreaSite['kind'][]; regionStep?: number; duskOnly?: true; ordinaryOnly?: true; choices: Readonly<Partial<Record<StoryCurioChainChoice, ChainEdge>>> };
export type ChainDefinition = {
  id: string;
  expireOnRegionExit?: true;
  entry: ChainStage;
  /** In progression order: branches may skip ahead, never go backward. */
  followUps: readonly ChainStage[];
};

export type StoryCurioChainRef = { chainId: string; stageId: string };
type PendingChainStage = StoryCurioChainRef & { earliestStop: number; lockedRegion?: number };
export type StoryCurioChains = {
  readonly pending: readonly PendingChainStage[];
  readonly closed: readonly string[];
};

// --- AUTHORING ---
const definitions: readonly ChainDefinition[] = [KEMOR_QUEST_CHAIN, KEMOR_FOLLOWUP_CHAIN, SECOND_BASIN_CHAIN, SEVENTH_BREATH_CHAIN, WINTER_STOREHOUSE_CHAIN, CISTERN_TWO_MOUTHS_CHAIN, GRANARY_UNDER_RIVER_CHAIN, ROOT_DRINKS_NAMES_CHAIN, STAR_HEAVEN_CHAIN, BLANK_DOCKET_CHAIN, DARK_SUN_NEST_CHAIN, FOURTH_SHADOW_CHAIN, PRICE_OF_GOING_BACK_CHAIN, COURT_EMPTY_CHAIRS_CHAIN, FALLEN_MERIDIAN_CHAIN];
export const STORY_CURIO_CHAIN_ENTRIES = definitions.map(chain => chain.entry.event);
const entries = new Map<string, StoryCurioChainRef>();
const stages = new Map<string, ChainStage>();
const stageOwners = new Map<string, string>();
const regionLockedChains = new Set<string>();

for (const chain of definitions) {
  const ordered = [chain.entry, ...chain.followUps];
  if (!chain.id || !chain.followUps.length || [...entries.values()].some(ref => ref.chainId === chain.id))
    throw new Error('Invalid Story Curio chain: ' + chain.id);
  if (chain.expireOnRegionExit) regionLockedChains.add(chain.id);
  entries.set(chain.entry.event.id, { chainId: chain.id, stageId: chain.entry.event.id });
  ordered.forEach((stage, index) => {
    const id = stage.event.id;
    if (!id || stages.has(id) || (stage.event.since ?? 0) < STORY_CURIO_CHAIN_MIN_VERSION)
      throw new Error('Invalid or ungated chain stage: ' + id);
    const edges = Object.values(stage.choices);
    if (edges.length !== stage.event.choices.length || stage.event.choices.some((_, slot) => !(slot in stage.choices)))
      throw new Error('Chain stage needs one progression edge per choice: ' + id);
    for (const edge of edges) {
      if (edge.kind === 'end') continue;
      if (ordered.findIndex(next => next.event.id === edge.stageId) <= index ||
          !Number.isSafeInteger(edge.stops ?? 1) || (edge.stops ?? 1) < 0)
        throw new Error('Chain stages must move forward: ' + id);
    }
    stages.set(id, stage);
    stageOwners.set(id, chain.id);
  });
}

/** Dev-only discovery of choices in the authored scene family, with no run mutations. */
export function storyCurioChainPreviewStages(entryId: string): readonly StoryCurio[] {
  const chain = definitions.find(item => item.entry.event.id === entryId);
  return chain ? chain.followUps.map(stage => stage.event) : [];
}

/** Look up a defined stage without automatically making it a normal Curio draw. */
export function storyCurioChainStageEvent(id: string): StoryCurio | undefined {
  const stage = stages.get(id);
  return stage?.event;
}

/** Fresh chain entries only; a completed or already pending chain cannot start again. */
export function storyCurioChainEntry(id: string, state: StoryCurioChains | undefined, version: number): StoryCurioChainRef | undefined {
  if (version < STORY_CURIO_CHAIN_MIN_VERSION) return undefined;
  const ref = entries.get(id);
  if (!ref || state?.closed.includes(ref.chainId) || state?.pending.some(stage => stage.chainId === ref.chainId)) return undefined;
  return ref;
}

/** Dusk is local story pacing: the last ordinary regional leg before the capital, not a new clock. */
export const isLateRegionalCurioDusk = (stop: number) => (stop - 1) % STOPS_PER_REGION === STOPS_PER_REGION - 2;

/** Only registered chain stages may narrow normal Curio eligibility by authored site name or map. */
export function storyCurioChainPermitsSite(id: string, site: Pick<AreaSite, 'name' | 'map' | 'kind' | 'cityBoss' | 'secretBoss' | 'dragon'>, stop?: number): boolean {
  const stage = stages.get(id);
  return (!stage?.duskOnly || (stop !== undefined && isLateRegionalCurioDusk(stop))) &&
    (!stage?.ordinaryOnly || ((site.kind === 'field' || site.kind === 'depths' || site.kind === 'city') && !site.cityBoss && !site.secretBoss && !site.dragon)) &&
    (stage?.regionStep === undefined || (stop !== undefined && (stop - 1) % STOPS_PER_REGION === stage.regionStep)) &&
    (!stage?.siteKinds || stage.siteKinds.includes(site.kind)) &&
    (!stage?.sites || stage.sites.includes(site.name) || stage.sites.includes(site.map));
}

/** On a real region transition, close only the chains flagged as region-locked. */
export function closeStoryCurioChainsOutsideRegion(state: StoryCurioChains | undefined, region: number): StoryCurioChains | undefined {
  if (!state) return state;
  const expired = state.pending.filter(stage => stage.lockedRegion !== undefined && stage.lockedRegion !== region);
  if (!expired.length) return state;
  return {
    pending: state.pending.filter(stage => !expired.includes(stage)),
    closed: [...state.closed, ...expired.map(stage => stage.chainId)],
  };
}

/** Oldest eligible follow-up wins. A wrong site/region or too-early stop leaves it pending. */
export function pendingStoryCurioChain(state: StoryCurioChains | undefined, stop: number, regionName: string, region: number, site: Pick<AreaSite, 'name' | 'map' | 'kind' | 'cityBoss' | 'secretBoss' | 'dragon'>, version: number): StoryCurioChainRef | undefined {
  if (version < STORY_CURIO_CHAIN_MIN_VERSION) return undefined;
  const next = state?.pending.find(ref => {
    const event = storyCurioChainStageEvent(ref.stageId);
    return !!event && stageOwners.get(ref.stageId) === ref.chainId && !state.closed.includes(ref.chainId) &&
      stop >= ref.earliestStop && version >= (event.since ?? 0) && (!event.region || event.region === regionName) &&
      (ref.lockedRegion === undefined || ref.lockedRegion === region) && storyCurioChainPermitsSite(ref.stageId, site, stop);
  });
  return next && { chainId: next.chainId, stageId: next.stageId };
}

/** Commit an authored transition only once and only from the actually offered stage. */
export function advanceStoryCurioChain(state: StoryCurioChains | undefined, ref: StoryCurioChainRef,
    choice: StoryCurioChainChoice | 'leave', stop: number, region: number, version: number): StoryCurioChains | undefined {
  if (version < STORY_CURIO_CHAIN_MIN_VERSION || stageOwners.get(ref.stageId) !== ref.chainId ||
      state?.closed.includes(ref.chainId)) return undefined;
  const stage = stages.get(ref.stageId);
  if (!stage || version < (stage.event.since ?? 0)) return undefined;
  const pending = state?.pending ?? [];
  const other = pending.filter(item => item.chainId !== ref.chainId);
  const scheduled = pending.find(item => item.chainId === ref.chainId);
  const entry = entries.get(ref.stageId);
  if (entry ? !!scheduled : !scheduled || scheduled.stageId !== ref.stageId || stop < scheduled.earliestStop || (scheduled.lockedRegion !== undefined && scheduled.lockedRegion !== region)) return undefined;
  const edge = choice === 'leave' ? { kind: 'end' } as const : stage.choices[choice];
  if (!edge) return undefined;
  const closed = state?.closed ?? [];
  return edge.kind === 'end'
    ? { pending: other, closed: [...closed, ref.chainId] }
    : { pending: [...other, { chainId: ref.chainId, stageId: edge.stageId, earliestStop: stop + (edge.stops ?? 1), ...(regionLockedChains.has(ref.chainId) && { lockedRegion: region }) }], closed };
}
