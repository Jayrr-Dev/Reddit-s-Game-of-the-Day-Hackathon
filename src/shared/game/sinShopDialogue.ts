// --- SHOP CHARACTER DIALOGUE ---
import type { SinCurioScene } from './sinCurios.ts';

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

/** Pick an introductory line and one workshop line, once per blacksmith visit. */
export function blacksmithVisitPair(lines: readonly string[], repeatFrom?: number, random = Math.random): readonly [string, string] | undefined {
  const unique = [...new Set(lines)];
  if (unique.length < 2) return undefined;
  const pick = (pool: readonly string[]) => pool[Math.floor(random() * pool.length)]!;
  const intro = repeatFrom === undefined ? [] : lines.slice(0, repeatFrom);
  const first = pick(intro.length ? intro : unique);
  const workshop = repeatFrom === undefined ? [] : lines.slice(repeatFrom).filter(line => line !== first);
  const second = pick(workshop.length ? workshop : unique.filter(line => line !== first));
  return [first, second];
}

export const BLACKSMITH_IDLE_LINES = [
  "You waiting for the iron to get cold? I’ve a fire to mind.",
  "Still thinking, demon? You can leave the tools where they are.",
  "The forge won’t bank itself. Speak up when you’ve made your mind.",
] as const;

export const BLACKSMITH_DIALOGUE_TIMING = { entry: 1450, step: 34, quickRead: 1900, pairRead: 2600, betweenLines: 450, quiet: 60000 } as const;
