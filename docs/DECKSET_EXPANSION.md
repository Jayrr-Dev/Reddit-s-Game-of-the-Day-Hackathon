# Deck Set expansion

The catalog has 16 featured sets and a separate Basic Starter set. Each featured set uses one copy of each card it owns. Rarity counts are minimums; Fire and Frostguard each retain one existing Epic above the minimum rather than demoting an existing card.

- One Legendary: 8 Common, 6 Uncommon, 3 Rare, 2 Epic, 1 Legendary.
- Two Legendaries: 12 Common, 10 Uncommon, 5 Rare, 3 Epic, 2 Legendary.
- Three Legendaries (Imbue): 16 Common, 14 Uncommon, 7 Rare, 4 Epic, 3 Legendary.

Training is the fastest way to try a specific set. Imbue and Utility expansion cards are available there but are reserved for future shop and event acquisition. They do not enter the ordinary combat-reward pool. The legacy draft stream is not modified.

## Synergy and balance

- Sharp uses Charge, Pull, and Momentum. Blunt uses Momentum and follow-through after Knockback.
- Archer rewards careful aim, Accuracy and Piercing. Ranger uses multi-target volleys, area control, and Reload.
- Rogue spreads Poison cheaply and has Energy lines. Assassin concentrates Bleed on one target, draws into finishers and can Return key pieces.
- Fire is heavy area Burn. Frostguard controls position and supports summons; Knockback can Shatter Frost. Lightning primes Shock and bursts the chain.
- Magic uses prepaid Wait as a payoff on some cards. Curse layers Hex, displacement, and Disrupt around Bane. Not all Magic, Curse, or Healing cards require Wait.
- Shared Guard builds and retains Guard and can turn it into capped attack damage without spending it. Movement and Healing offer tools usable by any class.

The balance gate expects most cards at 120–180% of the reference curve, one or two weak cards at up to 75%, one or two standouts at 200% or more, and at least two 0-Energy choices per set. This is a modeled balance check, not a substitute for live encounter playtests.

## Artwork

Original illustrations go in `src/client/assets/table/illustrations/card-illustration-<kebab-card-id>.webp`. Standard review size is 560 × 315. Cards with no original image yet fall back to the existing art for their type. That fallback is not counted as completed art. Use the card definitions for each subject brief and approved Villain Run art for the visual reference. Keep the distinct silhouette and central subject readable at card size.

## Verification

`npm run test:unit` checks the inventory and balance gates and exercises all new definitions in a playable combat setup. `node --experimental-strip-types scripts/audit-deckset-curve.ts` prints a per-set breakdown for tuning.

