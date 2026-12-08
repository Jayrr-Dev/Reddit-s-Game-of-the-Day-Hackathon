// ===================================================================
// USE SANDBOX
// The practice character is saved locally. Start a fight only after setup.
// ===================================================================

import type { GodlyBlessingTier } from '../../shared/game/godlyBlessing';
import { stockTrainingInventory } from '../../shared/game/trainingJewelry';
import { useCallback, useEffect, useReducer } from 'react';
import {
  LEVEL_CAP, respecTraits,
  restoreCharacter, syncCharacterCombat, type CharacterState,
} from '../../shared/game/character';
import { applyCharacterAction, type RunAction } from '../../shared/game/run';
import { getCatalogHero, type HeroId } from '../../shared/game/heroes';
import {
  createSandbox,
  createSandboxWith,
  type DummyPractice,
  grantTrainingCard, stepSandbox, retryTrainingFight, setTrainingAloftHeight, setTrainingImmortal, setTrainingInfiniteEnergy, syncTrainingSkills,
} from '../../shared/game/sandbox';
import type { CardId } from '../../shared/game/cards';
import { activeTrainingCards, isFeaturedDeckset, restoreTrainingDecks, saveTrainingDeck, type TrainingDeckSelection, type SandboxDeckId } from '../../shared/game/sandboxDecks';
import { isBoss } from '../content/heroLooks';
import { deathHandoffMs } from './useFallenHeroes';
import type { CombatState } from '../../shared/game/types';
import { dummyHeroes, unlockedPracticeDeck, type UnlockAccess } from '../../shared/game/unlocks';

// --- TYPES ---
/**
 * The fight, a count of reshuffles (used as the view's key), and the
 * test deck every new fight is dealt from.
 */
type SandboxState = TrainingDeckSelection & {
  character: CharacterState;
  combat: CombatState | null;
  opening: CombatState | null;
  dummyPractice?: DummyPractice | undefined;
  retries: number;
  immortal: boolean;
  infiniteEnergy: boolean;
  grantedCards?: number;
  round: number;
  deck: CardId[];
  /** What the viewer has unlocked (null: admin, everything). */
  access: UnlockAccess;
  /**
   * The next horde, held back while the cleared field's deaths play out
   * (null when no clear is pending). bossFell picks the longer death.
   */
  pendingHorde: { combat: CombatState; bossFell: boolean } | null;
};

type SandboxEvent =
  | { type: 'act'; action: RunAction }
  | { type: 'custom'; id: string; seed: number }
  | { type: 'saveDeck'; id: string; name: string; cards: readonly CardId[]; editing: boolean; seed: number }
  | { type: 'retry' }
  | { type: 'grantCard'; card: CardId }
  | { type: 'nextHorde' }
  | { type: 'immortal'; enabled: boolean }
  | { type: 'infiniteEnergy'; enabled: boolean }
  | { type: 'aloftHeight'; height: number }
  | { type: 'leaveFight' }
  | { type: 'respec' }
  | { type: 'reshuffle'; seed: number }
  | {
      type: 'summon';
      seed: number;
      heroIds: readonly HeroId[];
      startsInPlace: boolean;
      storyMight?: number;
      dummyPractice?: DummyPractice;
      region?: number;
      blessings?: readonly (GodlyBlessingTier | 0)[];
    }
  | { type: 'deck'; seed: number; deckId: SandboxDeckId }
  | { type: 'access'; access: UnlockAccess };

// --- HELPERS ---
/**
 * The cards a fight deals: the picked custom deck, else the picked test
 * deck, or for a limited viewer (test decks are admin only) their
 * unlocked cards.
 */
const trainingSource = (selection: TrainingDeckSelection, access: UnlockAccess): SandboxDeckId | CardId[] =>
  selection.activeCustomId ? activeTrainingCards(selection)
    : access ? unlockedPracticeDeck(access) : selection.deckId;

/** The card list a fight's source deals (a test deck id resolves to its cards). */
const sourceCards = (selection: TrainingDeckSelection, access: UnlockAccess): CardId[] => {
  const source = trainingSource(selection, access);
  return typeof source === 'string' ? activeTrainingCards(selection) : source;
};

