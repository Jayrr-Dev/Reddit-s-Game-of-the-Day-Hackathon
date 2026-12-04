import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const UNMARKED_DOOR_CURIO = {
  id: 'plan-world-summit-the-last-unmarked-door',
  title: 'The Last Unmarked Door',
  rarity: 'Legendary',
  region: 'World Summit',
  siteName: "Heaven's Gate",
  art: 'summit',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'There is no keyhole. Istra still listens at the latch.',
  speaker: { name: 'Istra Vale', opening: 'I keep the service stair, not the great gate. They never asked me what the difference was.' },
  choices: [{
    label: 'Ask Istra to Break the Seal',
    detail: 'Stand with her while she breaks the wax.',
    curseFamily: 'Death',
    effect: { kind: 'holyRelicChoice' },
    outcome: 'Istra closes the door without looking at what you carry out. “I counted the steps, not your hands.”',
  }, {
    label: 'Sign the Seal Shut',
    detail: 'Put your mark on the door without opening it.',
    effect: { kind: 'healFull' },
    outcome: 'The wax takes your mark. Istra sits beside you until the cold leaves your bones.',
  }],
} as const satisfies StoryCurio;