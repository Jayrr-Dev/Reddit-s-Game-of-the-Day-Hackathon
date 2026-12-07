# Villain Run: Event Design Guidelines

## How to use this guide

- These are event-design guidelines, not a checklist of rewards to stack into one event. Pick a reward and a tradeoff that fit the rarity and the scene.
- **Event roll weights:** Common **35%**, Uncommon **23%**, Rare **18%**, Epic **14%**, Legendary **10%**. Total: **100%**. These are event rarity weights, not the odds of individual outcomes.
- **Global pool target (44):** 16 Common, 12 Uncommon, 8 Rare, 5 Epic, 3 Legendary.
- **Target per region (30):** 12 Common, 8 Uncommon, 5 Rare, 3 Epic, 2 Legendary. Content targets do not change roll weights.
- **Temporary boosts:** State the duration in the design. A next-fight buff, a multi-fight blessing, and a rest-of-run boost are different rewards.
- **Presentation:** Follow `docs/EVENT_UI_SPEC.md` and `ART_STYLE.md`. Use full-screen splash art with UI overlaid, action-first choices, and the persistent dialogue bar for what happens after a choice. Show costs and immediate instructions where appropriate, but keep hidden rewards and outcomes out of the setup.

## Moral choices

- Aim for moral tension in roughly 30% of authored events, not 30% of event rolls. Leave simple curios, comedy, and homages room to breathe.
- Wraith is the demon and villain. Sparing someone need not redeem him or earn a prize. Sometimes he gives up power; sometimes he simply refuses to do Heaven's work for it.
- Give a selected act of deliberate cruelty a real immediate reward and exactly one eligible random World Curse. Hint at the price before the action; reveal the seal afterward. Reserve white Judgement cards for an angelic sentence instead of stacking both penalties by default.
- The first wave is The Stone Brake (Dominion Escarpment) and Bread for Tomorrow (Gilded Lowlands). These are new-run Story Curios and do not change rarity weights.

## Common · 35%

- **Choices:** Take gold, heal, or get nothing. Keep the interaction simple.
- **Typical rewards:** **12–18 gold**, heal **7–12% of max HP**, or occasionally a Common card, item, or utility. Apples can appear where their acquisition rules permit.
- **Boosts:** Small temporary stat boost of **15%**, or a stat boost of **10%** for the rest of the run.

## Uncommon · 23%

- **Choices:** Take a safe reward or pay gold for a card. Sometimes offer to destroy a card, including destroying one in exchange for gold.
- **Typical rewards:** Up to **30 gold**, heal up to **14% of max HP**, a card that can be Rare, or a random or predetermined utility item.
- **Boosts:** Temporary **10%** stat boost.

## Rare · 18%

- **Choices:** Take the safe option, trade gold or HP, or accept a curse. Luck-based events, including slot machines, fit here.
- **Typical rewards:** **50–100 gold**, healing, a temporary damage boost, or cards from **Common through Epic**. Rare-or-better card offers can be featured.
- **World Items and curses:** World Items such as a **Tome of Regret**; **War**, **Famine**, or a random curse.
- **Deck decisions:** Thin the deck, destroy a card for gold, change classes, or let the player choose draw order.
- **Boosts:** Small rest-of-run boost of **10–20%**.

## Epic · 14%

- **Choices:** Pay for a special reward, take the safer option, or make a wager in a luck-based event.
- **Typical rewards:** Event-only cards or summons, bigger heals, **Rare-or-better equipment**, **1 Realm Apple**, or **1 Hex Box**. A cursed choice can award up to **72 gold**; larger wager events can award **100–200 gold**.
- **Boosts and blessings:** **50%** buff for the next fight; a short, powerful boost; a stat boost such as **+20% max HP**; **20–30%** for the rest of the run. Example blessing: start the next **3 fights** with **50 Guard** on turn one.
- **Curses:** **Conquest** or **War**.
- **Deck and item trades:** Destroy multiple cards for a new card; trade a card for a buff; send a card to the Hell Coffin; replace cards of one type with another type; destroy half the deck; or replace the entire deck with random cards. Trade an item for gold or swap it for another item.
- **Run-ending bargains:** End the current run in exchange for double stash capacity or double gold on the next run.

## Legendary · 10%

