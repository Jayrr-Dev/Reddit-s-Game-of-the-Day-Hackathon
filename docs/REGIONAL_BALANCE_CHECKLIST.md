# Regional balance checklist

Use [BALANCING.md](BALANCING.md) for the locked power curve. Change one region per PR; keep the other maps, encounters, loot and issued replays unchanged.

| Act | Region | Status |
| --- | --- | --- |
| 1 | Gilded Lowlands | Existing pass double-checked; unchanged |
| 2 | Glacier March | HP, damage and skill pass in this PR; manual playtest pending |
| 3 | Veiled Wilds | Not started |
| 4 | Threefold Reach | Not started |
| 5 | Dominion Escarpment | Not started |
| 6 | Astral Highlands | Not started |
| 7 | Dawnfire Basin | Not started |
| 8 | Twin Eclipse Range | Not started |
| 9 | World Summit | Not started |

## Act 1: Gilded Lowlands

- [x] Confirmed existing road-unit power scores of about 6–7 against 7. Arturus, Cambiel and Greed are about 91, 182 and 180 against 90, 180 and 180.
- [x] Left the existing stats, skills, encounters, and replay gate in place.
- [ ] Revisit named officer examples only if live play exposes a problem. Their catalog scores vary; this was not a fresh officer rework.

## Act 2: Glacier March

- [x] Audit the units used by the actual Story routes, formations and bosses. Act 2 targets: Grunt 17, Elite 49, Officer 77, City Hero 155, Region Boss 310. The sampled routes had no separate Officer-class combatant; do not create one simply to fill a spreadsheet row. Sloth uses the Region Boss target as an optional boss.
- [x] Apply base HP to the eight native units, not a blanket multiplier to every wave. Grunt HP: Warden 38, Spearman 45, Trapper 27, Ranger 25, Whaler 23, Witch 27, Priest 24. Mammoth Rider: 78 HP.
- [x] Tune damage and support without losing roles: Warden blocks then knocks back; Spearman presses the front; Trapper/Ranger build Frost and hinder movement; Whaler follows Frost with knockback and still reloads; Witch controls tempo; Priest heals; Mammoth keeps Heavy and its short mounted charge.
- [x] Tune boss encounters: Hero of the North 116 HP and a knockback finisher; Geonosis 267 HP with Frost on Whitefall and knockback on Absolute Winter; Sloth 230 HP with his existing skill set and audiovisual cues. These are starting HP, not effective HP or HP after a phase transition.
- [x] Preserve the old catalog/skills and boss wave might for version 65 and older. Only new version 66 Story runs use the Glacier pass. No changes to the Daily or Endless rules, map layouts, or wave rosters.
- [x] Add regression tests through Story combat and the map encounter generator. The score is an estimate, not a replacement for a run.
- [ ] Play a fresh Story run with at least two starter classes. Verify the terrain routes, Whaler reload, Mammoth charge, boss telegraphs, boss-prep rest, and the optional Sloth fight in game.

## For the next region

- [ ] Read the locked row and inventory every real site, reinforcement, named boss, and optional fight.
- [ ] Measure power using the current move kit, HP, encounter might, and role. Record estimates and any deliberate exceptions.
- [ ] Tune HP and attack values, then update the moves around the region’s strengths. Keep skill names and animation cues unless intentionally changing them.
- [ ] Check preview/intent values and damage resolution. Test fresh Story and an older saved replay. Record automated results and what still needs a human playtest.
- [ ] Open one PR for that region. Do not merge or deploy the playtest without approval.
