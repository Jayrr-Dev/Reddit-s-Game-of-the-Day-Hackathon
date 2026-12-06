import { FIERY_CORRUPTION_CONQUEST_VERSION, KEMOR_QUEST_CONQUEST_VERSION as version } from './conquestAreas.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

export const KEMOR_QUEST_START_REGION = 'Astral Highlands';
export const KEMOR_QUEST_REGION = 'Dawnfire Basin';
export const KEMOR_QUEST_ID = 'dawnfire-a-sun-that-casts-no-shadow';
export const KEMOR_QUEST_LEDGER = KEMOR_QUEST_ID + '-ledger';
export const KEMOR_QUEST_GATE = KEMOR_QUEST_ID + '-gate';
export const KEMOR_QUEST_ROOM = 933;
export const KEMOR_QUEST_MIGHT = 3;
const route = 'The Sunless Trail';
const scene = { region: KEMOR_QUEST_REGION, rarity: 'Legendary', art: 'dunes', since: version } as const;

// --- DAWNFIRE BASIN QUEST ---
// A dedicated map trail, not a random Curio or a replacement for Pride.
export const KEMOR_QUEST_CHAIN = {
  id: KEMOR_QUEST_ID,
  entry: {
    sites: [route],
    event: {
      ...scene, region: KEMOR_QUEST_START_REGION, art: 'starfall', id: KEMOR_QUEST_ID, title: 'A Sun That Casts No Shadow',
      description: 'Najet Sunclay is taking her water jars home to Dawnfire. She sets one down where a second shadow points against the noon light.',
      speaker: { name: 'Najet Sunclay', opening: 'It does that every day now. The water below it is still cold.' },
      choices: [{
        label: 'Follow the Second Shadow', detail: '', effect: { kind: 'none' },
        outcome: 'The shadow crosses the salt without moving. Where it ends, someone has buried a strip of kiln glass.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId: KEMOR_QUEST_LEDGER } },
  },
  followUps: [
    {
      sites: [route],
      event: {
        ...scene, id: KEMOR_QUEST_LEDGER, title: 'The Prince’s Ledger',
        description: 'The glass fits a black ledger. A seal of Hell signs the first page. Pressed into the wax beside it are a feather and a captain’s signet. A different hand has circled every road that still leads to Heaven.',
        choices: [{
          label: 'Read Beneath the Seal', detail: '', effect: { kind: 'none' },
          outcome: 'Below Xatan’s seal, someone has written: “Father, for the last time, I did not ask your leave.” A second line marks a gate below the Basin.',
        }],
      },
      choices: { 0: { kind: 'pending', stageId: KEMOR_QUEST_GATE } },
    },
    {
      sites: [route],
      event: {
        ...scene, art: 'ruins', id: KEMOR_QUEST_GATE, title: 'The Gate Beneath Noon',
        description: 'Beyond the gate, a black sun hangs over the Basin. A figure in a crimson crown waits beneath it.',
        speaker: { name: 'Kemor', opening: 'Your wrath is admirable. However, it does not decide the fate of Heaven. It’s mine to conquer.' },
        choices: [{
          label: 'Step Across the Threshold', detail: '', effect: { kind: 'kemorDuel' },
          outcome: 'Kemor folds his wings and inclines his head. “I had hoped you would live long enough to understand, Lord of Wrath. Perhaps you still will.” The gate opens behind him. A burning seal drops from the ledger, but it is not the one that closed the sun.',
        }],
      },
      choices: { 0: { kind: 'end' } },
    },
  ],
} satisfies ChainDefinition;


// A triggered Dev preview, never a pick from the ordinary pool.
export const KEMOR_GATE_PREVIEW = {
  ...KEMOR_QUEST_CHAIN.followUps[1]!.event,
  since: FIERY_CORRUPTION_CONQUEST_VERSION, triggered: true,
  choices: [{ ...KEMOR_QUEST_CHAIN.followUps[1]!.event.choices[0]!,
    outcome: 'Kemor folds his wings and inclines his head. “I had hoped you would live long enough to understand, Lord of Wrath. Perhaps you still will.” In the dark behind him, the sun leaves its imprint on the stone.' }],
} as const satisfies import('./storyCurios.ts').StoryCurio;


export const KEMOR_FOLLOWUP_ID = 'twin-eclipse-the-sun-that-must-stand';
export const KEMOR_FOLLOWUP_LENS = KEMOR_FOLLOWUP_ID + '-lens';
export const KEMOR_FOLLOWUP_REGION = 'Twin Eclipse Range';

// --- FOLLOW-UP QUEST ---
// Defeating Kemor opens this separate trail on the next region's maps.
export const KEMOR_FOLLOWUP_CHAIN = {
  id: KEMOR_FOLLOWUP_ID,
  expireOnRegionExit: true,
  entry: {
    sites: [route],
    event: {
      ...scene, region: KEMOR_FOLLOWUP_REGION, art: 'summit', id: KEMOR_FOLLOWUP_ID, title: 'The Sun That Must Stand',
      description: 'An angel sits beneath a broken mirror. He has folded one wing around a cold lens to keep it out of the snow.',
      speaker: { name: 'A Wounded Keeper', opening: 'A human captain carried me this far under Kemor’s seal. He told me to keep the lens facing Heaven. Neither of us asked why.' },
      choices: [{
        label: 'Take the Keeper’s Burden', detail: '', effect: { kind: 'none' },
        outcome: 'The keeper unwraps the lens. His hands are open before yours touch it.',
      }],
    },
    choices: { 0: { kind: 'pending', stageId: KEMOR_FOLLOWUP_LENS } },
  },
  followUps: [{
    sites: [route],
    event: {
      ...scene, region: KEMOR_FOLLOWUP_REGION, art: 'summit', id: KEMOR_FOLLOWUP_LENS, title: 'The Unbroken Lens',
      description: 'The lens fits a cradle on the ridge. Behind it, dawn burns white. Through it, the sun is black at the edges.',
      choices: [
        { label: 'Turn the Lens to Heaven', detail: '', effect: { kind: 'card', card: 'corruptedSun' },
          outcome: 'The cradle turns. Heaven’s light remains, but a second sun opens in the glass. You close your hand around its reflection.' },
        { label: 'Shatter the Lens', detail: '', effect: { kind: 'none' },
          outcome: 'The glass slides down the ridge in bright pieces. Far above, the light does not change.' },
      ],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
} satisfies ChainDefinition;
