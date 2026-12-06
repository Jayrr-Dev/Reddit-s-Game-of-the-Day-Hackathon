# Regional balance checklist

Use [BALANCING.md](BALANCING.md) for the locked power curve. Change one region per PR; keep the other maps, encounters, loot and issued replays unchanged.

| Act | Region | Status |
| --- | --- | --- |
| 1 | Gilded Lowlands | Existing pass double-checked; unchanged |
| 2 | Glacier March | HP, damage and skill pass in PR #32; manual playtest pending |
| 3 | Veiled Wilds | HP, damage and skill pass in this PR; manual playtest pending |
| 4 | Threefold Reach | Tuned; manual playtest pending |
| 5 | Dominion Escarpment | Tuned; manual playtest pending |
| 6 | Astral Highlands | Tuned; manual playtest pending |
| 7 | Dawnfire Basin | Tuned; manual playtest pending |
| 8 | Twin Eclipse Range | Tuned; manual playtest pending |
| 9 | World Summit | Tuned; manual playtest pending |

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

## Act 3: Veiled Wilds

- [x] Audited both city routes, the capital, native patrols and the Heart of the Marsh trial. Targets: Grunt 46, Elite 131, Officer 195, City Hero 316, Region Boss 632. Envy uses the optional Region Boss band.
- [x] Set base HP: Ent Sapling 82, Grove Warden 77, Elf Bladedancer 48, Elf Archer 32, Druid 50, Thorn Caller 109, Ivory Werewolf 145, Wolf Centaur 145.
- [x] Updated the kits around Poison, Pin, and pack support. Roots Pin 2, the wolf pressures with Poison and larger hits, the centaur protects/heals the pack, and Lisan poisons instead of applying Bleed. Azula and Raziel retain their Hex/divine identities.
- [x] Boss starting HP: Lisan 174, Azula 230, Raziel 382, Envy 361. Lisan's summoned saplings use the forest kit at 45 HP, not the full road-unit stats.
- [x] New Story rules are version 67. Previous versions and Glacier's tuned numbers are preserved, and the Dev Training readouts match the new Act 3 kit. No changes to route layout, loot, or Daily/Endless rules.
- [ ] Play both city routes and the optional Envy trial. Check that Poison pressure leaves time to respond, and that Lisan's saplings don't obscure her attack tells.

## Act 4: Threefold Reach

- [x] Matched the locked power bands with separate HP and direct-damage tuning. Vows, healing, Dispel and telegraphed Hex, with distinct sword, staff and bow phases.
- [x] Story version 68 only; older saves retain their original region, roster and moves. Attack ceilings apply to a named move’s base direct damage, not buffs, statuses or scripted specials.
- [ ] Manual playtest: Check Abbey sustain, Reliquary reload, and Cerviel’s staff/bow calls and phase-two opening.

| Encounter unit | Starting HP | Estimated power / target |
| --- | ---: | ---: |
| `battleNun` | 149 | 115 / 115 |
| `templar` | 269 | 329 / 329 |
| `penitentBlade` | 155 | 115 / 115 |
| `reliquarySister` | 77 | 114 / 115 |
| `inquisitor` | 227 | 329 / 329 |
| `sevenEyedOracle` | 360 | 329 / 329 |
| `choirNun` | 112 | 115 / 115 |
| `priest` | 124 | 115 / 115 |
| `sunPriest` | 118 | 115 / 115 |
| `sunMage` | 92 | 115 / 115 |
| `holyDragon` | 397 | 1184 / 1183 |
| `abbess` | 356 | 590 / 591 |
| `twinAxeKnight` | 386 | 591 / 591 |
| `cervielSword` | 510 | 1182 / 1183 |

## Act 5: Dominion Escarpment

- [x] Matched the locked power bands with separate HP and direct-damage tuning. Armored dwarf lines, guarded reloads, rune Burn, and deliberate knockback windows.
- [x] Story version 69 only; older saves retain their original region, roster and moves. Attack ceilings apply to a named move’s base direct damage, not buffs, statuses or scripted specials.
- [ ] Manual playtest: Check cannon and musketeer reloads, the alternate city bosses, and Zadkiel’s guard windows.

