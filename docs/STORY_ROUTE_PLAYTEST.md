# Story V4 playtest

## Scope and reproduction

Automated play through the real Story reducer in Node, starting at stop 1. The script plays cards, moves, heals, picks or skips actual rewards, visits rooms, spends earned points, chooses each route and finishes the sealing transition. It stops on death, a 45-turn wave limit, or conquest. No battle state, HP, decks, encounter results, or progression were overwritten. The experienced runs used a local profile fixture of 2,000 prior wins (L100 through the real XP curve), no carried cards, and standard starter decks. It does not claim those prior wins were played during this test. The accepted actions were replayed from the same start and checked for exact final state equality.

```sh
node scripts/test-story-route.ts --seed=story-playtest-a --style=Hexer --route=1 --secret=off --wins=2000
node scripts/test-story-route.ts --seed=story-playtest-a --style=Hexer --route=1 --secret=off
```

## Experienced route, 7a92128 before concurrent compatibility edits

Same seed and right-hand route, no detours. Waves below are completed waves.

| Starter | Result | Waves | Cards acquired |
| --- | --- | ---: | ---: |
| Archer | Conquered all 9; sealing completed | 423 | 45 |
| Hexer | Conquered all 9; sealing completed | 423 | 44 |
| Warrior | Conquered 8; fell at Mikhael, stop 45 wave 15 (1,135/1,146 HP left) | 422 | 43 |
| Mage | Conquered 7; fell at Azula, Two-Sun Keep, stop 39 wave 10 (50/1,017 HP left) | 349 | 38 |

Both completed runs recorded three cards added during a battle respite, 29 from area camp, and 12–13 post-battle picks. Archer's Legendary was Decimate; Hexer's was Doom. These examples verify actual acquisition, not rarity odds or every new card's availability.

## Fresh profile

On exact commit 7a92128, the final pilot (including legal skill entry purchases) played 16 fresh starts: four starter decks, both route choices, and two seeds. The second seed used Moderate Explore instead of resting whenever above 80% HP.

- **14/16** cleared Gilded Lowlands. Both early losses were Warrior, seed B, at Crowncross.
- **4/16** cleared Glacier March; all four were Hexer. Seven others reached Geonosis but fell at wave 15. The remaining three fell at Frostwatch or Griffon's Watch.
- **2/16** cleared Veiled Wilds and **1/16** cleared Threefold Reach. The deepest fresh run (Hexer, seed B, route 1) fell at Cinderwall, stop 25 wave 10, level 38, with 229 waves cleared and 33 cards acquired.
- **0/16** completed the fresh campaign. All sixteen replayed exactly. This is evidence of difficulty for the pilot, not a measured human win rate.

## Follow-up

- Evaluate Glacier March as a fresh-start difficulty gate using actual arrival HP and draft power at the capital, not an isolated full-HP fight.
- Experience and draft picks matter; the L100 completion proves the route and sealing are reachable, not that a fresh save is balanced across starters.
- The route pilot is greedy, sees the seeded outcome of its candidate actions, and does not plan several turns ahead. This is not a human/browser/Reddit test or a substitute for isolated Mikhael mechanic tests.

## Mikhael retest

Isolated final-wave tests on `062d4c9`: 24 paired fresh seeds (317–340) per curated 20-card deck, at level 85, with legal training gear and skills. The fixed pilot used visible intent. Every attempt reached Phase 2. The boss was not changed.

| Set | Wins by 60-turn cutoff | Deaths | Unfinished | Wins after continuing unfinished fights |
| --- | ---: | ---: | ---: | ---: |
| Magic | 9 | 15 | 0 | 9 / 24 |
| Healing | 13 | 7 | 4 | 17 / 24 |

All four unfinished Healing attempts still had full player HP at the first cutoff and won after continuing (latest at turn 72). Magic's lost attempts ended with an average 188 boss HP still remaining, so the next test should focus on Magic's Phase 2 finishing tools rather than weakening Mikhael. These are isolated deck/pilot results, not complete-run or human win rates.

```sh
node scripts/test-decksets.ts --seeds=24 --seed-offset=317 --curated-only --boss=mikhael --max-turns=60 --set=Magic,Healing
```
