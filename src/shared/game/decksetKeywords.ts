import { getCard, isKeywordOn, type CardId } from './cards.ts';
import { describeCard, GLOSSARY, KEYWORD_INFO } from './describe.ts';

const FORMAT_ONLY_LABELS = new Set(['Damage', 'Hit', 'Target', 'Turn', 'Consume', 'Use']);
const BADGE_WORDS = [
  ...Object.values(GLOSSARY)
    .filter(entry => (entry.category === 'keyword' || entry.category === 'status') && !FORMAT_ONLY_LABELS.has(entry.label))
    .map(entry => entry.label),
  'Draw', 'Wild Imbue', 'Overkill',
].sort((a, b) => b.length - a.length);
const PRINTED_KEYWORD = new RegExp('\\b(?:' + BADGE_WORDS.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'g');

/** A badge has to come from a member card, not from the deck's theme or a tooltip. */
export function decksetKeywordsOf(cards: readonly CardId[]): string[] {
  const labels = new Set<string>();
  for (const id of new Set(cards)) {
    const card = getCard(id);
    if (card.repeatAfterPlay) labels.add(card.repeatAfterPlay.name);
    for (const keyword of card.keywords) {
      if (isKeywordOn(keyword)) labels.add(KEYWORD_INFO[keyword].label);
    }
    for (const line of describeCard(id)) {
      for (const match of line.matchAll(PRINTED_KEYWORD)) labels.add(match[0]);
    }
  }
  return [...labels].sort((a, b) => a.localeCompare(b));
}

/** The deckset's most common keywords, counted by how many cards carry each (ties keep first-seen order). */
export function topDecksetKeywords(cards: readonly CardId[], limit: number): string[] {
  const counts = new Map<string, number>();
  for (const id of new Set(cards)) for (const keyword of decksetKeywordsOf([id])) counts.set(keyword, (counts.get(keyword) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([keyword]) => keyword);
}