- **Choices:** Make a consequential story decision. For example, offer the apple, steal the notebook, or walk away. Use major characters such as the Sins, names drawn from the world’s lore, and subtle nods to other games.
- **Structure:** A condition-based quest, a chain across multiple Curios with branching decisions, or a high-risk, high-reward encounter. Deadly traps fit here.
- **Signature prizes:** Event-only cards or equipment, including signature cards such as **Gravenote** and **Lantern Whelp**. Alternate paths can offer an Epic card or a large heal instead. Wagers can pay **200–500 gold**.
- **Equipment and World Items:** **Epic or Legendary equipment**; Realm Apples, Hex Boxes, or bundles such as **3 Tomes of Regret**, **3 Realm Apples**, or **2 Hex Boxes**.
- **Curses:** Death or Famine can be the price of a choice. Make sure the Legendary pool also offers meaningful ways to obtain **Conquest Curses**.
- **Boosts and drawbacks:** Full HP heal; **50–75%** next-fight buff; **+5** to a stat; powerful Imbues; **20–40%** rest-of-run boosts; or **20–50%** rest-of-run debuffs. Luck or gold gain can rise as high as **100%** after a progression condition. Run-changing blessings can include reviving at **50% HP** after dying.
- **Deck and item trades:** Destroy multiple cards for new cards; send up to **3 cards** to the Hell Coffin; replace the deck with random cards; destroy it and rebuild with random **Epic and Legendary** cards; or cut it down to **5 cards**. Trade multiple Epic or Legendary cards for Epic or Legendary equipment or gold, or swap an item for a random **Rare-or-better** item.

## Regional variety: four special entries per region

- Plan **2 funny, weird, or absurd events** and **2 gaming-culture or meme homages** in each region’s existing **30-event** target. Do not apply this quota to the Global pool.
- Build each premise around the local landscape, residents, work, or customs. An homage must still make sense to someone who misses the reference. Reference names below are writer notes only; use original art, characters, and in-world dialogue.
- Plan **1–2 recurring characters per region**, restricted to their own region. Use a named character only when their judgment, humor, or relationship with Wraith matters. Let objects, places, hazards, and atmosphere carry the rest.
- Keep direct Wraith lore for select encounters. A local may change how they see him without knowing his past. Do not expose the Azrael reveal early or turn every event into a questline.
- Every pitch below includes a proposed rarity, player choices and outcomes, cast requirement, and splash-art direction. Unspecified amounts and durations are balance work, not final values. These are **drafts only**; no code, artwork, or live event changes.
- **Art for all entries:** Full-bleed original splash in the current `ART_STYLE.md` style. Leave quiet room for the approved overlays and keep focal subjects visible at wide and narrow crops. Recurring characters keep the same facial design, silhouette and signature props. No painted text, reward spoilers, game logos, or copied character designs.

### Gilded Lowlands

- **People:** Market hands, bridge wardens, millers and tenant farmers.
- **Recurring local (draft):** Pella Reed · Reedbank mill cottages, Gilded Lowlands · Bridge toll clerk who uses the toll chest to quietly return overpaid coins. She treats Wraith like any other traveler until he decides what to do with the toll records.
- **Return beat:** Bring back a canceled receipt to see whose debts Pella erased.

- **The Toll Collector’s Goose** (Odd · Common)
  - **Choices and outcomes:** Present an empty hand → 15 gold falls from the goose’s stolen toll purse. Leave → nothing.
  - **Character needed:** Pella Reed; she introduces the toll fraud without a lore speech.
  - **Splash art:** Rainy bridge booth, stern clerk and fat goose with a red tax ribbon on the right; quiet river mist left.
- **A Rent for the Rain** (Odd · Uncommon)
  - **Choices and outcomes:** Dry the ledger → heal 12% max HP from a flask tucked under it. Tear out one entry → destroy a chosen card for gold. Leave → nothing.
  - **Character needed:** Pella Reed; this follow-up reveals who’s paying for her kindness.
  - **Splash art:** Flooded mill office, rain confined inside an open ledger, pale window light and open space left.
- **The Crockery Accord** (Gaming · Common · Zelda pot-breaking)
  - **Choices and outcomes:** Break the cracked pot → 16 gold. Leave it → nothing. A tiny pot sits inside the big one, completely intact.
  - **Character needed:** None; the pot carries the joke.
  - **Splash art:** Abandoned river-market stall with a single cracked blue pot, chipped terracotta scattered behind.