/** A fresh seed; practice fights don't need to be reproducible. */
const freshSeed = (): number => Math.floor(Math.random() * 2 ** 32);

// --- REDUCER ---
/** Routes combat inputs to the engine; other run actions are ignored. */
const reduce = (state: SandboxState, event: SandboxEvent): SandboxState => {
  const { character, round, access } = state;
  const source = trainingSource(state, access);
  const allowed = dummyHeroes(access);
  if (event.type === 'access' || event.type === 'immortal' || event.type === 'infiniteEnergy') {
    const nextAccess = event.type === 'access' ? event.access : access;
    const immortal = nextAccess === null && (event.type === 'immortal' ? event.enabled : state.immortal);
    const infiniteEnergy = nextAccess === null && (event.type === 'infiniteEnergy' ? event.enabled : state.infiniteEnergy);
    const applyFlags = (combat: CombatState) => setTrainingInfiniteEnergy(setTrainingImmortal(combat, immortal), infiniteEnergy);
    return { ...state, access: nextAccess, deck: sourceCards(state, nextAccess), immortal, infiniteEnergy,
      combat: state.combat && applyFlags(state.combat), opening: state.opening && applyFlags(state.opening) };
  }
  if (event.type === 'aloftHeight') {
    if (!state.combat || state.pendingHorde || state.combat.player.hp <= 0) return state;
    const combat = setTrainingAloftHeight(state.combat, event.height);
    if (combat === state.combat) return state;
    return { ...state, combat, opening: state.opening && setTrainingAloftHeight(state.opening, event.height) };
  }
  if (event.type === 'grantCard') {
    if (!state.combat || state.pendingHorde || access !== null) return state;
    const sequence = state.grantedCards ?? 0;
    const combat = grantTrainingCard(state.combat, event.card, access === null, sequence);
    return combat === state.combat ? state : { ...state, combat, grantedCards: sequence + 1 };
  }
  if (event.type === 'retry') {
    if (!state.combat || !state.opening || state.combat.player.hp > 0) return state;
    const combat = retryTrainingFight(state.opening, character);
    return { ...state, combat, pendingHorde: null, retries: state.retries + 1 };
  }
  // Dropping the fight sends the view back to the scenario picker.
  if (event.type === 'leaveFight') return { ...state, combat: null, opening: null, dummyPractice: undefined, pendingHorde: null };
  // The cleared field's deaths have played: march the held horde in.
  if (event.type === 'nextHorde') {
    return state.pendingHorde ? { ...state, combat: state.pendingHorde.combat, pendingHorde: null } : state;
  }
  if (event.type === 'reshuffle' || event.type === 'summon') {
    if (event.type === 'summon' && access !== null && event.heroIds.some(id => getCatalogHero(id).trainingOnly)) return state;
    const combat = event.type === 'reshuffle' ? createSandbox(event.seed, source, character.traits, character.equipment, character.traitNodes, allowed, character.skillPicks)
      : createSandboxWith(event.seed, event.heroIds, event.startsInPlace, source, character.traits, character.equipment, character.traitNodes, character.skillPicks, event.storyMight, event.dummyPractice, event.region, event.blessings);
    const fight = setTrainingInfiniteEnergy(setTrainingImmortal(combat, state.immortal), state.infiniteEnergy);
    return { ...state, combat: fight, opening: fight, dummyPractice: event.type === 'summon' ? event.dummyPractice : undefined, pendingHorde: null, round: state.combat ? round + 1 : round };
  }
  if (event.type === 'deck' || event.type === 'custom' || event.type === 'saveDeck') {
    let selection: TrainingDeckSelection;
    if (event.type === 'deck') selection = { ...state, activeCustomId: null, deckId: event.deckId };
    else if (event.type === 'custom') {
      if (!state.customDecks.some(saved => saved.id === event.id)) return state;
      selection = { ...state, activeCustomId: event.id };
    } else {
      selection = saveTrainingDeck(state, event.id, event.name, event.cards, event.editing);
      if (selection === state) return state;
    }
    const chosen = sourceCards(selection, access);
    if (!state.combat) return { ...state, ...selection, deck: chosen };
    const lineup = (state.dummyPractice && state.opening ? state.opening : state.combat).heroes;
    const heroes = lineup.map(unit => unit.heroId);
    // Keep each hero's Godly Blessing when the deck changes.
    const blessings = lineup.map(unit => unit.godlyBlessing ?? 0);
    const combat = createSandboxWith(event.seed, heroes, false, trainingSource(selection, access), character.traits, character.equipment, character.traitNodes, character.skillPicks, undefined, state.dummyPractice, undefined, blessings);
    const fight = setTrainingInfiniteEnergy(setTrainingImmortal(combat, state.immortal), state.infiniteEnergy);
    const height = state.combat.unifiedAloftHeight;
    const next = height === undefined ? fight : setTrainingAloftHeight(fight, height);
    return { ...state, ...selection, deck: chosen, combat: next, opening: next, pendingHorde: null, round: round + 1 };
  }
  const credited = character.highestVigor ?? character.traits.vigor;
  if (event.type === 'respec') {
    const next = respecTraits(character); // A respec also lifts the Save traits lock.
    return { ...state, character: next, combat: state.combat && syncCharacterCombat(state.combat, next, credited, undefined, character.highestVigorHp) };
  }
  const { action } = event;
  if (action.type === 'buySkill' || action.type === 'skillPath' || action.type === 'saveTraits') {
    const next = applyCharacterAction(character, action);
    return next === character ? state : { ...state, character: next,
      combat: state.combat && action.type !== 'saveTraits' ? syncTrainingSkills(state.combat, next) : state.combat };
  }
  if (action.type === 'setTraitNode' || action.type === 'setTraitPathRank' || action.type === 'setTraitRank' ||
      action.type === 'allocateTrait' || action.type === 'equipItem') {
    const next = applyCharacterAction(character, action);
    return next === character ? state : {
      ...state, character: next,
      combat: state.combat && syncCharacterCombat(state.combat, next, credited, undefined, character.highestVigorHp),
    };
  }
  const isCombatInput =
    action.type === 'playCard' ||
    action.type === 'skipWait' ||
    action.type === 'disarmTrap' ||
    action.type === 'golemIntercept' ||
    action.type === 'endTurn' ||
    action.type === 'move';
  if (!isCombatInput || !state.combat || state.pendingHorde) return state;
  const { combat, cleared } = stepSandbox(state.combat, action, state.dummyPractice ? [] : allowed);
  const equipment = (cleared ?? combat).player.equipment;
  const equippedCharacter = equipment && equipment !== character.equipment ? { ...character, equipment } : character;
  // Show the emptied field first; the horde follows once the deaths finish.
  if (cleared) return { ...state, character: equippedCharacter, combat: cleared, pendingHorde: { combat, bossFell: state.combat.heroes.some(isBoss) } };
  return combat === state.combat ? state : { ...state, character: equippedCharacter, combat };
};

