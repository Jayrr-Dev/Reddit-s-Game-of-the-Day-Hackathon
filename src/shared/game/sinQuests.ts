import type { CardId } from './cards.ts';
import type { SinCurioScene } from './sinCurios.ts';
import { WRATH_DIALOGUE } from './wrathDialogue.ts';

type QuestDraft = {
  title: string;
  trigger: string;
  objective: string;
  offer: string;
  turnIn: string;
  card: CardId;
};
type QuestLine = readonly [epic: QuestDraft, legendary: QuestDraft];

export const WRATH_SECRET_KEY = 'Wraith’s Secret Boss Key';

export const WRATH_MEETING_REQUIREMENT = 'Have at least 3 active Curses, including at least 1 Conquest Curse.';

export const ENVY_TOME_REQUIREMENT = 10;

/** Quest Library copy, also shared by live quest encounters. */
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
    { title: 'What They Have', trigger: 'Enter an Inn or Shop with at least ' + ENVY_TOME_REQUIREMENT + ' Tomes of Regret in your inventory.',
      objective: 'Acquire two different cards that apply Poison. Cards already in the deck when you accepted do not count.',
      offer: 'All those pages, and still you want what they have. Bring me two different venoms. I wonder which one suits you.',
      turnIn: 'Keep your books. You cannot undo a taste. This one is yours.',
      card: 'sinEnvyEpic' },
    { title: 'Borrowed Splendor', trigger: 'Claim Green Hunger and clear three of the nine region bosses (33%), then enter an Inn or Shop.',
      objective: 'Apply Poison to five different enemies after accepting. Reapplying to the same enemy does not count.',
      offer: 'They envy our table. Let them taste it.', turnIn: 'A gift they could not keep.',
      card: 'sinEnvyLegendary' },
  ],
  pride: [
    { title: 'A Worthy Name', trigger: 'Enter an Inn or Shop after defeating a secret boss in this run.',
      objective: 'Defeat a different secret boss after accepting.',
      offer: 'Anyone can take a city and call himself a king. Go where no banners fly. Let me see what thou canst best there.', turnIn: 'No crowd to cheer thee, and still thou went. That is worth something.',
      card: 'sinPrideEpic' },
    { title: 'None Above', trigger: 'Claim King’s Challenge and defeat four region bosses and four secret bosses in this run, then enter an Inn or Shop.',
      objective: 'After accepting, Charge and trigger Rampage on at least two killing plays, then clear the enemy wave that turn. This earns the right to challenge Pride. Defeat him to claim Above All.',
      offer: 'Take one step, then another. Let each who falls carry thee to the next. When none are left standing, thou mayst knock at my door.', turnIn: 'I watched the last one fall. Then I learned what it was to stand where he stood.',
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
    { title: 'An Acquired Taste', trigger: 'Enter an Inn or Shop with at least 41 cards in your run deck.',
      objective: 'Defeat six enemies that have at least one Affliction when they die.',
      offer: 'Your pack groans louder than your belly. Come. I refuse to eat plain.', turnIn: 'Better. Bring more next time.',
      card: 'sinGluttonyEpic' },
    { title: 'Green of Another Sort', trigger: 'After claiming Hungry Maw, use the Inventory trash 3 times, then enter an Inn or Shop with a full inventory.',
      objective: 'Consume at least 20 Affliction stacks with card effects after accepting. Natural decay does not count.',
      offer: 'Even the scraps you leave behind could feed a lesser thing. Yet here you are, eyeing my plate.', turnIn: 'Empty. At last.',
      card: 'sinGluttonyLegendary' },
  ],
  wrath: [
    { title: 'Red Trail', trigger: WRATH_MEETING_REQUIREMENT + ' Then enter an Inn or Shop after defeating ten enemies in this run.',
      objective: 'Obtain two additional Curses after accepting this quest.',
      offer: WRATH_DIALOGUE.offer, turnIn: WRATH_DIALOGUE.turnIn,
      card: 'sinWrathEpic' },
    { title: 'Ashes to Ashes', trigger: 'Use the key from Red Trail at the World Summit.',
      objective: 'Defeat the Previous Lord of Wrath at The Seventh Seal.',
      offer: WRATH_DIALOGUE.challenge, turnIn: WRATH_DIALOGUE.victory,
      card: 'sinWrathLegendary' },
  ],
} as const satisfies Record<SinCurioScene, QuestLine>;

export const SIN_CARD_SET = Object.values(SIN_QUEST_DRAFTS).flatMap(line => line.map(quest => quest.card));
