// --- SHOP CHARACTER DIALOGUE ---
import type { SinCurioScene } from './sinCurios.ts';
import type { SinServiceId } from './sinServices.ts';

/** Character greetings shared by live shops and the Dev previews. */
export const SIN_SHOP_GREETINGS = {
  greed: "Hold that coin by the rim. I won't touch it till I hear you say what you want.",
  sloth: "Heavy armor on the left. Lighter things on the right. You can go look. I'm not getting up.",
  envy: "Where'd you get that? No, the other thing. The one you didn't want me to notice.",
  lust: "Someone else wore this before you. Try it on. I want to see what it does with a different heartbeat.",
  pride: "Don't ask what the last owner paid. Ask whether he was worthy of it.",
  gluttony: "Take a good look at the clasp. I don't bite the workmanship. I have standards.",
} satisfies Readonly<Record<Exclude<SinCurioScene, 'wrath'>, string>>;

export const BLACKSMITH_GREETING = "Mind the tongs. I can hide a spell in iron, but I can't put your fingers back on.";

/** The smith recognizes Wraith but never names the lovers. One spoken beat per bubble. */
export const BLACKSMITH_LORE = [
  "I know who you are, demon.",
  "Your tale is known from here to the farthest forge.",
  "You know my mother was a demon.",
  "These angels... for all their talk of good, they've done none. But you didn't hear that from me.",
] as const;

export const BLACKSMITH_WORK_LINES = [
  "Mind the tongs. I can hide a spell in iron, but I can't put your fingers back on.",
  "An Imbue needs something to bite into. Give me iron with a few scars on it.",
  "Hear that ring? When the steel stops singing, it's ready to take the mark.",
  "The loudest hammer in a forge rarely belongs to the best smith.",
  "I judge a blade by what it’s survived, not whose name is on it.",
  "The steel takes the mark better if you let it cool. Pride never did learn that part.",
  "I keep the good iron by the door. If Heaven comes knocking, it can wait.",
  "That little glow? That’s the spell settling in. Don’t breathe on it.",
  "Some customers bring sword steel. Some bring trouble. I charge the same.",

] as const;
export const BLACKSMITH_DIALOGUE = [...BLACKSMITH_LORE, ...BLACKSMITH_WORK_LINES] as const;

/** Pick the smith's single spoken line for this visit; he never queues a second bubble after it. */
export function blacksmithVisitLine(lines: readonly string[], random = Math.random): string | undefined {
  const unique = [...new Set(lines)];
  return unique.length ? unique[Math.floor(random() * unique.length)] : undefined;
}

export const BLACKSMITH_IDLE_LINES = [
  "You waiting for the iron to get cold? I’ve a fire to mind.",
  "Still thinking, demon? You can leave the tools where they are.",
  "The forge won’t bank itself. Speak up when you’ve made your mind.",
] as const;

export const BLACKSMITH_DIALOGUE_TIMING = { entry: 1450, step: 34, read: 2600, quiet: 60000 } as const;

// --- SIN SERVICE DIALOGUE ---
/** What each Sin says when offering a paid service, and once it is done (Sam, 2026-12-07). */
export const SIN_SERVICE_LINES = {
  devour: {
    offer: "Got a card you're tired of carrying? Hand it here. I'll make it disappear. Properly.",
    done: "Mm. Paper, ink, a little bit of your bad habits. Not bad. Bring me another one sometime.",
  },
  cleanse: {
    offer: "That Curse sits on you all wrong. Give it to me. It'll look better on someone who appreciates it.",
    done: "Mine now. Don't look at it like that. You didn't even know how to wear it.",
  },
  curse: {
    offer: "Want something nobody else has? I've got a Curse with your name on it. Well, it'll have your name on it.",
    done: "There. Now everyone will stare at you. You're welcome. I hate it.",
  },
  imbue: {
    offer: "Leave the card on my belly. I'll put something in it. What? No idea. Surprise yourself.",
    done: "Done. Don't ask what it is. Read it yourself. I'm resting.",
  },
  unimbue: {
    offer: "Too much going on with that card? I can pull the newest one out. Slowly.",
    done: "Out. It was clinging on. Now I need a nap.",
  },
  sellGear: {
    offer: "My armoury has room for three more pieces. If yours are good enough. Show me.",
    done: "Acceptable. It will look far better on my wall than it ever did on you.",
  },
  heal: {
    offer: "You're bleeding on my rug. Sit. Let me fix that. It isn't free, but it is gentle.",
    done: "There. Feel that? That's what being wanted feels like. Come back hurt again.",
  },
} as const satisfies Readonly<Record<SinServiceId, { offer: string; done: string }>>;