// --- PRACTICE SAVE ---
const DECK_SAVE_KEY = 'villain-arc:practice:decks';
const PRACTICE_SAVE_KEY = 'villain-arc:practice:character';

/** Restores the practice character without touching a ranked run. */
const startPractice = (access: UnlockAccess): SandboxState => {
  let character: CharacterState;
  try {
    character = restoreCharacter(JSON.parse(localStorage.getItem(PRACTICE_SAVE_KEY) ?? 'null'), true);
  } catch {
    character = restoreCharacter(null, true);
  }
  character = { ...character, inventory: stockTrainingInventory(character), level: LEVEL_CAP, xp: 0 };
  let selection = restoreTrainingDecks(null);
  try { selection = restoreTrainingDecks(JSON.parse(localStorage.getItem(DECK_SAVE_KEY) ?? 'null')); }
  catch { /* Practice also works without browser storage. */ }
  // Retired picker presets remain available to legacy code; start the UI on a visible deckset.
  if (!isFeaturedDeckset(selection.deckId)) selection = { ...selection, deckId: 'starterSet' };
  const deck = sourceCards(selection, access);
  return { ...selection, access, character, deck, combat: null, opening: null, round: 0, retries: 0, immortal: false, infiniteEnergy: false, pendingHorde: null };
};

