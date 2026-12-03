import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import { FERRYMAN_DUE } from './equipmentCatalog.ts';
import type { StoryCurio } from './storyCurios.ts';

export const DEBT_BENEATH_TOLL_CURIO = {
  id: 'plan-gilded-lowlands-the-debt-beneath-the-toll',
  title: 'The Debt Beneath the Toll',
  rarity: 'Legendary',
  region: 'Gilded Lowlands',
  siteName: 'Late Toll Bridge',
  approach: { map: 'Old Aqueduct', regionStep: 2 },
  art: 'roadside',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'A path under the last aqueduct arch leads to a toll bridge. Someone paid for the next traveler. Someone wrote it down.',
  speaker: { name: 'Pella Reed', opening: "I'm from the Reedbank mills. We count flour by the sack. The tollman counted the same child twice." },
  choices: [{
    label: 'Return the Ledger',
    detail: 'Settle the missing refunds at the toll window.',
    cost: { kind: 'gold', amount: 250 },
    effect: { kind: 'fixedEquipment', id: FERRYMAN_DUE },
    outcome: "Aye. The next traveler gets across. Here, take the ring. It's the stamp they used on the receipts.",
  }, {
    label: 'Claim the Unpaid Debts',
    detail: 'Put your name in the collector’s place.',
    curseFamily: 'Famine',
    effect: { kind: 'gold', amount: 290 },
    outcome: "You sound just like him. Do you hear the bell? The next traveler is yours to reckon with.",
  }, {
    label: 'Burn the Record',
    detail: 'Feed two non-starter, non-quest cards to the flame. They will be destroyed for this run.',
    destroyCopies: { count: 2, eligibility: 'nonstarter' },
    effect: { kind: 'healFull' },
    outcome: "Ash won't tell me who he cheated. Still, the bridge hasn't felt this warm in years.",
  }],
} as const satisfies StoryCurio;