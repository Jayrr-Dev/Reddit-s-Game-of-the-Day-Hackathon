import type { CardId } from './cards.ts';
import type { SinCurioScene } from './sinCurios.ts';

type QuestDraft = {
  title: string;
  trigger: string;
  objective: string;
  offer: string;
  turnIn: string;
  card: CardId;
};
type QuestLine = readonly [epic: QuestDraft, legendary: QuestDraft];

/** Review only. The encounter engine does not read or activate this catalogue. */
export const SIN_QUEST_DRAFTS = {
  greed: [
    { title: 'Good for Gold', trigger: 'Enter an Inn or Shop with at least 200 unspent run Gold.',
      objective: 'Spend 150 run Gold on Shop purchases after accepting.',
      offer: 'Gold in a pouch does me no good. Put it to work.', turnIn: 'See? It likes me better.',
      card: 'sinGreedEpic' },
    { title: 'The King’s Cut', trigger: 'Claim Gilded Advance, then enter an Inn or Shop with 500 unspent run Gold.',
      objective: 'Earn 400 more Gold from victories without spending any in between. Spending resets this counter.',
      offer: 'Let it pile up. I want to hear it fall.', turnIn: 'A fine sound. Almost worth parting with this.',
      card: 'sinGreedLegendary' },
  ],
  sloth: [
    { title: 'In No Hurry', trigger: 'Enter an Inn or Shop at level 4 or higher.',
      objective: 'Choose Rest at two different rest sites after accepting. Exploring and stashing do not count.',
      offer: 'Sit. Then find another place to sit.', turnIn: 'Good. Thou hast learned to stop.',
      card: 'sinSlothEpic' },
    { title: 'Not an Inch', trigger: 'Claim Stone Sleep, then enter an Inn or Shop at level 10 or higher.',
      objective: 'Win two battles without changing your own position. Count whole battles, not individual waves.',
      offer: 'Stay put. Let them tire first.', turnIn: 'Still here. Good.',
      card: 'sinSlothLegendary' },
  ],
  envy: [
    { title: 'What They Have', trigger: 'Enter an Inn or Shop with at least three distinct, non-Basic card names in your run deck.',
      objective: 'Acquire two different cards that apply Poison. Cards already in the deck when you accepted do not count.',
      offer: 'Look what they have. Bring me their venoms.', turnIn: 'Let me see. No, keep it. I have one already.',
      card: 'sinEnvyEpic' },
    { title: 'Borrowed Splendor', trigger: 'Claim Green Hunger and clear three of the nine region bosses (33%), then enter an Inn or Shop.',
      objective: 'Apply Poison to five different enemies after accepting. Reapplying to the same enemy does not count.',
      offer: 'They envy our table. Let them taste it.', turnIn: 'A gift they could not keep.',
      card: 'sinEnvyLegendary' },
  ],
  pride: [
    { title: 'A Worthy Name', trigger: 'Enter an Inn or Shop after defeating a city boss in this run.',
      objective: 'Defeat a different city boss after accepting.',
      offer: 'One victory is a rumor. Give them a second.', turnIn: 'Now they have a name worth remembering.',
      card: 'sinPrideEpic' },
    { title: 'None Above', trigger: 'Claim King’s Challenge and clear four region bosses, then enter an Inn or Shop.',
      objective: 'Land the killing blow on the next region boss with direct Melee or Ranged card damage. Affliction ticks do not count.',
      offer: 'No poison. No waiting. Let thy own hand end it.', turnIn: 'That is how a champion falls.',
      card: 'sinPrideLegendary' },
  ],
  lust: [
    { title: 'A Silken Word', trigger: 'Enter an Inn or Shop with at least one card that applies Bleed.',
      objective: 'Apply Bleed to six different enemies after accepting. Reapplying to the same enemy does not count.',
      offer: 'One cut is all I ask. Then another.', turnIn: 'See how readily they give it?',
      card: 'sinLustEpic' },
    { title: 'The Scarlet Thread', trigger: 'Claim Silken Hex, then enter an Inn or Shop with three cards that apply Bleed.',
      objective: 'Have at least three enemies Bleeding at the same time. Do this in two different battles.',
      offer: 'One thread will do. Pull, and watch the others follow.', turnIn: 'How neatly they came undone.',
      card: 'sinLustLegendary' },
  ],
  gluttony: [
    { title: 'An Acquired Taste', trigger: 'Enter an Inn or Shop with two cards in your deck that apply an Affliction.',
      objective: 'Defeat six enemies that have at least one Affliction when they die.',
      offer: 'Season them first. I refuse to eat plain.', turnIn: 'Better. Bring more next time.',
      card: 'sinGluttonyEpic' },
    { title: 'No Scraps', trigger: 'Claim Hungry Maw, then enter an Inn or Shop after restoring HP in three different battles.',
      objective: 'Consume at least 20 Affliction stacks with card effects after accepting. Natural decay does not count.',
      offer: 'All of it. Leave nothing on the plate.', turnIn: 'Empty. At last.',
      card: 'sinGluttonyLegendary' },
  ],
  wrath: [
    { title: 'Red Trail', trigger: 'Enter an Inn or Shop after defeating ten enemies in this run.',
      objective: 'Defeat ten more enemies after accepting, including one in a skirmish.',
      offer: 'Ten more. Let them hear you coming.', turnIn: 'Keep going.',
      card: 'sinWrathEpic' },
    { title: 'Ashes to Ashes', trigger: 'Claim Red Verdict and clear two region bosses, then enter an Inn or Shop.',
      objective: 'Defeat a Guardian Angel after accepting. No extra restriction on how it dies.',
      offer: 'Take the fight to Heaven.', turnIn: 'One less gate between us.',
      card: 'sinWrathLegendary' },
  ],
} as const satisfies Record<SinCurioScene, QuestLine>;

export const SIN_CARD_SET = Object.values(SIN_QUEST_DRAFTS).flatMap(line => line.map(quest => quest.card));
