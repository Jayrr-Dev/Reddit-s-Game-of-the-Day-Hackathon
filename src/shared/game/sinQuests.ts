import type { CardId } from './cards.ts';
import type { SinCurioScene } from './sinCurios.ts';
import { WRATH_DIALOGUE } from './wrathDialogue.ts';

type QuestDraft = {
  title: string;
  trigger: string;
  objective: string;
  /** Spoken in beats: greeting, introduction, the ask, then the reason (naming the reward). */
  offer: readonly string[];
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
      offer: ['You! Yes, you, with the jingling pockets. Come here, come here!',
        'Greed, keeper of the Gilded Vault. Every coin in the world owes me rent.',
        'Spend 150 Gold in the shops. Spend it, I say! Don’t just stand there counting it!',
        'Gold that sits in a pouch goes stale. Gold that moves always rolls back to me. Do it, and Gilded Advance is yours.'],
      turnIn: 'Hear that? Every coin you spent came running home to me. Here. Take it before I change my mind.',
      card: 'sinGreedEpic' },
    { title: 'The King’s Cut', trigger: 'Claim Gilded Advance, then enter an Inn or Shop with 500 unspent run Gold.',
      objective: 'Earn 400 more Gold from victories without spending any in between. Spending resets this counter.',
      offer: ['Ooh, that pouch has gotten heavy. Shake it. No, closer to my ear.',
        'It’s Greed, of course. Who else counts your coins in his sleep?',
        'Win 400 more Gold from battles, and don’t spend a single piece. Not one! Spending starts the count over.',
        'A pile that only grows is the finest sound in the world. Let me hear it, and I’ll part with King’s Ransom.'],
      turnIn: 'Listen to it clink. A fine sound. Almost worth parting with this.',
      card: 'sinGreedLegendary' },
  ],
  sloth: [
    { title: 'In No Hurry', trigger: 'Enter an Inn or Shop at level 4 or higher.',
      objective: 'Choose Rest at two different rest sites after accepting. Exploring and stashing do not count.',
      offer: ['Mmh... oh. Thou art here. Good... morning. Evening. Whichever.',
        'I am Sloth. I would stand to greet thee, but... no.',
        'Rest at two different rest sites. Truly rest. Exploring and stashing do not count.',
        'Thou runnest everywhere and arrivest nowhere. Learn to stop, and Stone Sleep is thine.'],
      turnIn: 'Good. Thou hast learned to stop.',
      card: 'sinSlothEpic' },
    { title: 'Not an Inch', trigger: 'Claim Stone Sleep, then enter an Inn or Shop at level 10 or higher.',
      objective: 'Win two battles without changing your own position. Count whole battles, not individual waves.',
      offer: ['Mmh. Thou again. Sit... no, stand. Standing is fine.',
        'Sloth. Nine feet of not moving. Thou rememberest.',
        'Win two whole battles without taking a single step. Let them come to thee.',
        'The mountain never chases the storm, and the storm tires first. Hold still, and Still as Stone is thine.'],
      turnIn: 'Still here. Good.',
      card: 'sinSlothLegendary' },
  ],
  envy: [
    { title: 'What They Have', trigger: 'Enter an Inn or Shop with at least ' + ENVY_TOME_REQUIREMENT + ' Tomes of Regret in your inventory.',
      objective: 'Acquire two different cards that apply Poison. Cards already in the deck when you accepted do not count.',
      offer: ['Psst. Over here. Lower. No, lower!',
        'Envy. Don’t stare. Everyone looks at the tall ones. Nobody looks at me.',
        'All those pages of regret, and still you want what others have. Bring two different Poison cards into your deck.',
        'I want to see which venom suits you. Do it, and Green Hunger is yours. Everyone will want it.'],
      turnIn: 'Keep your books. You cannot undo a taste. This one is yours.',
      card: 'sinEnvyEpic' },
    { title: 'Borrowed Splendor', trigger: 'Claim Green Hunger and clear three of the nine region bosses (33%), then enter an Inn or Shop.',
      objective: 'Apply Poison to five different enemies after accepting. Reapplying to the same enemy does not count.',
      offer: ['You again. Still wearing my Green Hunger. It looked better on me.',
        'Envy. The one who got there first. Don’t forget it.',
        'Poison five different enemies. Not the same one twice. Five.',
        'Let them taste what I’ve tasted my whole life. Then you get Mirror of Want, and they never will.'],
      turnIn: 'A gift they could not keep.',
      card: 'sinEnvyLegendary' },
  ],
  pride: [
    { title: 'A Worthy Name', trigger: 'Enter an Inn or Shop after defeating a secret boss in this run.',
      objective: 'Defeat a different secret boss after accepting.',
      offer: ['Kneel. No? Very well. Few do, the first time.',
        'I am the Pinnacle of Strength, who wore a crown before the others knew what one was.',
        'Thou hast bested one secret boss. Now go where no banners fly and best a different one.',
        'Anyone can take a city and call himself a king. A worthy name is earned unseen. Earn it, and King’s Challenge is thine.'],
      turnIn: 'No crowd to cheer thee, and still thou went. That is worth something.',
      card: 'sinPrideEpic' },
    { title: 'None Above', trigger: 'Claim King’s Challenge and defeat four region bosses and four secret bosses in this run, then enter an Inn or Shop.',
      objective: 'After accepting, Charge and trigger Rampage on at least two killing plays, then clear the enemy wave that turn. This earns the right to challenge the Pinnacle of Strength. Defeat him to claim Above All.',
      offer: ['Thou again. Four kings and four hidden lords lie behind thee.',
        'The Pinnacle of Strength. The one who stands above all who climb.',
        'Twice, Charge in and trigger Rampage on a killing blow, then clear the whole wave that turn.',
        'Let each who falls carry thee to the next. Do that, and thou mayst knock at my door. Best me, and claim Above All.'],
      turnIn: 'I watched the last one fall. Then I learned what it was to stand where he stood.',
      card: 'sinPrideLegendary' },
  ],
  lust: [
    { title: 'A Silken Word', trigger: 'Enter an Inn or Shop with at least one card that applies Bleed.',
      objective: 'Apply Bleed to six different enemies after accepting. Reapplying to the same enemy does not count.',
      offer: ['Mmm, there you are. I wondered when you’d wander in.',
        'They call me Lust. I’m only curious what makes a heart race.',
        'Make six different enemies Bleed for me. Six new hearts, not the same one twice.',
        'I want to see what keeps you coming back. Show me, and I’ll whisper you a Silken Hex.'],
      turnIn: 'See how readily they give it?',
      card: 'sinLustEpic' },
    { title: 'The Scarlet Thread', trigger: 'Claim Silken Hex, then enter an Inn or Shop with three cards that apply Bleed.',
      objective: 'Have at least three enemies Bleeding at the same time. Do this in two different battles.',
      offer: ['Back so soon? I knew you would be.',
        'Lust, darling. You remember my Silken Hex. It remembers you.',
        'Keep three enemies Bleeding at the same time. Do it in two different battles.',
        'Pull one thread and watch the others follow. I adore a pattern. Weave it, and Scarlet Promise is yours.'],
      turnIn: 'How neatly they came undone.',
      card: 'sinLustLegendary' },
  ],
  gluttony: [
    { title: 'An Acquired Taste', trigger: 'Enter an Inn or Shop with at least 41 cards in your run deck.',
      objective: 'Defeat six enemies that have at least one Affliction when they die.',
      offer: ['Ah, a guest! Pull up a chair. Don’t touch my plate.',
        'Gluttony, connoisseur. I eat everything, but never plain.',
        'Defeat six enemies with an Affliction still on them. Season them first.',
        'Your deck groans louder than my belly, so you can spare the effort. Feed me well, and I’ll share a bite of my own.'],
      turnIn: 'Better. Bring more next time.',
      card: 'sinGluttonyEpic' },
    { title: 'Green of Another Sort', trigger: 'After claiming Hungry Maw, use the Inventory trash 3 times, then enter an Inn or Shop with a full inventory.',
      objective: 'Devour at least 20 Affliction stacks with card effects after accepting. Natural decay does not count.',
      offer: ['You again, and with a full pack. Have you been eating without me?',
        'Gluttony. Still hungry. Always hungry.',
        'Devour twenty Affliction stacks with your cards. Letting them fade on their own doesn’t count.',
        'Even scraps could feed a lesser thing. Clean the plate, and you get my finest course.'],
      turnIn: 'Empty. At last.',
      card: 'sinGluttonyLegendary' },
  ],
  wrath: [
    { title: 'Red Trail', trigger: WRATH_MEETING_REQUIREMENT + ' Then enter an Inn or Shop after defeating ten enemies in this run.',
      objective: 'Obtain two additional Curses after accepting this quest.',
      offer: WRATH_DIALOGUE.offer, turnIn: WRATH_DIALOGUE.turnIn,
      card: 'sinWrathEpic' },
    { title: 'Ashes to Ashes', trigger: 'Use the key from Red Trail at the World Summit.',
      objective: 'Defeat the Previous Lord of Wrath at The Seventh Seal.',
      offer: [...WRATH_DIALOGUE.summit, WRATH_DIALOGUE.challenge], turnIn: WRATH_DIALOGUE.victory,
      card: 'sinWrathLegendary' },
  ],
} as const satisfies Record<SinCurioScene, QuestLine>;

export const SIN_CARD_SET = Object.values(SIN_QUEST_DRAFTS).flatMap(line => line.map(quest => quest.card));