- **A Dry Square of Earth** (Gaming · Uncommon · Minecraft first-night shelter)
  - **Choices and outcomes:** Wall up the gap → heal 13% max HP. Search the bedding → random Common utility. Leave → nothing.
  - **Character needed:** None; the absent farmer is implied by the bedroll.
  - **Splash art:** Dusk under a sod-roofed farm hut, an unfinished wall framing the gathering mist.

### Glacier March

- **People:** Ice ferrymen, winter rangers, fishers and sleigh couriers.
- **Recurring local (draft):** Runa Knots · Frozen Crossing, Glacier March · Ferries people she’s officially forbidden to carry. She sees Wraith as one more passenger stranded by somebody else’s decree.
- **Return beat:** Return along the lake after the thaw to learn whom she ferried last.

- **The Fare Is a Joke** (Odd · Common)
  - **Choices and outcomes:** Tell a bad joke → Runa cracks once and hands over 14 gold in change. Leave → nothing.
  - **Character needed:** Runa Knots; deadpan dialogue sells the turn.
  - **Splash art:** Ice ferry against a pale blue floe, Runa with a lantern and two unused seats; fog left.
- **The Mittens Are Fighting** (Odd · Common)
  - **Choices and outcomes:** Separate the mittens → heal 8% max HP from their shared warmth. Leave → nothing.
  - **Character needed:** None; animate neither mitten in the splash.
  - **Splash art:** Two red wool mittens pulling at the same thread on a snowbank, outsized tracks leading away.
- **Cargo Without Waking** (Gaming · Rare · Death Stranding cargo crossing)
  - **Choices and outcomes:** Haul the stacked parcel sled across → lose 8% max HP and receive 70 gold. Ask Runa to ferry it → a small heal instead. Leave → nothing.
  - **Character needed:** Runa Knots; she trusts Wraith with cargo she cannot leave behind.
  - **Splash art:** Tall uneven bundles strapped to a low sled on black ice, Runa and her lantern on the far right.
- **The Ridge Replay** (Gaming · Uncommon · speedrunning ghost lines)
  - **Choices and outcomes:** Follow the frozen footprints → temporary +10% dodge for the next fight. Cut your own line → 25 gold from an old cairn. Leave → nothing.
  - **Character needed:** None; tracks tell the story.
  - **Splash art:** Plunging white ridge with faint overlapping blue tracks turning down a nearly invisible switchback.

### Veiled Wilds

- **People:** Elven herbkeepers, marsh fishers, reed cutters and spore gatherers.
- **Recurring local (draft):** Iven Moth · Elven Reach, Veiled Wilds · Marsh apothecary who labels antidotes with terrible lies so soldiers stop confiscating them. Wraith can keep the cover intact or profit from it.
- **Return beat:** A later marsh encounter can reflect which mislabeled bottle Wraith took.

- **The Eel’s Trial** (Odd · Common)
  - **Choices and outcomes:** Return the stolen spoon → 13 gold washed out of a reed basket. Leave → nothing.
  - **Character needed:** None; show an ordinary eel balanced in a makeshift courtroom.
  - **Splash art:** Tiny courtroom made of reeds on a mud shelf, silver eel on a soggy cushion.
- **Do Not Drink This** (Odd · Uncommon)
  - **Choices and outcomes:** Ask Iven for the bottle labeled poison → heal 14% max HP. Buy the wrapped bundle → predetermined Common utility. Leave → nothing.
  - **Character needed:** Iven Moth; his fussy insistence on the false label is the joke.
  - **Splash art:** Low apothecary jetty, mismatched bottles and one vivid green stopper; keep Iven’s face clear.
- **Three Before the Rain** (Gaming · Common · Pokémon starter choice)
  - **Choices and outcomes:** Pick one of three seed pods → one of three preset Common utilities, from an original regional set. Leave → nothing.
  - **Character needed:** None; the pods aren’t talking mascots.
  - **Splash art:** Three differently shaped seed pods in damp clay cups under slanted rain; unusual seeds, not familiar silhouettes.
- **Trade a Few Words** (Gaming · Rare · Hollow Knight’s quiet benches)
  - **Choices and outcomes:** Sit on the reed bench → heal 12% max HP. Give Iven a card to wrap around an antidote → destroy it for 55 gold. Leave → nothing.
  - **Character needed:** Iven Moth; he recognizes that Wraith came back rather than treating him as a stranger.
  - **Splash art:** Lonely plank bench amid softly lit marsh reeds, an apothecary’s pack at one end.

### Threefold Reach

