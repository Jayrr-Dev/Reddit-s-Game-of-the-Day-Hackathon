import type { CharacterState } from './character.ts';
import { AZRAELS_REMEMBRANCE, equipmentItem } from './equipmentCatalog.ts';
import { isLastRegion, STORY_CURIO_PACT_CONQUEST_VERSION } from './conquestAreas.ts';
import type { RunState } from './run.ts';

export const MIND_STONE_TITLE = 'Mind Stone';
export const MIND_STONE_INTRO = 'A stone glows through the ash. They said it could break the haze of the mind.';
export const MIND_STONE_CHOICES = [
  { id: 'remember', label: 'Remember Me', flavor: 'The iron warms against your palm.' },
  { id: 'listen', label: 'Listen to the Echo', flavor: 'A voice speaks from inside the stone.' },
  { id: 'leave', label: 'Leave the Stone', flavor: 'Let the ash close over it.' },
] as const;
export type MindStoneChoice = (typeof MIND_STONE_CHOICES)[number]['id'];
export const MIND_STONE_RESULTS: Record<MindStoneChoice, string> = {
  remember: 'You remember shaping the ring for Azrael. The iron looks the same. Your rage is no longer nameless.',
  listen: 'A voice starts to speak your old name. The ash swallows the rest.',
  leave: 'The light fades as you turn away.',
};

export function isMindStoneChoice(value: unknown): value is MindStoneChoice {
  return MIND_STONE_CHOICES.some(choice => choice.id === value);
}

/** Same final arena and region as The Last Seal; never a random Curio. */
export function canFindMindStone(state: Pick<RunState, 'area' | 'stop' | 'phase' | 'conquestVersion'>) {
  return state.phase.kind === 'sealing' && state.area?.site.kind === 'capital' &&
    isLastRegion(state.stop) && (state.conquestVersion ?? 0) >= STORY_CURIO_PACT_CONQUEST_VERSION;
}

export function canRememberWithIronRing(character: CharacterState) {
  return character.inventory.some(item => item.id === 'iron-ring') &&
    !character.inventory.some(item => item.id === AZRAELS_REMEMBRANCE);
}

/** Replace the original in its existing slot if worn, never grant a second ring. */
export function transformIronRing(character: CharacterState): CharacterState {
  if (!canRememberWithIronRing(character)) return character;
  const ring = equipmentItem(AZRAELS_REMEMBRANCE)!;
  return {
    ...character,
    inventory: character.inventory.map(item => item.id === 'iron-ring' ? { id: ring.id, name: ring.name, slot: ring.slot } : item),
    equipment: { ...character.equipment, rings: character.equipment.rings.map(id => id === 'iron-ring' ? ring.id : id) },
  };
}

export function resolveMindStone(state: RunState, choice: MindStoneChoice): RunState {
  if (!canFindMindStone(state) || state.phase.kind !== 'sealing' || state.phase.mindStoneChoice) return state;
  const character = choice === 'remember' ? transformIronRing(state.character) : state.character;
  if (choice === 'remember' && character === state.character) return state;
  return { ...state, character, phase: { ...state.phase, mindStoneChoice: choice },
    ...(choice === 'remember' && { transformedIronRing: true as const }) };
}