// --- HOOK ---
/** Returns the practice fight and functions to act or reroll the dummies. */
export const useSandbox = (access: UnlockAccess) => {
  const [state, send] = useReducer(reduce, access, startPractice);
  // Unlocks load after the menu opens; later fights use them.
  useEffect(() => send({ type: 'access', access }), [access]);
  useEffect(() => {
    try {
      localStorage.setItem(PRACTICE_SAVE_KEY, JSON.stringify(state.character));
    } catch {
      // Practice still runs in webviews where storage is unavailable.
    }
  }, [state.character]);

  // HORDE HANDOFF: let every death finish before the next horde arrives
  // (the same wait a run uses between waves).
  const { pendingHorde } = state;
  useEffect(() => {
    if (!pendingHorde) return;
    const timer = window.setTimeout(() => send({ type: 'nextHorde' }), deathHandoffMs(pendingHorde.bossFell));
    return () => window.clearTimeout(timer);
  }, [pendingHorde]);

  /** Sends one combat input to the sandbox engine. */
  const act = useCallback(
    (action: RunAction) => send({ type: 'act', action }),
    []
  );

  /** Rolls a brand-new set of dummies and a fresh hand. */
  const reshuffle = useCallback(
    () => send({ type: 'reshuffle', seed: freshSeed() }),
    []
  );

  /**
   * Starts a fight against chosen heroes (e.g. a test creature), marched
   * in as usual or (startsInPlace) already in their home lines.
   */
  const summon = useCallback(
    (heroIds: readonly HeroId[], startsInPlace = false, storyMight?: number, dummyPractice?: DummyPractice, region?: number, blessings?: readonly (GodlyBlessingTier | 0)[]) =>
      send({ type: 'summon', seed: freshSeed(), heroIds, startsInPlace, ...(storyMight !== undefined && { storyMight }), ...(dummyPractice && { dummyPractice }), ...(region !== undefined && { region }), ...(blessings && { blessings }) }),
    []
  );

  /** Deals a new fight from a themed test deck, against the same dummies. */
  const pickDeck = useCallback(
    (deckId: SandboxDeckId) =>
      send({ type: 'deck', seed: freshSeed(), deckId }),
    []
  );

  const { customDecks, activeCustomId, deckId } = state;
  useEffect(() => {
    try { localStorage.setItem(DECK_SAVE_KEY, JSON.stringify({ customDecks, activeCustomId, deckId })); }
    catch { /* Keep the editor usable when storage is disabled. */ }
  }, [customDecks, activeCustomId, deckId]);
  const pickCustomDeck = useCallback((id: string) => send({ type: 'custom', id, seed: freshSeed() }), []);
  const saveCustomDeck = useCallback((name: string, cards: readonly CardId[], id?: string) =>
    send({ type: 'saveDeck', name, cards: [...cards], id: id ?? crypto.randomUUID(), editing: id !== undefined, seed: freshSeed() }), []);
  const grantCard = useCallback((card: CardId) => send({ type: 'grantCard', card }), []);
  const retry = useCallback(() => send({type: 'retry'}), []);
  /** Ends the current fight and returns to the scenario picker. */
  const leaveFight = useCallback(() => send({ type: 'leaveFight' }), []);
  const respec = useCallback(() => send({ type: 'respec' }), []);
  const setImmortal = useCallback((enabled: boolean) => send({ type: 'immortal', enabled }), []);
  const setInfiniteEnergy = useCallback((enabled: boolean) => send({ type: 'infiniteEnergy', enabled }), []);
  const setAloftHeight = useCallback((height: number) => send({ type: 'aloftHeight', height }), []);
  return { ...state, setImmortal, setInfiniteEnergy, setAloftHeight, retry, leaveFight, respec, act, reshuffle, summon, pickDeck, pickCustomDeck, saveCustomDeck, grantCard } as const;
};

