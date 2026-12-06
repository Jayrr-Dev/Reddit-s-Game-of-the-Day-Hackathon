// ===================================================================
// LEGENDARY TEXT
// Plain text with every "Legendary" in the gold shimmer. One helper for
// rarity labels, kickers and badges, so the effect has one source.
// ===================================================================

import { Fragment } from 'react';
import { splitLegendaryWords } from '../../content/tintedWords';

/** Renders text, wrapping each "Legendary" in the shimmer class. */
export const LegendaryText = ({ text }: { text: string }) => (
  <>
    {splitLegendaryWords(text).map((part, index) => part.toneClass
      ? <span key={index} className={part.toneClass}>{part.text}</span>
      : <Fragment key={index}>{part.text}</Fragment>)}
  </>
);
