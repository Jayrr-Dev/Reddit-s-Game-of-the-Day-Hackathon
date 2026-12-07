import type { CardRarity } from '../../shared/game/types';
import { RARITY_LABEL } from './visuals';
import type { TooltipContent } from '../components/ui/Tooltip';

// --- CARD RARITY FLAVOUR ---
/**
 * One source of truth for the line shown after a card's rarity when the
 * player hovers (or long-presses) the rarity gem on the card's name banner.
 */
export const CARD_RARITY_FLAVOUR: Readonly<Record<CardRarity, string>> = {
  basic: 'Where every villain starts. Plain, honest and never quite enough.',
  common: 'Sold for a few coins in every tavern in the Lowlands.',
  uncommon: 'Most heroes never learn this one. That is their problem.',
  rare: 'Whispered about in war camps. Few have lived to copy it down.',
  epic: 'Spoken of in the same breath as kings and the fall of cities.',
  legendary: 'Older than the heroes. Older than Heaven, some say.',
};

// --- HELPERS ---
/** The rarity gem's tooltip: the rarity name, then its flavour line. */
export const cardRarityTooltipOf = (rarity: CardRarity): TooltipContent => ({
  title: RARITY_LABEL[rarity],
  description: CARD_RARITY_FLAVOUR[rarity],
});
