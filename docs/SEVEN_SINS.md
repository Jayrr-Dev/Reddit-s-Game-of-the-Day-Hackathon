# Seven Sins

Start each solo fight from **Illusion Training → Scenarios → Seven Sins**. The four new entries use the approved sprites, existing arena art and combat audio. They do not change ranked Conquest or introduce new combat rules.

| Boss | Starts | Opener | Signature | What to watch |
| --- | --- | --- | --- | --- |
| Sloth | Frontline | Basalt Layer: 20 Guard | Mountain Breaker: heavy hit and Knockback | Don't spend the whole turn attacking into a fresh shield. Read the next intent before committing energy. |
| Pride | Frontline | Royal Challenge: gains Wrath | Sovereign’s Verdict: two melee hits | Brace for multiple hits rather than relying on a defense that stops just one. |
| Lust | Midline | Beckon: spell and Hex | Velvet Thrall: spell and Malaise 1 | Save Cleanse for the affliction that will cost you more next turn. |
| Gluttony | Frontline | Ravenous Lash: two melee hits | Devour: melee hit and self-heal | Time your burst around the heal and keep enough defense for the wind-up. |

Greed and Envy keep their existing training fights. See [Unit Creation & Animation](BOSS_WORKFLOW.md) for the integration and test checklist.

Every 100 years, each Sin is assigned to whoever embodies it most in the world. Fighting a Sin does not change who holds the title.

## Heights (canon)

How tall each Sin stands (Sam, 2026-12-05). Art that shows the Sins together, such as the title screen silhouettes (`SIN_HEIGHT_FEET` in `src/client/components/game/menu/KeyArt.tsx`), scales them to these heights.

| Sin | Height |
| --- | --- |
| Sloth | 8 ft |
| Greed | 7 ft |
| Pride | 6 ft |
| Lust | 5.5 ft |
| Gluttony | 5 ft |
| Envy | 4 ft |

## Campaign secret fights

The Sins were once mortal. Xatan’s immortality sends them back to Hell when defeated; the player cannot kill them in these encounters. Their motives are personal: Greed wants to teach the new Lord not to enter his vault uninvited, Sloth is bored and curious how strong the new Sin is, but only enough for a short spar, Envy resents his rise, Pride wants proof, Gluttony wants amusement, and Lust is curious about what keeps him coming back.

The World Summit encounter is **the previous Lord of Wrath**, who held the title for 700 years, not a double of the player. Defeat the other six Sins across runs to unlock his trial. The echoes are tests, not new Sin defeats. When the former Lord falls, he returns to Hell, and the title stays with the silent player.

## Sin Curio events (planned)

The secret fights with the Sins are sparring matches, not feuds or fights over their titles. An older Sin might be bored or want to test the newly risen Lord. Keep those fights separate from **Sin Curio events**, where Wraith can encounter a Sin on the road. Most Sins specialize in selling one category of item. Some encounters offer buffs or begin quests that can span the campaign.

**Greed the Gold Glutton:** Wraith enters the Gilded Vault without permission. Greed fights to punish the trespass and make him think twice about touching the gold. It is a nonlethal bout, not a lasting feud: Greed forgives Wraith if beaten. Play him as a cartoonish miser: quick to sputter, comically possessive, and dangerous even when funny. He will do anything to acquire gold. His Curio shop takes Gold for amulets and Utility cards. He keeps any gold-looking jewelry for himself; do not put gold-looking amulets or rings in his stock. Utility cards do not interest him, but he will gladly trade them for Gold. His stock rules apply to his shop, not to equipment elsewhere. He rolls five distinct offers. At 1,000 Gold or less, only Common, Uncommon, and Rare stock can appear. Above 1,000 Gold, all five slots roll from Rare, Epic, and Legendary stock, with Epic more common than Legendary.

**Sloth the Unmoving:** In a separate, non-combat Sin Curio event, Sloth sells defensive gear and cards. Use the same five-offer shop layout as the other Sin merchants. Randomly select five offers total from defensive equipment and cards, favoring Guard, buffs that improve Guard, and similar defensive effects. This shop is not part of the Frozen Hall spar.

**Local playtest:** Ordinary Curio rooms can reveal any of the seven illustrated Sin scenes. These never start combat or replace scripted secret, reward, or healing rooms. Greed and Sloth have shops; the other scenes are art and a Leave action until their dialogue or event rules are authored. The local trial uses Gold earned in that run; connected account wallets and ranked replays are unchanged.
