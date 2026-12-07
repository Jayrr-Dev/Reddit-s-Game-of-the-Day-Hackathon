// ===================================================================
// VITAL BOON CURIOS
// Sam (2026-12-07): artifacts that give a massive max HP boost (as a
// percent of max HP) and a sand-themed Guard boost. Each event offers
// its artifact for a real HP cost, or a modest safe option.
// Only Story runs from VITAL_BOONS_CONQUEST_VERSION roll these.
// ===================================================================
import { VITAL_BOONS_CONQUEST_VERSION as since } from '../constants/vitalBoons.ts';
import type { StoryCurio } from './storyCurios.ts';

// --- EVENTS ---
export const VITAL_BOON_CURIOS = [
  {
    id: 'epic-global-the-ossuary-choir', title: 'The Ossuary Choir', rarity: 'Epic', since,
    art: 'roadside',
    description: 'Bones are stacked to the roof of the chapel. One rib still hums the hymn it was buried with.',
    choices: [
      { label: 'Take the Singing Rib', detail: 'Let the hymn into your own bones.', cost: { kind: 'hp', amount: 15 },
        effect: { kind: 'curioArtifact', artifact: 'seraphsMarrow' },
        outcome: 'The hymn moves into your own bones. They grow heavier, and harder to break.' },
      { label: 'Join the Last Verse', detail: 'Sing with the dead and rest a while.', effect: { kind: 'heal', amount: 20 },
        outcome: 'Your voice is wrong for the hymn. The chapel forgives you anyway.' },
    ],
  },
  {
    id: 'epic-dawnfire-basin-the-glass-that-holds-the-sand', title: 'The Glass That Holds the Sand', rarity: 'Epic', since,
    region: 'Dawnfire Basin', art: 'dunes',
    description: 'A great hourglass lies half buried. The sand inside falls sideways, toward whoever stands closest.',
    choices: [
      { label: 'Lift the Hourglass', detail: 'Hold the glass and let the sand choose you.', cost: { kind: 'hp', amount: 12 },
        effect: { kind: 'curioArtifact', artifact: 'basinHourglass' },
        outcome: 'The glass cuts your palm. The sand climbs out of it and settles over your skin like mail.' },
      { label: 'Fill Your Pockets', detail: 'Scoop the spill and leave the glass.', effect: { kind: 'gold', amount: 50 },
        outcome: 'Some of it is sand. Some of it is not.' },
    ],
  },
] as const satisfies readonly StoryCurio[];
