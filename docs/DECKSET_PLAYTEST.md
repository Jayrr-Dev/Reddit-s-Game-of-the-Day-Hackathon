# Late-game deckset playtest

Run from the repository root:

```sh
node --experimental-strip-types scripts/test-decksets.ts --seeds=16
node --experimental-strip-types scripts/test-decksets.ts --seeds=16 --seed-offset=16 --set=magicSet,frostSet,healingSet --curated-only
```

Use `--json` for the actual card IDs, individual seed outcomes, phase reached, boss HP, ring breaks and stars deflected. `--boss=Mikhael` narrows the run. Optionally pass `--catalog=path/to/snapshot.json` to replay an earlier catalog export and `--recipes=path/to/recipes.json` for experimental lists. Both files map a set ID to its full ordered card-ID array.

## Deckset design and reward odds

There are 12 named pools: eight core sets with 30 obtainable cards each, and four elemental sets with 20. A starter can appear separately as Basic. The same card can belong to a class and an elemental view, so the 320 memberships are not 320 unique cards. Each view includes exactly three distinct Legendaries, and each has a curated 20-card battle build with all three. The battle and catalog views use the same card definitions and portraits. The pools favor class signatures, affordable defense and counters, and concrete synergies over forcing identical rarity splits everywhere.

Current 320 memberships: 87 Common (27.2%), 144 Uncommon (45%), 33 Rare (10.3%), 20 Epic (6.25%), and 36 Legendary (11.25%). The original 320-card sketch assumed two Legendaries per set; this version follows the later choice of three. More empty slots were not created just to hit a percentage. The 29 new cards include 17 Legendaries, 6 Epics, and 6 affordable counters. Epic is purple in the interface.

Story preview rewards are independent of the pool proportions. These are per slot before availability filtering:

| Encounter | Common | Uncommon | Rare | Epic | Legendary |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal | 60% | 30% | 7% | 2% | 1% |
| Elite | 45% | 35% | 13% | 5% | 2% |
| Boss | 0% | 0% | 55% | 30% | 15% |

Each slot draws only from eligible regional cards not already offered. If a tier has no available card, the engine rolls among the other eligible tiers. Story rerolls use the same odds. Metatron, Daily Run, Pandora, and prior Story versions keep their existing pools. Start a fresh run in the local preview to test these rewards.

**References:** [Mega Crit’s Slay the Spire listing](https://store.steampowered.com/app/646570/Slay_the_Spire/) does not specify a universal rarity formula. The separately licensed [board-game rulebook](https://cdn.svc.asmodee.net/production-asmodeeca/uploads/2025/12/Slay_the_Spire_-_Rulebook_v2.30_Reprint_Web.pdf) offers one of three or a skip and uses separate rare-reward rules. [Wizards’ Play Booster design](https://magic.wizards.com/en/news/making-magic/nuts-and-bolts-16-play-boosters) is an explicit example of separating catalog counts from reward slots. [Blizzard’s Arena design notes](https://hearthstone.blizzard.com/en-gb/news/21964711/developer-insights-12-0-arena-update-with-kris-zierhut) illustrate a historical milestone-based rarity guarantee, not current rates. Villain Run’s exact counts and odds are local design choices.

## What the numbers mean

The pilot runs the actual final boss wave from each version 4 regional capital: Uriel at level 63, Zeruel at 74, Mikhael at 85. It starts each encounter fresh, then sends legal actions through the normal run reducer. The catalog and 20-card recipe share the same starting level, trait allocation, equipment, skill budget, and encounter seeds per set. No immortal flag, secret roll inspection, damage boosts, or edits to bosses. The pilot scores public damage/aim previews, movement, buffs, statuses, shelter and enemy HP forecasts. It prioritizes shooting Mikhael's marked star and clearing Wings; it is not an exhaustive planner. A stall means reaching 45 player turns alive with the encounter incomplete, not a loss counted as a win.

These are isolated boss-wave tests, not a complete route, a human win-rate estimate, or a challenge guarantee. Flexible catalog and curated decks differ in both quantity and selection; the table compares the two experiences, not just individual card power.

## Results

All 12 curated recipes cleared Uriel and Zeruel 16/16 on the initial seeds. After tuning the three weakest recipes, those three also cleared both bosses 16/16 on held-out seeds. The table is Mikhael only. Entries are wins / deaths / stalls.

| Set | Pre-recipe vanilla catalog, seeds 0–15 | Curated, 16 seeds |
| --- | ---: | ---: |
| Archer | 16 / 0 / 0 | 16 / 0 / 0 |
| Melee | 8 / 8 / 0 | 16 / 0 / 0 |
| Magic | 0 / 16 / 0 | 7 / 9 / 0* |
| Curse | 16 / 0 / 0 | 16 / 0 / 0 |
| Guard | 0 / 0 / 16 | 15 / 1 / 0 |
| Movement | 0 / 0 / 16 | 16 / 0 / 0 |
| Imbue | 0 / 16 / 0 | 15 / 0 / 1 |
| Utility | 0 / 16 / 0 | 15 / 1 / 0 |
| Fire | 14 / 2 / 0 | 15 / 1 / 0 |
| Frost | 0 / 6 / 10 | 15 / 1 / 0* |
| Lightning | 16 / 0 / 0 | 16 / 0 / 0 |
| Healing | 0 / 0 / 16 | 8 / 1 / 7* |

*These curated rows are held-out seeds 16–31 after recipe changes, not paired with the archived vanilla column. On the original seeds, refined Magic went 7/16, Frost 13/16, and Healing 11/16.

## What changed in the weak sets

- Magic reached the spear phase every time even before tuning, but short, low-damage magic hits struggled to break Halo fast enough. Three repeatable Star Lances help crack rings and finish after exposure. The second Grounded Bolt is a cheap physical star answer and Pin for Wings, not the deck's primary damage. Siphon Bolt and Cinder Ward support the longer fight.
- Frost's repeatable Frost pressure and three assigned Legendary cards remain. The first draft could suppress incoming damage but stalled against the Halo loop. Two Star Lances replace one copy of Whiteout and Rime Slash for single-target damage, leaving Whiteout as the area tool.
- Healing retains Siphon Arrow, Drain, Siphon Bolt, Dark Renewal, Saint Ward, Pilgrim Step and Life Thread. Extra Star Lance and Wardbreaker give the healing turns a way to end the fight. It remains safer but substantially slower. Do not count those stalls as clears. Extending the same held-out seeds to 70 turns gave 14 wins and 2 deaths; the original 45-turn cutoff remains the comparison.

## Final holdout

All 12 final builds cleared Uriel and Zeruel on all 16 holdout seeds (384/384 isolated boss fights). Against Mikhael, every build reached phase two and won at least one holdout fight. The twelve win counts were Archer 16, Melee 16, Magic 7, Curse 16, Guard 15, Movement 16, Imbue 9, Utility 15, Fire 12, Frost 15, Lightning 16, and Healing 8 (all out of 16). There were no boss stat or moveset changes. The safer sets need testing on actual route attrition, not only fully healed boss starts.
