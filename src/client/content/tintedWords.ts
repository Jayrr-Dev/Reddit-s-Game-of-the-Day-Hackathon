// ===================================================================
// TINTED WORDS (DATA)
// Plain words that wear a colour wherever text mentions them, bold or
// not. "Affliction" (and "afflictions") reads in the Curse purple, the
// colour Hex and Bane already wear, so the word matches the chips it
// talks about. RichText's TintedText renders these.
// ===================================================================

import { splitAfflictionWords } from '../../shared/game/afflictionWords';

// --- TYPES ---
/** A run of text and, for a tinted word, its colour class. */
export type TintedPart = { text: string; toneClass?: string };

// --- DATA ---
/** The Curse purple (--color-hex), shared with Hex, Bane and Curse. */
export const AFFLICTION_TONE_CLASS = 'text-hex';
/** Every "Legendary" in text wears the gold shimmer (see index.css). */
export const LEGENDARY_SHIMMER_CLASS = 'legendary-shimmer';
const LEGENDARY_WORD = /(\bLegendary\b)/i;

// --- HELPERS ---
/** Splits text into plain runs and shimmering "Legendary" words, in order. */
export const splitLegendaryWords = (text: string): TintedPart[] =>
  text.split(LEGENDARY_WORD).filter(Boolean).map(part =>
    LEGENDARY_WORD.test(part) ? { text: part, toneClass: LEGENDARY_SHIMMER_CLASS } : { text: part });

/** Splits text into plain runs and tinted words, in order. */
export const splitTintedWords = (text: string): TintedPart[] =>
  splitAfflictionWords(text).flatMap(({ text: part, isAffliction }) =>
    isAffliction
      ? [{ text: part, toneClass: AFFLICTION_TONE_CLASS }]
      : splitLegendaryWords(part)
  );
