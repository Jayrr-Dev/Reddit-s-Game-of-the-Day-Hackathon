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

export const LEDGER_UNDER_WEIR_CURIO = {
  id: 'plan-gilded-lowlands-the-ledger-under-the-weir',
  title: 'The Ledger Under the Weir', region: 'Gilded Lowlands', rarity: 'Epic', art: 'ruins', since,
  description: 'Pella leans on the sluice lever. Below her, a coin turns in the reeds.',
  speaker: { name: 'Pella Reed', opening: 'I can cancel a debt. I cannot cancel who saw it.' },
  choices: [
    { label: 'Hand Pella the Receipt', detail: '', outcome: 'The paper goes into the weir. Pella closes your fingers around what you chose.', pellaReceipt: 'consume', effect: { kind: 'pellaRingOffer' } },
    { label: 'Open the Toll Chest', detail: '', outcome: 'The money is dry. The old iron clasp leaves a mark on your palm.', curseFamily: 'War', effect: { kind: 'gold', amount: 72 } },
  ],
} satisfies StoryCurio;