- **People:** Cathedral sextons, petty court officers, clerks and caravan petitioners.
- **Recurring local (draft):** Canon Neris Vell · Cathedral Way, Threefold Reach · Records petitions that the court refuses to hear. Notices that Heaven’s paperwork treats Wraith as a verdict, not a person.
- **Return beat:** A later court petition can use the name or mark Wraith left in the ledger.

- **The Saint of Misfiling** (Odd · Common)
  - **Choices and outcomes:** Return the stamped pigeon → 18 gold in filing fees. Leave → nothing.
  - **Character needed:** Canon Neris Vell; the joke is that she takes the pigeon’s rank seriously.
  - **Splash art:** Cathedral records aisle with one pigeon in a cloth insignia, stamp pads and tall shelves.
- **The Third Witness** (Odd · Uncommon)
  - **Choices and outcomes:** Swear on the honest chair → heal 10% max HP. Let the lying chair testify → 27 gold in witness expenses. Leave → nothing.
  - **Character needed:** None; three chairs and conflicting shadows do the work.
  - **Splash art:** Court recess with three oak chairs, one casting the shadow of an upright person.
- **A Deck for the Defendant** (Gaming · Rare · Slay the Spire’s deck-removal choices)
  - **Choices and outcomes:** Hand Neris a card as evidence → remove it for 60 gold. Keep it and hear the petition → heal 10% max HP instead. Leave → nothing.
  - **Character needed:** Canon Neris Vell; she protects a stranger’s name after seeing Wraith choose what to put on record.
  - **Splash art:** Side chapel turned hearing room, torn witness seals and a ledger opened to a dark empty line.
- **The Pot Moves Second** (Gaming · Rare · turn-order memes)
  - **Choices and outcomes:** Move the first of three cards to the front of the next battle’s opening draw for 50 gold, or decline. Leave → no change.
  - **Character needed:** None; the urn tapping last is a visual cue, not a speaking character.
  - **Splash art:** Waiting chamber with three numbered positions represented by wax seals, and one crooked funeral urn.

### Dominion Escarpment

- **People:** Dwarven smiths, demi-demon forge hands, chain hoist crews and ash-road caravans.
- **Recurring local (draft):** Dorr Flintvein · Deep Forge, Dominion Escarpment · Hoist inspector who keeps workers alive by certifying their repairs off the books. Wraith’s response determines whether Dorr considers him a guest or a bad omen.
- **Return beat:** Dorr can reappear at an ash-road hoist to inspect the same imperfect work.

- **The Anvil Takes a Break** (Odd · Common)
  - **Choices and outcomes:** Pull up a stool → warm yourself and heal 9% max HP. Leave → nothing.
  - **Character needed:** None; the anvil is wrapped in a worker’s blanket.
  - **Splash art:** An anvil tucked beside a forge like an old worker on break, warm coals against cool tunnel stone.
- **The Queue Is Load-Bearing** (Odd · Uncommon)
  - **Choices and outcomes:** Take a number → 26 gold when Dorr pays out a decades-old claim. Hold the beam → a Common utility from the repair rack. Leave → nothing.
  - **Character needed:** Dorr Flintvein; he judges Wraith by whether he helps with the beam.
  - **Splash art:** Deep Forge ledge and a crooked queue of stone counterweights holding up a walkway, dwarf at the far right.
- **Struck Once Too Often** (Gaming · Epic · Minecraft anvil limits)
  - **Choices and outcomes:** Trade a chosen card plus 75 gold → transfer one compatible Imbue to another valid card, respecting rarity limits. Leave → keep both unchanged.
  - **Character needed:** Dorr Flintvein; he breaks procedure, not the game’s rules, if Wraith accepts the cost.
  - **Splash art:** An old anvil split along one hairline crack, scorch trails, Dorr’s silhouette by the bellows.
- **The One Honest Lever** (Gaming · Rare · dungeon lever puzzle tropes)
  - **Choices and outcomes:** Pull the brass lever → 80 gold or a Famine curse. Pull the wooden lever → heal 9% max HP. Leave → nothing.
  - **Character needed:** None; machine labels are worn away.
  - **Splash art:** Three lift levers overlooking a chain elevator and the far face of a smoky escarpment.

### Astral Highlands

- **People:** Observatory keepers, star-salvagers, hill shepherds and traveling astrologers.
- **Recurring local (draft):** Sera Vane · Old Observatory, Astral Highlands · Salvages star charts rejected for disagreeing with Heaven’s official sky. Wraith’s path is the one entry she can’t make sit still.
- **Return beat:** Return to see whether Sera records his route as a fact or leaves it open.

