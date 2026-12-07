import { getCard, type CardId } from '../../shared/game/cards.ts';
import { isActiveCard } from '../../shared/game/cardAvailability.ts';
import { decksetOwnerOf, type FeaturedDecksetId } from '../../shared/game/decksetCatalog.ts';
import { EVENT_DECKSET_CARD_IDS } from '../../shared/game/eventDeckset.ts';
import { SANDBOX_DECKSET_GROUPS, type SandboxDeckId } from '../../shared/game/sandboxDecks.ts';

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
  eventDeckset: 'Find these cards through choices and discoveries in Story events.',
} satisfies Record<FeaturedDecksetId | 'eventDeckset', string>;

const DISPLAY = new Map(
  SANDBOX_DECKSET_GROUPS.flatMap(({ decks }) => decks.map(({ id, name }) => [id, name] as const))
);
const EVENT_REWARDS: ReadonlySet<CardId> = new Set(EVENT_DECKSET_CARD_IDS);

export type CardDecksetBadge = { id: SandboxDeckId; name: string; blurb: string };

/** Tag card faces without changing the reward catalog or inventing membership for Basic cards. */
export function cardDecksetBadgeOf(id: CardId): CardDecksetBadge | undefined {
  if (getCard(id).rarity === 'basic' || !isActiveCard(id)) return undefined;
  const set = decksetOwnerOf(id) ?? (EVENT_REWARDS.has(id) ? 'eventDeckset' : undefined);
  const name = set && DISPLAY.get(set);
  return set && name ? { id: set, name, blurb: ARCHETYPE_COPY[set] } : undefined;
}
