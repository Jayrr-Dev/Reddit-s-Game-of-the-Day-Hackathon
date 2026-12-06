# Villain Run boss equipment

One signature ring or amulet per named boss in the authored Conquest encounter tables. City Bosses drop Epic gear (20%); region guardians and secret bosses drop Legendary gear (25%). Optional dragon encounters use Legendary (25%). Sol and Fulgur have unique items for different encounter tiers. A roll is tied to the run attempt and encounter, not to card reward rerolls. It cannot award another copy of owned gear or pick an item from another boss. Boss gear is excluded from regular jewelry pools, shops, and Pandora’s Box.

The drop is awarded automatically after victory and shown separately from the card reward. Gear is run-only in local Conquest. Dev Equipment includes the complete catalog, including bosses found only on legacy routes; Illusion Training stocks all items for testing. No ranked or account rewards are changed.

## Signature catalog

| Boss ID | Source | Item | Slot |
|---|---|---|---|
| twinAxeKnight | city | Giltgate Cross | ring |
| holyKing | city | Crown Aegis | amulet |
| heroOfTheNorth | city | Last Hearth | ring |
| grandGriffon | city | Oathbound Talon | ring |
| elfQueen | city | Briar Diadem | ring |
| abbess | city | Nave Reliquary | amulet |
| dwarfKing | city | Gatebreaker Seal | ring |
| mageBorneAstra | city | Astral Echo | amulet |
| mageBorneAzula | city | Seventh Eye | ring |
| lightLordMori | city | Mori’s Benediction | amulet |
| heroOfTheSouth | city | Sunblade Signet | ring |
| desertPrince | city | Basin Standard | amulet |
| dragonRiderCaptain | city | Roost Spur | ring |
| holyDragon | city | Sunward Scale | ring |
| grandangelCambiel | region | Eclipse Signet | ring |
| grandangelGeonosis | region | Winter Mantle | amulet |
| grandangelRaziel | region | Eightfold Seal | ring |
| cervielSword | region | Threefold Accord | amulet |
| zadkielOfDominations | region | Final Edict | amulet |
| grandangelCherubiel | region | Shattered Halo | ring |
| archangelUriel | region | Crimson Verdict | ring |
| archangelZeruel | region | Twin Suns | amulet |
| archangelMikhael | region | Last Seal | amulet |
| greed | secret | Glutton’s Tithe | amulet |
| sloth | secret | Basalt Sleep | amulet |
| envy | secret | Viridian Mirror | ring |
| pride | secret | Sovereign’s Cut | ring |
| lust | secret | Velvet Thrall | ring |
| gluttony | secret | Devourer’s Coil | amulet |
| holyDragon | secret | Halo of Sol | amulet |
| fulgurDragonknight | secret | Skybreaker Spur | ring |
| previousLordOfWrath | secret | Seventh Seal | ring |
| tempestWyrm | dragon | Vael’s Storm | ring |
| fulgurDragonknight | dragon | Thunderclaw | ring |

The tradeoffs are tied to each relic rather than a shared damage cost. Costs marked “Pay X% of Max HP” are rounded up, deducted from current HP, and cannot fire if lethal. The Seventh Seal reduces the actual Max HP cap while worn and unequipping it does not restore missing current HP. Basalt Sleep disables only the Energy bank on the turn it activates. Gold and drop penalties latch when the item powers activate and apply to that battle even if the item is removed.

Item effects and condition copy live together in `src/shared/game/bossEquipment.ts`. The shared item details distinguish the effect, its activation condition, any cost, and optional lore. Rio’s master remains unnamed.