| Encounter unit | Starting HP | Estimated power / target |
| --- | ---: | ---: |
| `dwarfShieldbearer` | 180 | 288 / 288 |
| `dwarfMiner` | 232 | 288 / 288 |
| `tunnelCutter` | 311 | 288 / 288 |
| `dwarfCrossbow` | 180 | 288 / 288 |
| `dwarfMusketeer` | 249 | 289 / 288 |
| `dwarfCannon` | 397 | 827 / 828 |
| `runesmith` | 445 | 829 / 828 |
| `runePriest` | 248 | 288 / 288 |
| `gluttony` | 1171 | 2214 / 2214 |
| `dwarfKing` | 378 | 1106 / 1107 |
| `mageBorneAstra` | 680 | 1107 / 1107 |
| `zadkielOfDominations` | 1073 | 2214 / 2214 |

## Act 6: Astral Highlands

- [x] Matched the locked power bands with separate HP and direct-damage tuning. Astral Frost, Shock and warding, with distinct mounted dives and Mori’s retainers. Dedicated boss escorts use 40% of their solo tier target.
- [x] Story version 70 only; older saves retain their original region, roster and moves. Attack ceilings apply to a named move’s base direct damage, not buffs, statuses or scripted specials.
- [ ] Manual playtest: Check mounted dive, frost/ward sequences, and city Mori with both escorts.

| Encounter unit | Starting HP | Estimated power / target |
| --- | ---: | ---: |
| `constellationGuard` | 863 | 2080 / 2081 |
| `starBlade` | 424 | 724 / 724 |
| `griffonKnight` | 1178 | 2081 / 2081 |
| `starArcher` | 392 | 725 / 724 |
| `astralMage` | 570 | 724 / 724 |
| `archmage` | 1297 | 2081 / 2081 |
| `starCleric` | 384 | 724 / 724 |
| `lust` | 1884 | 4146 / 4146 |
| `lightLordMori` | 995 | 2073 / 2073 |
| `paladin` | 651 | 832 / 832 (escort) |
| `hornedSentinel` | 474 | 833 / 832 (escort) |
| `grandangelCherubiel` | 1505 | 4147 / 4146 |

## Act 7: Dawnfire Basin

- [x] Matched the locked power bands with separate HP and direct-damage tuning. Bleed from blades, Burn from sun mages, and sand riders that pull before their charged strike.
- [x] Story version 71 only; older saves retain their original region, roster and moves. Attack ceilings apply to a named move’s base direct damage, not buffs, statuses or scripted specials.
- [ ] Manual playtest: Check bleed/burn timing, the Prince’s summon and mounted charge, and Uriel’s fire finisher.

| Encounter unit | Starting HP | Estimated power / target |
| --- | ---: | ---: |
| `royalGuard` | 1755 | 5233 / 5234 |
| `duneSpearman` | 888 | 1819 / 1820 |
| `desertBlade` | 1057 | 1820 / 1820 |
| `sandStriderRider` | 3089 | 5234 / 5234 |
| `sandArcher` | 485 | 1819 / 1820 |
| `princesMarksman` | 760 | 1821 / 1820 |
| `sunMage` | 738 | 1819 / 1820 |
| `sunPriest` | 885 | 1821 / 1820 |
| `templar` | 2654 | 5234 / 5234 |
| `inquisitor` | 2047 | 5234 / 5234 |
| `pride` | 2951 | 7762 / 7762 |
| `heroOfTheSouth` | 1194 | 3881 / 3881 |
| `desertPrince` | 1516 | 3882 / 3881 |
| `archangelUriel` | 2281 | 7762 / 7762 |

## Act 8: Twin Eclipse Range

- [x] Matched the locked power bands with separate HP and direct-damage tuning. Sun-side Shock and moon-side Hex, guarded riders, and distinct eclipse boss patterns. Dedicated boss escorts use 40% of their solo tier target.
- [x] Story version 72 only; older saves retain their original region, roster and moves. Attack ceilings apply to a named move’s base direct damage, not buffs, statuses or scripted specials.
- [ ] Manual playtest: Check Wyvern Charge, correctly keyed bolt reload, both capital escorts, and Zeruel’s twin suns.

| Encounter unit | Starting HP | Estimated power / target |
| --- | ---: | ---: |
| `moonKnight` | 3790 | 13160 / 13160 |
| `sunKnight` | 5399 | 13160 / 13160 |
| `drakeSquire` | 1832 | 4577 / 4577 |
| `wyvernRider` | 7532 | 13160 / 13160 |
| `drakeArcher` | 1258 | 4577 / 4577 |
| `eclipseMage` | 5399 | 13160 / 13160 |
| `dragonTamer` | 2005 | 4577 / 4577 |
| `fulgurDragonknight` | 3360 | 14532 / 14534 |
| `dragonRiderCaptain` | 2456 | 7266 / 7267 |
| `archangelZeruel` | 2429 | 7267 / 7267 |
| `lightLordMori` | 3516 | 14536 / 14534 |
| `wingedLancer` | 2688 | 5264 / 5264 (escort) |
| `wingedArcher` | 968 | 1832 / 1831 (escort) |

