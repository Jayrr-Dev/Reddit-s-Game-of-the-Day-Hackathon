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
