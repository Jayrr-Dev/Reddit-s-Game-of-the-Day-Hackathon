import { CURIO_DECK_WAGERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const ALBUM_CURIOS: readonly StoryCurio[] = [{
  id: 'curio-a-petition-without-witnesses', title: 'A Petition Without Witnesses', rarity: 'Epic',
  since, region: 'Threefold Reach', art: 'cathedral',
  description: 'There is a place to lay a petition. There is nowhere for a witness to stand.',
  choices: [
    { label: 'Leave a Mark', detail: 'Choose a card to keep beyond this run.',
      cost: { kind: 'gold', amount: 85 }, effect: { kind: 'albumTransfer' },
      outcome: 'Your mark sinks into the page. The card stays there when you lift your hand.' },
    { label: 'Burn the Petition', detail: 'Hold the corner over the lamp.',
      effect: { kind: 'openingGuard', amount: 50, fights: 3 },
      outcome: 'The paper folds into itself. A thin line of ash settles on your shoulders.' },
  ],
}, {
  id: 'curio-the-card-altar', title: 'The Card Altar', rarity: 'Epic',
  since, art: 'ruins',
  description: 'The grooves in the slab are narrower than the cards.',
  choices: [
    { label: 'Make an Offering', detail: 'Choose two cards to lay in the grooves.',
      destroyCopies: { count: 2, eligibility: 'runOnly' },
      effect: { kind: 'offeringCard', cards: ['graveGlass', 'paperOath', 'cinderMirror'] },
      outcome: 'The first leaves turn to ash. Three others rise through the grooves.' },
    { label: 'Put a Card in the Hell Coffin', detail: 'Choose a card to keep beyond this run.',
      cost: { kind: 'gold', amount: 45 }, effect: { kind: 'albumTransfer' },
      outcome: 'The stone closes around the card, leaving its outline in the dust.' },
  ],
}];
