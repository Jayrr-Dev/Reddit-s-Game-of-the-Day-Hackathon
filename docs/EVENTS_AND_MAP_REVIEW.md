# Event design and preview

## Event classifications

Every event has an **event type**, a **rarity**, and optionally an assigned character. An assigned character can be a host, merchant, antagonist, or another figure who belongs in the scene.

| Type | Where or when it can happen |
| --- | --- |
| Area | At a particular map or location, such as the River Shrine on a bridge. |
| Region | Anywhere within the designated region, subject to the event's rules. |
| Global | Not bound to a particular area or region. |
| Triggered | Only once its stated condition is met. Future quest-line steps use this type with a quest identifier and a stage. |

Use Common, Uncommon, Rare, Epic, or Legendary. Review tiers in the Dev catalog do not change the live appearance rate. The trigger and any future quest stage are data, not text shown to players in the scene.

## Player-facing scene

- Use a full-bleed illustration specific to the place or character. Reused art is acceptable for early review, not the target for bespoke scenes.
- Put rarity above the title. Keep the scene description short and readable over a subdued background; keep the art recognizable.
- A decision scene normally offers two or three named choices. Put the cost and benefit directly on the relevant option. One-action reveals, story transitions, and shop inventories may use their existing formats.
- Dev → Events shows illustrated cards grouped by type, with search and rarity filters. Each card opens a full-viewport preview. Choice buttons there only simulate the visible outcome.

## What carries over from Gilded Lowlands

- Give each location a recognizable landmark or environment without obscuring route pins with decoration.
- Draw the route through its actual encounter and Curio nodes. Ordinary branches rejoin at the next stop, shared cache, or visible exit. Preserve authored city, regional boss, and secret progression.
- Always give the exit a readable marker. Inspection and practice do not advance Story. Route state and the current player position remain distinct from decoration.
- Keep optional visits optional, one-choice outdoor forks one-way on current runs, and shared Vault Key caches reachable on any main route. Older issued runs keep their saved rules.
- Use the same map HUD and popovers. At narrow widths, avoid overlapping labels and keep the route interactive without relying on hover.

## Story visit rules (v13)

- **Boss Fight:** Crown-and-skull crest. Before the named boss wave, players must make one preparation choice. City bosses offer one of three Epic cards; region bosses offer one of three Legendary cards. Boss equipment is separate.
- **Fight:** Skirmish is 1–5 waves, Regimental is 6–10, and Grand Battle is 11+. Regular Story waves reset combat, not run HP, card removals, or attached Imbues.
- **Curio:** Draw unseen eligible Event Library entries before repeats. Respect the area's and region's eligibility. Buildings, fixed caches and triggered encounters keep their own rules.
- **Building:** Fixed place. The Blacksmith sells Imbue cards and an Imbue Box for run gold. The box applies one Imbue to one compatible deck card on the spot, without adding a card that has to be drawn. Sloth usually tends the forge.
- **Rest Site:** Pick one of Rest, Explore, or Manage Stash. Rest recovers 35% of max HP at a campfire or 50% at an inn. Pilgrim Hearth adds 10 percentage points when equipped. Exploration can reveal an event or an ambush. Stash up to five cards without going below 20 active cards; they return at the next rest site.
- Enchantments follow the exact card copy through the current run. Hell Coffin recovery and carry-in preserve the original card, not its applied enchantments. Eligible Imbue cards themselves follow the normal card recovery and carry rules.
- Sin event art uses a clean room and a separate unit layer. Opening artifact previews let the developer switch among the six actual hosts. Scene choices stay clear of the character.
