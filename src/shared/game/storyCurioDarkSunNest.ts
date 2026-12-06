import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import { ECLIPSE_SHELL } from './equipmentCatalog.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const id = 'plan-twin-eclipse-range-a-nest-for-the-dark-sun';
const sheltered = 'curio-dark-sun-sheltered-hatch';
const exposed = 'curio-dark-sun-exposed-hatch';
const scene = { title: 'A Nest for the Dark Sun', rarity: 'Legendary', region: 'Twin Eclipse Range',
  art: 'summit', since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } as const;
const totalitySites = ['Dragon Roost', 'Mountain Pass'] as const;

export const DARK_SUN_NEST_CHAIN: ChainDefinition = {
  id, expireOnRegionExit: true,
  entry: {
    sites: ['Eclipse Dominion', 'Dragon Roost'],
    event: { ...scene, id, description: 'The hatchling turns its head when the sun goes black.',
      speaker: { name: 'Tovin Ashwing', opening: 'Keep your shadow off the nest. It is cold enough up here.' },
      choices: [
        { label: 'Shelter the Nest', detail: '', cost: { kind: 'gold', amount: 100 }, effect: { kind: 'none' },
          outcome: 'Tovin knots the last corner of the canopy. “Hold that. The little one can hear the cloth.”' },
        { label: 'Watch the Shadow Pass', detail: '', effect: { kind: 'none' },
          outcome: 'Tovin leaves one hand on the rim. “Then we wait and see which of us it notices.”' },
      ] },
    choices: { 0: { kind: 'pending', stageId: sheltered }, 1: { kind: 'pending', stageId: exposed } },
  },
  followUps: [{
    sites: totalitySites,
    event: { ...scene, id: sheltered, description: 'A pinprick of light watches from the split shell.',
      speaker: { name: 'Tovin Ashwing', opening: 'It was warm enough in the end. Give it your hand.' },
      choices: [{ label: 'Lift the Hatchling', detail: '', effect: { kind: 'card', card: 'lanternWhelp' },
        outcome: '“Mind the wing,” Tovin whispers. The little flame settles against your wrist.' }] },
    choices: { 0: { kind: 'end' } },
  }, {
    sites: totalitySites,
    event: { ...scene, id: exposed, description: 'The nest is empty. A red edge lights the break in the shell.',
      choices: [{ label: 'Carry Off the Shell', detail: '', effect: { kind: 'fixedEquipment', id: ECLIPSE_SHELL },
        curseFamily: 'Death', hideWithoutCurse: true,
        outcome: 'The shell breaks without a sound. Its shadow closes around your finger.' }] },
    choices: { 0: { kind: 'end' } },
  }],
};