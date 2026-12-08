import { createRun, isRunAction, runReducer, type RunAction, type RunState } from './run.ts';
import { withCurrentTraitBoard, type RingProgress } from './character.ts';
import { STORY_CURIO_PACT_CONQUEST_VERSION } from './conquestAreas.ts';
import type { ShopRingId } from './ringShop.ts';
import {
  isStarterName,
  knownStarter,
  validStarter,
  starterNames,
  type StarterName,
} from './starters.ts';
import type { CardId } from './cards.ts';
import { isBagLayout, type BagLayout } from './bagLayout.ts';

export type PlayerBuild = {
  selected: StarterName;
  decks: Partial<Record<StarterName, CardId[]>>;
  character: RunAction[];
  /** Where the player arranged their Inventory stacks (positions only). */
  bag?: BagLayout;
  /** Prevents a profile open in another tab from restoring refunded skills. */
  skillRevision?: number;
};
export const defaultBuild = (): PlayerBuild => ({
  selected: 'Warrior',
  decks: {},
  character: [{ type: 'equipItem', slot: 'amulet', itemId: 'travelers-amulet' }],
});
export const characterEdit = (a: RunAction) =>
  ['equipItem', 'discardItem', 'setTraitNode', 'saveTraits', 'skillPath', 'buySkill'].includes(a.type);
export function isPlayerBuild(data: unknown): data is PlayerBuild {
  if (
    !data ||
    typeof data !== 'object' ||
    !('selected' in data) ||
    !isStarterName(data.selected) ||
    !('character' in data) ||
    !Array.isArray(data.character) ||
    data.character.length > 1024 ||
    !data.character.every((a) => isRunAction(a) && characterEdit(a)) ||
    ('skillRevision' in data && (typeof data.skillRevision !== 'number' || !Number.isSafeInteger(data.skillRevision) || data.skillRevision < 0)) ||
    !('decks' in data) ||
    !data.decks ||
    typeof data.decks !== 'object' ||
    Array.isArray(data.decks) ||
    ('bag' in data && !isBagLayout(data.bag))
  )
    return false;
  // Saved 11-card decks from before the 10-card cut still parse, so the rest of the profile survives.
  return Object.entries(data.decks).every(([key, list]) =>
    starterNames.some((name) => name === key && knownStarter(name, list))
  );
}
/** Drops saved decks that no longer fit the current starter rules, so the class default is used. */
export function currentDecksOnly(build: PlayerBuild): PlayerBuild {
  const decks = Object.fromEntries(Object.entries(build.decks).filter(([key, list]) =>
    starterNames.some((name) => name === key && validStarter(name, list))));
  return Object.keys(decks).length === Object.keys(build.decks).length ? build : { ...build, decks };
}

// --- PROFILE CHARACTER ---
/** Account totals the profile character is built from. */
export type ProfileTotals = { wins: number; xpStartWins?: number | undefined; bonusXp?: number | undefined; shopRings: readonly ShopRingId[]; rings?: RingProgress | undefined };

/** The empty profile run every saved build replays onto, on the current trait board. */
export function profileBaseRun(dailyKey: string, totals: ProfileTotals): RunState {
  const run = createRun(dailyKey, totals.rings, 0, totals.wins, totals.shopRings, undefined, undefined, undefined, false,
    STORY_CURIO_PACT_CONQUEST_VERSION, totals.xpStartWins, false, totals.bonusXp ?? 0);
  // The profile is not an issued run, so it always shows today's board and skill point rate (same as new runs).
  return { ...run, character: { ...withCurrentTraitBoard(run.character), halfSkillPoints: true, fivePointCapstones: true } };
}

/** Only profile history can use an old price. Ordinary run actions always use their start's rules. */
export function replayProfileEdits(start: RunState, edits: readonly RunAction[]): RunState {
  let run = start;
  for (const edit of edits) {
    const currentPrice = edit.type === 'buySkill' && edit.currentProfilePrice === true;
    if ((edit.type !== 'buySkill' && edit.type !== 'skillPath') || currentPrice === !!run.character.fivePointCapstones) {
      run = runReducer(run, edit);
      continue;
    }
    const { fivePointCapstones, ...character } = run.character;
    const priced = { ...run, character: { ...character, ...(currentPrice && { fivePointCapstones: true as const }) } };
    const next = runReducer(priced, edit);
    if (next !== priced) {
      const { fivePointCapstones: _oldPrice, ...updated } = next.character;
      run = { ...next, character: { ...updated, ...(fivePointCapstones && { fivePointCapstones }) } };
    }
  }
  return run;
}

/** Replay saved profile edits; client and server both read the profile through this. */
export const profileRun = (dailyKey: string, totals: ProfileTotals, edits: readonly RunAction[]): RunState =>
  replayProfileEdits(profileBaseRun(dailyKey, totals), edits);
