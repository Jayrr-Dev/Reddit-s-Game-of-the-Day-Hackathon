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
  "The steel takes the mark better if you let it cool. The Pinnacle of Strength never did learn that part.",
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

// read = how long a finished line lingers before it fades (Sam, 2026-12-07: raised from 2.6 s).
export const BLACKSMITH_DIALOGUE_TIMING = { entry: 1450, step: 34, read: 6500, quiet: 60000 } as const;

// --- SIN SERVICE DIALOGUE ---
/** What each Sin says once a paid service is done (Sam, 2026-12-07). */
export const SIN_SERVICE_LINES = {
  devour: {
    done: "Rich. A little overcooked. I will allow it.",
  },
  tradeSame: {
    done: "Square. I'd have taken worse.",
  },
  tradeUp: {
    done: "Interest paid. Pleasure doing business.",
  },
  feast: {
    done: "All of it. Every last bite.",
  },
  banquet: {
    done: "More. No... that will do. For now.",
  },
  bladeRare: {
    done: "Use it well. Or do not. I shall know either way.",
  },
  bladeEpic: {
    done: "Bear it as I would. Few can.",
  },
  cleanse: {
    done: "Mm. It tasted of you. I wanted that.",
  },
  curse: {
    done: "There. Now they will look at you the way I look at them.",
  },
  imbue: {
    done: "Done. Let it settle.",
  },
  unimbue: {
    done: "Gone. Rest now.",
  },
  sellGear: {
    done: "It shall hang among the worthy. Few do.",
  },
  healLight: {
    done: "Only a little? Then come back sooner.",
  },
  healMid: {
    done: "There. Neater than when you came.",
  },
  heal: {
    done: "See how readily it closes?",
  },
} as const satisfies Readonly<Record<SinServiceId, { done: string }>>;

/** What each Sin says while you look over their services (Sam, 2026-12-07). */
export const SIN_SERVICE_GREETINGS = {
  gluttony: "I refuse to eat plain. Show me what you've brought.",
  envy: "That Curse you carry. I could take it. Or lend you one of mine.",
  sloth: "Bring it here. I'm not getting up.",
  pride: "Show me thy steel. I keep only what is worthy.",
  lust: "Sit. Let me see where it hurts.",
  greed: "Every card in that deck owes me rent. Let's settle one.",
} as const satisfies Readonly<Partial<Record<SinCurioScene, string>>>;
