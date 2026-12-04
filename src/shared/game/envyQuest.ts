import { getCard, type CardId } from './cards.ts';
import { TOME_SHOPS_CONQUEST_VERSION } from './conquestAreas.ts';
import { RESPEC_ITEM } from './items.ts';
import type { RunState } from './run.ts';
import { ENVY_TOME_REQUIREMENT, SIN_QUEST_DRAFTS } from './sinQuests.ts';

export type EnvyQuestProgress = {
  acceptedWith?: readonly CardId[];
  visits?: readonly string[];
  completed?: true;
};
type EnvyVisit = { kind: 'offer' | 'turnIn'; visit: string };

/** Count distinct Poison cards in the run, including cards temporarily stashed. */
function poisonCards(run: RunState): CardId[] {
  return [...new Set([...run.deck, ...(run.restStash ?? []).map(card => card.id)])]
    .filter(id => getCard(id).effects.some(effect => effect.kind === 'poison'));
}

export const envyQuestCount = (run: RunState) =>
  poisonCards(run).filter(id => !run.envyQuest?.acceptedWith?.includes(id)).length;

/** Reveal the quest only at a service visit that meets its hidden condition. */
export function envyQuestVisit(run: RunState): EnvyVisit | undefined {
  const { area, phase, envyQuest } = run;
  if (!area || (run.conquestVersion ?? 0) < TOME_SHOPS_CONQUEST_VERSION || envyQuest?.completed) return;
  if (phase.kind !== 'sin-curio' && !(phase.kind === 'rest-site' && phase.style === 'inn')) return;
  if (phase.kind === 'sin-curio' && (phase.blacksmith?.revealed || phase.blacksmith?.applied)) return;
  const room = (phase.kind === 'rest-site' ? phase.resume?.visited : phase.visited)?.at(-1) ?? area.restRoom ?? 'main';
  const visit = [run.stop, area.site.name, area.battle, phase.kind, room].join(':');
  if (envyQuest?.visits?.includes(visit)) return;
  if (envyQuest?.acceptedWith) {
    if (envyQuestCount(run) >= 2) return { kind: 'turnIn', visit };
    return;
  }
  const tomes = (run.startingTomes ?? 0) + (run.worldShopPurchases ?? []).filter(id => id === RESPEC_ITEM).length +
    (run.storyCurioWorldItems ?? []).reduce((sum, find) => sum + (find.item === RESPEC_ITEM ? find.quantity : 0), 0);
  if (tomes >= ENVY_TOME_REQUIREMENT) return { kind: 'offer', visit };
}

/** Replay-validated acceptance, dismissal, or one-time card grant. */
export function resolveEnvyQuest(run: RunState, accept: boolean): RunState {
  const meeting = envyQuestVisit(run);
  if (!meeting) return run;
  const envyQuest: EnvyQuestProgress = { ...run.envyQuest, visits: [...(run.envyQuest?.visits ?? []), meeting.visit] };
  if (!accept) return { ...run, envyQuest };
  if (meeting.kind === 'offer') return { ...run, envyQuest: { ...envyQuest, acceptedWith: poisonCards(run) } };
  return { ...run, envyQuest: { ...envyQuest, completed: true }, deck: [...run.deck, SIN_QUEST_DRAFTS.envy[0].card] };
}
