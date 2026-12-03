import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

/** Late Story only; irreversible deck bids reveal the equipment after payment. */
export const BLACK_AUCTION_CURIO = {
  id: 'plan-global-the-black-auction',
  title: 'The Black Auction',
  rarity: 'Legendary',
  art: 'ruins',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  firstRegionIndex: 6,
  minimumRegionBossWins: 1,
  description: 'No auctioneer. A second shadow raises a hand. The losers leave with the same mark on their palms.',
  choices: [{
    label: "Raise Your Shadow's Hand",
    detail: 'Lose the bid and leave marked.',
    cost: { kind: 'gold', amount: 240 },
    effect: { kind: 'goldWager', chance: 50, gross: 500, missCurse: 'Famine', miss: 'The second hand goes higher. By the time yours lowers, there is a mark inside it.' },
    outcome: 'Every shadow lowers its hand. The purse slides to you without a sound.',
  }, {
    label: 'Buy the Sealed Lot',
    detail: 'Take the lot with both seals intact.',
    cost: { kind: 'gold', amount: 250 },
    effect: { kind: 'worldItem', item: 'hex-box', quantity: 2 },
    outcome: 'Two latches click. The seals neither split nor soften.',
  }, {
    label: 'Lay Down Your Best Cards',
    detail: 'Offer two Epic or Legendary cards.',
    destroyCopies: { count: 2, eligibility: 'epicPlus' },
    effect: { kind: 'legendaryEquipmentOffer' },
    outcome: 'The other piece slides out of the candlelight before you can look back.',
  }],
} as const satisfies StoryCurio;