- **The Sheep That Count You** (Odd · Common)
  - **Choices and outcomes:** Stand still while the flock counts → heal 11% max HP. Leave → nothing.
  - **Character needed:** None; no shepherd is needed.
  - **Splash art:** A crescent of sheep staring down from a hill, tiny star reflections in their eyes, shepherd’s lantern left unlit.
- **Complaint Against a Star** (Odd · Uncommon)
  - **Choices and outcomes:** File Sera’s complaint by weight → 28 gold. File it by brightness → random Common utility. Leave → nothing.
  - **Character needed:** Sera Vane; Wraith’s willingness to humor her earns an honest reading later.
  - **Splash art:** Star-salvage desk outside a dome, a tiny captive star bending one brass scale pan.
- **The Cartographer Looks Up** (Gaming · Epic · Outer Wilds’ observation puzzles)
  - **Choices and outcomes:** Use Sera’s lens when two stars align → take one of three Epic card offers at an HP cost. Decipher the chart by hand → small heal. Leave → nothing.
  - **Character needed:** Sera Vane; she lets Wraith decide whether the chart should predict him.
  - **Splash art:** Broken observatory roof, two stars in the lens’s arc, Sera silhouetted in a right-hand aisle.
- **The Same Hill Twice** (Gaming · Rare · Celeste’s repeat attempts)
  - **Choices and outcomes:** Climb the mirrored trail → pay 8% max HP for a strong one-fight Mobility-themed buff. Take the lower path → 55 gold. Leave → nothing.
  - **Character needed:** None; abandoned cairns do the storytelling.
  - **Splash art:** Two paths looping around one star-lit hill, one drawn by bootmarks and one by faint reflected stars.

### Dawnfire Basin

- **People:** Wellkeepers, salt traders, glassworkers and desert-pilgrimage guides.
- **Recurring local (draft):** Najet Sunclay · Dawn Dominion, Dawnfire Basin · Keeps the old cistern usable by charging the rich and serving the thirsty. She distrusts divine edicts and tests whether Wraith also mistakes power for permission.
- **Return beat:** The next cistern visit reflects whether he filled the basin or emptied it.

- **The Cistern’s Tip Jar** (Odd · Common)
  - **Choices and outcomes:** Drop a pebble → 17 gold comes back in the bucket. Leave → nothing.
  - **Character needed:** None; the bucket and its echo are enough.
  - **Splash art:** Sun-bleached stone cistern, empty copper tip cup, a wet bucket in a sea of dry sand.
- **Shade on Layaway** (Odd · Uncommon)
  - **Choices and outcomes:** Rent a strip of shade from Najet → heal 13% max HP for a small fee. Fold the unused shade → Common utility. Leave → nothing.
  - **Character needed:** Najet Sunclay; she treats shade as seriously as water.
  - **Splash art:** Dune waystation, a single slab of impossibly crisp shade folded between wooden clips.
- **The Pedestal Is Warm** (Gaming · Rare · Zelda desert shrine puzzles)
  - **Choices and outcomes:** Shift the mirror to the pedestal → next-fight damage boost. Sell the removable prism → 65 gold. Leave → nothing.
  - **Character needed:** None; tracks in the sand give the riddle.
  - **Splash art:** Half-buried sandstone chamber, one mirrored shaft of sunlight meeting a warm pedestal.
- **The Long Way Round** (Gaming · Epic · Journey’s dune descents)
  - **Choices and outcomes:** Follow Najet down the glass dune → trade HP for a Rare-or-better item. Walk behind her on the shaded side → heal instead. Leave → nothing.
  - **Character needed:** Najet Sunclay; she chooses to show Wraith the route reserved for locals.
  - **Splash art:** Long copper dune at dusk with cool violet shadows and two lines cut into the sand; robed guide on the right.

### Twin Eclipse Range

- **People:** Lunar pass porters, dragon roost keepers and eclipse patrols.
- **Recurring local (draft):** Tovin Ashwing · Eclipse Dominion roosts, Twin Eclipse Range · Keeps the flock fed after the patrols requisitioned its winter stores. He tests whether Wraith can put a dependent creature before the prize.
- **Return beat:** The same dragon can later return a found object, without leaving the Range.

