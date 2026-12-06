# Story Curio chain rollout: implementation notes

The engine is present but the production manifest is intentionally empty. A normal eligible Story Curio can begin a chain at v52 or higher. After a successful choice the chain stores one specific follow-up and its earliest stop. Follow-ups can require a region and named sites/maps and optionally close when the run leaves the originating region. Browsing the scene does not advance its stage or consume the rarity draw; choosing an unavailable price or replaying a committed choice does not progress or grant it again. Leave closes an offered stage without a reward; Continue dismisses an already committed result. The existing stage scene and centered responsive choice layout are reused.

| Approved candidate | Compatible chain edges | Still required before registration |
| --- | --- | --- |
| The Seventh Breath | World Summit outdoor Curio → skywalk Curio | Nonstacking 50% lethal-hit revive and Conquest Curse; atomic selection and destruction of two eligible Epic+ non-quest cards; exact next-fight +75% Magic damage. |
| A Nest for the Dark Sun | Eclipse Dominion roost → sheltered/exposed hatch, region-locked; optional paid edge | Exact eclipse condition, Lantern Whelp summon, Eclipse Shell ring with first-hit Graze/healing penalty, and Death-curse payment/reward checks. |
| The Second Basin | Dawnfire Curio → filled/partial cistern as separate stage IDs, region-locked; stage-specific 15% or 10% heal | Exact Tome of Regret World Item grant and handling for unavailable inventory capacity. |
| The Fallen Meridian | Astral Highlands → next eligible Curio, region-locked | Run-long +25% Magic damage and exact Hex Box World Item grant. |
| The Little Match Girl | Existing live bespoke chain | Leave its lifecycle, visits, and rewards untouched. |

Do not register a chain with placeholder rewards, missing condition checks or partial choice support. Validate both paths, region exit, stop gap, unavailable reward gates and action-log replay when playtesting is authorized.
