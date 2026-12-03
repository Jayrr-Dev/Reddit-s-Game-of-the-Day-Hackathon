import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

const since = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;

// --- EVENT DECKSET UTILITY ENCOUNTERS ---
// Exact fixed rewards; Leave is provided by the common story encounter.
export const EVENT_COMMON_UTILITY_CURIOS = [
  {
    id: 'plan-glacier-march-snow-blind',
    title: 'Snow Blind', region: 'Glacier March', rarity: 'Common', art: 'snow', since,
    description: 'Behind the split antler, the white stops hurting.',
    choices: [
      { label: 'Take the Antler Slits', detail: '', outcome: 'Through the narrow slits, even the far ridge has an edge again.', effect: { kind: 'card', card: 'snowSlits' } },
    ],
  },
  {
    id: 'plan-gilded-lowlands-scythe-in-the-thatch',
    title: 'Scythe in the Thatch', region: 'Gilded Lowlands', rarity: 'Common', art: 'roadside', since,
    description: 'The little blade has put in an honest season. It has one more cut in it.',
    choices: [
      { label: 'Take Down the Blade', detail: '', outcome: 'The straw lets go. The little edge still catches the light.', effect: { kind: 'card', card: 'reedSickle' } },
    ],
  },
  {
    id: 'plan-veiled-wilds-three-before-the-rain',
    title: 'Three Before the Rain', region: 'Veiled Wilds', rarity: 'Common', art: 'forest', since,
    description: 'Three pods are out of the rain. Whoever put them there only cut one wick.',
    choices: [
      { label: 'Lift the Reed Pod', detail: '', outcome: 'The pod opens along a pale seam. A dry wick rests inside.', effect: { kind: 'card', card: 'reedWick' } },
      { label: 'Lift the Thorn Pod', detail: '', outcome: 'The husk bristles against your palm. You wrap it before it can draw blood.', effect: { kind: 'card', card: 'thornHusk' } },
      { label: 'Lift the Clay Pod', detail: '', outcome: 'The shell closes around your knuckles, cool and hard as river clay.', effect: { kind: 'card', card: 'clayShell' } },
    ],
  },
  {
    id: 'plan-dawnfire-basin-glasswing-flask',
    title: 'Glasswing Flask', region: 'Dawnfire Basin', rarity: 'Common', art: 'dunes', since,
    description: 'The flask is shaped like a bird with one wing folded.',
    choices: [
      { label: 'Pocket the Flask', detail: '', outcome: 'You lift the bird from the kiln ledge. A little steam escapes its beak.', effect: { kind: 'card', card: 'glasswingFlask' } },
    ],
  },
  {
    id: 'plan-twin-eclipse-range-a-cold-farrier',
    title: 'A Cold Farrier', region: 'Twin Eclipse Range', rarity: 'Common', art: 'summit', since,
    description: 'The anvil is top-heavy. The shoe in its tongs has never touched a hoof.',
    choices: [
      { label: 'Wrap the Tongs', detail: '', outcome: 'The shoe falls into the frost. You wind the leather around the cold iron.', effect: { kind: 'card', card: 'roostTongs' } },
    ],
  },
  {
    id: 'plan-world-summit-white-ember',
    title: 'White Ember', region: 'World Summit', rarity: 'Common', art: 'cathedral', since,
    description: "A sliver of light burns between the tongs. The wood beneath hasn't even browned.",
    choices: [
      { label: 'Lift the Ember', detail: '', outcome: 'You tip the sliver into a flask. It burns white through the glass.', effect: { kind: 'card', card: 'whiteEmberFlask' } },
      { label: 'Close the Grate', detail: '', outcome: 'The grate settles. The white light narrows to a thread.', effect: { kind: 'none' } },
    ],
  },
] satisfies readonly StoryCurio[];
