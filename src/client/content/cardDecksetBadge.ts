import { getCard, type CardId } from '../../shared/game/cards.ts';
import { isActiveCard } from '../../shared/game/cardAvailability.ts';
import { decksetOwnerOf, type FeaturedDecksetId } from '../../shared/game/decksetCatalog.ts';
import { SANDBOX_DECKSET_GROUPS, rewardDecksetOf, type SandboxDeckId } from '../../shared/game/sandboxDecks.ts';

// --- DECKSET BADGE COPY ---
const ARCHETYPE_COPY = {
  archerSet: 'Draw a bead on one enemy and land a piercing shot.',
  rangerSet: 'Split volleys across groups and reload key attacks.',
  meleeSet: 'Close the gap, then use Momentum to power blade attacks.',
  bluntSet: 'Build Momentum for heavy hits and sweeping knockback.',
  rogueSet: 'Spread Poison with cheap strikes and keep attacking with extra Energy.',
  assassinSet: 'Chain quick Bleed attacks, then finish a single target.',
  magicSet: 'Channel powerful spells for bigger payoffs.',
  cursedSet: 'Stack afflictions, then trigger Hex for a burst of damage.',
  guardSet: 'Build Guard and carry it between turns with Brace.',
  movementSet: 'Charge, Backstep, and Rush to control your position.',
  imbueSet: 'Give a card an upgrade for the rest of the run.',
  otherSet: 'Heal, cleanse, draw cards, or gain Energy.',
  fireSet: 'Spread Burn with big area spells and heavy casts.',
  frostSet: 'Stack Frost and summon ice allies, then Shatter foes.',
  lightningSet: 'Build Shock across enemies, then set off a chain.',
  healingSet: 'Recover HP with heals, lifesteal, and protection.',
} satisfies Record<FeaturedDecksetId, string>;

const DISPLAY = new Map(
  SANDBOX_DECKSET_GROUPS.flatMap(({ decks }) => decks.map(({ id, name, blurb }) => [id, { name, blurb }] as const))
);

export type CardDecksetBadge = { id: SandboxDeckId; name: string; blurb: string };

/** Show reward origin or deckset on card faces without changing what the game can award. */
export function cardDecksetBadgeOf(id: CardId): CardDecksetBadge | undefined {
  if (!isActiveCard(id)) return undefined;
  if (getCard(id).rarity === 'basic') {
    const starter = DISPLAY.get('starterSet');
    return starter && { id: 'starterSet', ...starter };
  }
  const rewardSet = rewardDecksetOf(id);
  const archetype = rewardSet ? undefined : decksetOwnerOf(id);
  const set = rewardSet ?? archetype;
  const display = set && DISPLAY.get(set);
  if (!set || !display) return undefined;
  return { id: set, name: display.name, blurb: rewardSet || !archetype ? display.blurb : ARCHETYPE_COPY[archetype] };
}
