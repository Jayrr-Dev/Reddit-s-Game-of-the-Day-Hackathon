import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import { RESPEC_ITEM } from './items.ts';
import type { StoryCurio } from './storyCurios.ts';

export const UNPAID_CROSSING_CURIO = {
  id: 'plan-gilded-lowlands-the-unpaid-crossing',
  title: 'The Unpaid Crossing', region: 'Gilded Lowlands', rarity: 'Rare', art: 'ruins', since,
  siteMap: 'River Bridge', requiresPellaReceipt: true,
  description: 'A candle gutters at the toll cage.',
  speaker: { name: 'Pella Reed', opening: 'There is no name on the last receipt.' },
  choices: [
    { label: 'Burn the Receipt', detail: '', outcome: 'The names go up the chimney. Pella sets the excess toll beside the candle.', pellaReceipt: 'consume', effect: { kind: 'gold', amount: 65 } },
    { label: 'Return the Ledger', detail: '', outcome: 'The widows paid twice. Pella closes the ledger before you can read one name.', pellaReceipt: 'consume', cost: { kind: 'gold', amount: 35 }, effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 1 } },
  ],
} satisfies StoryCurio;