## Act 9: World Summit

- [x] Matched the locked power bands with separate HP and direct-damage tuning. Angelic wards, holy light, trumpet effects, and arena-specific celestial phases. The six Sins in the Seven Seals trial keep their homage kits but are tuned to the Act 9 Officer band (they fought at base stats, about 140-350 power, before). Mikhael retains his authored scripted damage behavior and phase split. The Elite inversion is intentional under the locked table; assess multiple-Elite waves in play.
- [x] Story version 73 only; older saves retain their original region, roster and moves. Attack ceilings apply to a named move’s base direct damage, not buffs, statuses or scripted specials.
- [ ] Manual playtest: Check flying units, high-pressure Elite groups, both city bosses, and Mikhael’s sword-to-spear transition with no Halo in Story.

| Encounter unit | Starting HP | Estimated power / target |
| --- | ---: | ---: |
| `hornedSentinel` | 8491 | 33090 / 33090 |
| `wingedLancer` | 11443 | 33089 / 33090 |
| `angelAssassin` | 5395 | 11509 / 11510 |
| `wingedArcher` | 3643 | 11511 / 11510 |
| `angelMage` | 4804 | 11510 / 11510 |
| `apollyonSeraph` | 4214 | 15697 / 15698 |
| `angelArcher` | 3623 | 11511 / 11510 |
| `previousLordOfWrath` | 6803 | 27212 / 27213 |
| `grandangelSariel` | 4489 | 13607 / 13606 |
| `grandangelApollyon` | 3496 | 13605 / 13606 |
| `archangelMikhael` | 4984 | 27211 / 27213 |
| `greed` (Seven Seals) | 3330 | 15696 / 15698 |
| `sloth` (Seven Seals) | 8073 | 15698 / 15698 |
| `envy` (Seven Seals) | 4777 | 15699 / 15698 |
| `pride` (Seven Seals) | 5898 | 15697 / 15698 |
| `gluttony` (Seven Seals) | 4079 | 15700 / 15698 |
| `lust` (Seven Seals) | 4046 | 15699 / 15698 |

## Review order and verification

- Draft sequence: [#32 Glacier March](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/32), [#33 Veiled Wilds](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/33), [#34 Threefold Reach](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/34), [#35 Dominion Escarpment](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/35), [#36 Astral Highlands](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/36), [#37 Dawnfire Basin](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/37), [#38 Twin Eclipse Range](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/38), [#39 World Summit](https://github.com/Jayrr-Dev/Reddit-s-Game-of-the-Day-Hackathon/pull/39). Review from the bottom of the stack (Glacier) upward. Gilded Lowlands was checked, not changed.
- World Summit gameplay commit `d2e89e57`: 1,481 unit tests passed, TypeScript passed, and the local production build passed. No preview or deployment changed.
- Detached combination of main `e56d11c8` and the regional stack `d2e89e57`: clean merge tree and 110 focused checks passed, including Channel, older rules, all changed regions, and current boss mechanics. A real Story encounter setup also confirmed Mikhael still transitions to spear form without Halo under both old and new rules.
- Manual playtests remain open. In particular, assess multi-Elite groups where the locked curve places individual Elites above Officers, City Heroes, or the Region Boss. Re-run combined checks if main or a regional branch changes before merging.

- Release integration: new Story runs use v74, which carries the Act 2–9 balance forward and adds the Kuromori Colossus branches. Existing v66–73 rules are preserved; no Reddit deployment is implied by the merge.

## For the next region

- [ ] Read the locked row and inventory every real site, reinforcement, named boss, and optional fight.
- [ ] Measure power using the current move kit, HP, encounter might, and role. Record estimates and any deliberate exceptions.
- [ ] Tune HP and attack values, then update the moves around the region’s strengths. Keep skill names and animation cues unless intentionally changing them.
- [ ] Check preview/intent values and damage resolution. Test fresh Story and an older saved replay. Record automated results and what still needs a human playtest.
- [ ] Open one PR for that region. Do not merge or deploy the playtest without approval.
