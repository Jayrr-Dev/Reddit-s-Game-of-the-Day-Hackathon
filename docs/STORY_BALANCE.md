# Story Mode balance review

The nine challenge levels stay at **6, 14, 23, 32, 42, 52, 63, 74, 85**. The level cap stays at 100. The regional mob scale is the one in the original plan; actual wave might also accounts for where the fight occurs, how many enemies can act together, and oversized units such as the Dwarf Cannon. Five- and six-enemy waves retain their headcount but use 0.74× and 0.62× might respectively. A wave never rolls two Dwarf Cannons. City escorts and optional fights were checked separately, including the two different routes. Cerviel retains both summons and both phases; in Story Mode the two echoes use 55% of his might.

## Power curve

Power below is an estimate, not an in-combat damage value or proof of a win rate. It uses the existing badge model multiplied by encounter might squared. Illusion Training's Units tab uses the selected Story encounter: exact capital and named-encounter might, or a representative generated reinforcement wave for that region. Units not found in the campaign still show base training stats. The same strength is used when entering the solo fight. Real fights include positioning, summons, Guard, staggered reinforcements, and mechanical counters that this score does not fully price.

| Region | Challenge level | Base mob scale | Original boss estimate | Preview estimate |
| --- | ---: | ---: | ---: | ---: |
| Gilded Lowlands | 6 | 1.00 | 698 | 108 |
| Glacier March | 14 | 1.75 | 2,479 | 1,308 |
| Veiled Wilds | 23 | 2.61 | 3,523 | 1,712 |
| Threefold Reach | 32 | 3.21 | 5,906 | 3,409 |
| Dominion Escarpment | 42 | 4.12 | 10,417 | 4,119 |
| Astral Highlands | 52 | 5.15 | 14,625 | 5,615 |
| Dawnfire Basin | 63 | 6.41 | 12,584 | 5,487 |
| Twin Eclipse Range | 74 | 7.07 | 13,643 | 7,858 |
| World Summit | 85 | 7.44 | 13,961 | 13,991 |

Original boss numbers were tested as assumptions, not forced into the game. In the reference re-run at the brief's might values, all four styles cleared the 14 lead-in waves but lost to Cambiel on both routes. Mikhael's moves and phases are unchanged in this balance pass. In the six final reference battles per style, Mikhael's pooled average was 12 wins in 24, but Archer won 6/6, Warrior 0/6, Mage 1/6, and Hexer 5/6. That is not class parity. Mage against Zeruel also still needs a manual test with a purpose-built deck. Do not interpret this as a full campaign clear rate.

## Seeded results

Each region had six capital battles per style (three seeds, both route branches). Capitals improved from **103/216 to 181/216** clears on the paired sample. The counts are from the automated pilot, not guessed from power scores.

| Region | Before | Preview |
| --- | ---: | ---: |
| Gilded Lowlands | 18/24 | 20/24 |
| Glacier March | 22/24 | 22/24 |
| Veiled Wilds | 17/24 | 24/24 |
| Threefold Reach | 6/24 | 22/24 |
| Dominion Escarpment | 6/24 | 19/24 |
| Astral Highlands | 10/24 | 21/24 |
| Dawnfire Basin | 10/24 | 23/24 |
| Twin Eclipse Range | 8/24 | 18/24 |
| World Summit | 6/24 | 12/24 |

Across the selected final results, 3,696 regional battles were simulated. The separate 1,852-lineup wave pass sampled every regional roster. This is a better difficulty ramp, not a guarantee that every class meets the original 50% benchmark.

## Skill tree

The tree keeps its slot coordinates, prerequisites, costs, and point economy.

- **Grimoire:** the first Curse that affects a foe each turn grants Guard. Max HP makes the benefit scale into later fights.
- **Tank and Flesh Wound:** max-HP-scaled Guard rewards Charge and a landed Sharp hit, respectively. They give melee an active defense instead of flat HP.
- **Lunge:** melee can reach grounded enemies beyond the front and gains damage there. It still cannot ignore Aloft.
- **Debilitate:** raises Disrupt's suppression as enemy output increases.
- **Sixfold Curse:** a strong enough Disrupt chips a Protection tier or a Halo ring once per target each turn.

Saved skill purchases still load. Start a fresh preview run for comparison. Old in-progress combat logs were recorded under different rules; this branch is not yet a migration for live ranked runs.

## Reproduce

From the GitHub preview checkout, with the repository's Node version:

```sh
node --experimental-strip-types scripts/regional-balance-run.ts --power
node --experimental-strip-types scripts/regional-balance-run.ts --fights=3
node --experimental-strip-types scripts/regional-balance-run.ts --fights=1 --waves --style=Archer
node --experimental-strip-types scripts/regional-balance-run.ts --fights=1 --finish=region-boss --brief
```

The harness uses the real run reducer, both route branches and stop choices, the generated enemy waves, and real card actions. The selected class has the actual starter in region 1 and a staged, curated deck thereafter. HP starts full at each independent battle but is not reset between its waves; the automated pilot takes Rest when offered and has bounded lookahead. There is no human playthrough or whole-campaign HP attrition in these figures. The single-wave pass starts each selected lineup to check coverage, including units that would not appear in battles the pilot lost early. Secret fights are accessed directly for balance; unlocks are tested separately.