- **A Dragon’s Small Claims** (Odd · Uncommon)
  - **Choices and outcomes:** Settle the disputed saddle buckle → 28 gold. Hand it back to Tovin → a Common utility. Leave → nothing.
  - **Character needed:** Tovin Ashwing; he interprets the dragon’s precise pettiness.
  - **Splash art:** Basalt ledge, sleepy dragon tail curled tightly around a single buckle, keeper lower right.
- **The Shadow Is Early** (Odd · Common)
  - **Choices and outcomes:** Step on the eclipse shadow → 15 gold shakes off the stones. Leave → nothing.
  - **Character needed:** None; the wrong shadow is the whole scene.
  - **Splash art:** Two offset mountain shadows cast by one half-covered sun, tiny clear coin glints near the trail.
- **The Roost Ledger** (Gaming · Epic · Monster Hunter’s part-based crafting)
  - **Choices and outcomes:** Give Tovin an equipment piece → swap for a random Rare-or-better item from the roost salvage pool. Patch the harness instead → temporary next-fight defense. Leave → nothing.
  - **Character needed:** Tovin Ashwing; Wraith pays in something useful rather than taking from the hatchlings.
  - **Splash art:** High roost workshop, shed scale plates arrayed by size, one harness and a nest lit in ember red.
- **The Stair Is Optional** (Gaming · Rare · Skyrim mountain shortcut meme)
  - **Choices and outcomes:** Take the diagonal goat path → lose 8% max HP for 75 gold. Take the marked stair → heal 10% max HP at the sheltered landing. Leave → nothing.
  - **Character needed:** None; the only local is a silent distant goat.
  - **Splash art:** Stepped moonlit pass beside a ridiculous diagonal track straight up the scree.

### World Summit

- **Regional rule:** This is the place closest to Heaven, not Heaven itself. Give every Summit event at least one clear celestial motif: trumpets, angelic figures or imagery, shafts of light, halos, winged seals, or holy relics. Let the motif affect the scene, not just decorate it. In some open-air scenes, tiny angels fly across distant gaps in the cloud. They are an occasional sight, not a fight or a compulsory cameo.
- **People:** Archivists and penitents tend the approach to Heaven’s Gate. Angelic watchers pass above them.
- **Recurring local (draft):** Istra Vale · Heaven’s Gate, World Summit · A former gate scribe who can open a service stair without changing the official record. She gives Wraith the discretion Heaven never offered him, without revealing his past.
- **Return beat:** At a later watchpost, Istra has slipped Wraith’s blank docket under the angelic seal. Its light shows whether he left a mark.

- **The Form After the End** (Odd · Uncommon)
  - **Choices and outcomes:** File a blank docket → 29 gold in back wages. File a complaint → remove one chosen card; the seal vaporizes the evidence before Istra can read it. Leave → nothing.
  - **Character needed:** Istra Vale; she apologizes only to the holy seal.
  - **Splash art:** Istra’s tiny desk beneath a towering white gate; one wing-shaped wax seal throws a halo onto the desk. Distant angels sometimes cross the light above.
- **The Trumpet That Took a Breath** (Odd · Common)
  - **Choices and outcomes:** Wait for the note → heal 11% max HP as a warm breath escapes from the trumpet. Leave → nothing. The note itself never comes.
  - **Character needed:** None.
  - **Splash art:** A suspended silver trumpet drawing a ribbon of cloud into its bell. Its mouthpiece is frosted, its bell sunlit; the empty parapet leaves room for the dialogue bar.
- **The Vigil Before the Veil** (Gaming · Rare · Soulsborne rest point and fog-gate ritual)
  - **Choices and outcomes:** Kneel in the light → heal 12% max HP. Carry a coal from the vigil lamp → temporary next-fight Guard boost. Leave → nothing.
  - **Character needed:** None.
  - **Splash art:** A white vigil lamp on a low altar at a veil of luminous cloud. Two worn kneeling marks in the stone and a bronze angel relief carry the scene.
- **The Last Unmarked Door** (Gaming · Legendary · hidden optional final rooms in Zelda and Soulslikes)
  - **Choices and outcomes:** Ask Istra to break the winged seal → take a Death curse and choose one event-only holy relic. Sign the seal shut → full heal. Walk away → nothing.
  - **Character needed:** Istra Vale; she offers Wraith a way past Heaven’s rules without naming Azrael. This is optional and does not change the finale.
  - **Splash art:** A plain service door cut into the base of Heaven’s Gate. White-gold light escapes around a winged seal. Istra waits beside the latch, clear of the dialogue bar.
