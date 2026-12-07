# Villain Run Design Bible

Slay the Spire is the benchmark for how Villain Run should feel and read. Hearthstone is the benchmark for playing cards quickly; FTL is the reference for branching routes, not for pacing. Replayability and a high skill ceiling are expected of the genre. They are outcomes, not design pillars.

## Controls respond as fast as the player

Make it possible to play five or more cards in quick succession without stutter, swallowed input, or the wrong target. Confirm input immediately. Keep animations and effects readable, but don't make the player wait through them to play the next legal card. Test the sequence in the narrow Reddit view as well as full screen.

## Fast hits keep their sounds

Play one impact cue per landed hit in volleys, meteor showers, and multi-hit attacks. Let those cues overlap and lower their combined level as the mix gets busier. Keep enough reserved capacity that Fire, other combat effects, and UI cues do not cut each other off. Group repeated menu and hover sounds instead of stacking them.

## Color shows what matters

Keep the board, frames, and decoration muted. Save strong color and motion for playable cards, valid targets, and threats. Use a clean, curved targeting arrow with an obvious endpoint. Enemy intent must be easy to see against any arena. Color reinforces meaning; icons and labels still carry it on their own.

## Boss passives are separate, inspectable buffs

Show each innate boss passive in the existing enemy buff row beside HP. Give it a distinct gold glyph that reflects its unit or power. Use gold for the passive name and rule text in the existing status popover (and for its tile count, if any). Shared traits can keep their established glyphs. Never repeat an innate passive inside an attack intent or attack tooltip; move-specific effects and riders stay with that move.

Players must be able to click or tap the buff or activate it from keyboard focus. Keep the full description open until dismissed by a second activation, pressing Escape, or pressing outside. Inspecting the buff must never target a unit, play a card, or alter combat. Reuse the existing buff row, popup, and frame rather than adding a new panel.

## Currency display

Display every Gold balance, price, cost, and gain as the shared coin icon followed by the formatted amount. Do not append visible Gold text next to the amount. Keep Gold in accessible labels so the icon is not the only currency cue. Reuse GoldAmount when adding or updating these displays.

## Event UI

Use the [locked event UI spec](EVENT_UI_SPEC.md) for the exact reference layout, button anatomy, dialogue updates, and the Story/Dev review gate.

Do not add unsolicited headings, subtitles, or explanatory panels. Inspect every plum narrative choice in Story and Dev, including Continue and Leave on resolved screens. If a plum choice has no second line, add one short flavor line written for that scene and action. Wood-grain and gold menu buttons always have one label and never any subtext; use the locked event UI spec to distinguish the two families. An existing cost or immediate-action explanation can fill that slot; do not add a second extra line or generic filler. Do not apply this default to shop controls, navigation, or other non-event buttons. Never spoil a hidden reward, outcome, requirement, or reveal. Name choices for the action the player takes in the scene, not for the loot they might receive. Keep character dialogue in dialogue bubbles. Every quest needs its own in-world flavor line, separate from the objective, without revealing a hidden reward. Use the same quest copy in Story and Dev. Leave and Exit use the shared door icon, including when finishing an action also exits the encounter.

Use a typed, fading dialogue bubble when a character speaks. Give each character their own voice. Center the whole interaction for events without a character. Keep environmental events free of dialogue bubbles. Use the same option stack across comparable screens: equal widths and heights, a fixed icon column, aligned labels, and a consistent place for its second line. A missing second line must never shrink a row. Use the same layout in Story and Dev previews. Event icons are standalone art: no frame, border, or background behind them. Bold gameplay keywords in event choices, costs, and results, even when written in lowercase (for example, event and ambush). Use the existing mechanic colors for important terms such as Heal and HP.

For new event gains, reuse the battle-style overlay: a brief magic circle and the actual amount gained above the scene. Use green for healing and warm red-orange for damage increases; label the number (+HP or +% Damage) so color is not the only cue. Trigger only after the effect resolves, never as a spoiler. Leave controls usable, respect reduced motion, and skip the effect if nothing was gained.

### Locked narrative event button style

The Frostbound Benny “Take Benny” / “Leave” choices are the visual reference. Reuse the shared `EncounterChoice` instead of restyling its internals.

- Center the **stack as one block**, not its content. Use equal-width, equal-height rows with a small even gap (the reference is about 384 px wide, 58 px per row, and 8–9 px between rows). On narrow screens, fit the stack to the available width.
- Use a dark plum-brown panel, subtly rounded rectangular corners, and a thin muted-gold frame. Keep the existing shared finish, padding, hover, focus, and disabled states; do not turn rows into pills or full-screen bars.
- Place a small borderless, background-free icon in the same fixed left column on every row. Leave/Exit uses the door icon. Center the icon vertically within its row, not horizontally inside the button.
- Use one left-aligned text column beside the icon. The action is a bold gold serif title; the second line is smaller cream text for brief scene-specific flavor or an immediate cost. Keep both lines on the same left edge. Don't move the icon inline, center the labels, or put flavor across the whole width.
- Placement-only requests may move or center the group or a lone button underneath a reward. They must not change the button's component, internal alignment, typography, fill, border, or icon treatment. Check Story and Dev on wide and narrow screens against this reference.

## Text is short enough to scan

A card usually does one thing, sometimes two. Use consistent keywords and put exceptions or definitions in tooltips. In an event, players should be able to make the choice from color-coded options of roughly five to eight words. Put the cost and reward in or beside the option; reading the flavor text should be optional.

## Higher difficulty does not bloat the starter deck

Do not add filler cards to make an Ascension harder. Increase pressure through encounters, tighter resources, or tougher tradeoffs instead. Keep draw and deck refinement available so difficulty comes from decisions, not a hand full of dead cards.

## The map makes routes easy to compare

Use visible, branching, intertwining paths. Show reachable destinations, node types, and where paths meet before the player commits. Don't hide basic routing behind fog of war or a limited scouting budget. Secrets can reward exploration without making ordinary routes a guessing game.

## Shared mechanics support several builds

Give a mechanic useful cards that players would take on their own, then add cards that reward using it. For Destroy, the Villain Run counterpart to the Exhaust example, start with attacks, Guard, or draw that also Destroy a card. Add payoffs that trigger on Destroy. Offer enough enablers and payoffs across costs and rarities to support different decks from early to late game. Avoid bundles where every card only works with one specific partner.

## Progression adds power and complexity through combinations

Each card, Artifact, or power should be simple alone. Put useful effects into runs early so players can build around something: one effect turns X into Y, another turns Y into Z. As the run goes on, the interactions can become intricate without making each piece harder to read. Fewer useful rewards beat a larger pool of rewards that rarely matter.

## Card upgrades use Imbue

**Planned:** Players upgrade existing cards by applying Imbue cards. A dedicated Imbue shop and select events will offer Imbue cards. Legendary Imbues pair two effects that work together.

## Utility cards are acquired outside normal decks

**Planned:** Utility cards are special cards that add gameplay options outside standard deckbuilding. Buy them in shops or earn them through events.

## Trap charges count entries, not turns

Set traps on open Frontline or Midline tiles. They sit flat on the ground and never block enemy movement or intercept attacks. Trap N fires once each time a grounded enemy enters, then spends one charge. Standing on the same tile does not fire it again. Pull and Knockback can set off a trap if the enemy enters its tile. A targeted Push or Knockback can also slide a trap under an enemy to trigger it. An armed Frontline trap blocks the player's Charge; inspect it to disarm it without setting it off. A trap stays armed between turns and disappears after its last charge.

## Deckset power has deliberate outliers

Aim for most cards near 150% of the base cost curve. A set can keep one or two weaker cards around 60%, and one or two signature standouts such as Doom. Give select standouts a meaningful cost (HP, temporary max HP, a missed turn, long Wait, or Remove) without flattening their payoff. Check rank-16 scaling for runaway combos separately. A Legendary must change how the player builds or plays: give players a reason to build around it, or rescue them from a tough situation ordinary cards cannot solve. Bigger numbers alone are not a Legendary identity. Epics can run slightly above curve if they fill a key job in the deck, such as its main area attack, a strong single-target finisher, or a lifesaving defensive tool.

## Keep the run moving from one meaningful choice to the next

Aim for a meaningful decision roughly every 30 to 90 seconds, not a timer or a quota. Early decisions mostly shape the run between fights: pick one of three, rest or upgrade, go left or right. Later the build should create consequential choices within turns too. Show enough information to understand the immediate tradeoff. Let the player discover the long-term consequences through play, not through hidden rules. Cut chores and downtime when the obvious best move is to wait or repeat a routine.

## Keep enemies simple

Balance a unit by editing its own base stats or moves. Ordinary Story enemies keep those stats across regions, routes, and waves rather than being scaled by encounter or player level. Named boss finales keep their bespoke tuning. Combat buffs and debuffs still apply normally.

Give each enemy a clear role and readable intent. Start by making simple enemies interesting in combination or through their formation. Bosses can introduce exceptions, but telegraph them so the player knows what changed and can respond.

## Review questions

- Can I play five legal cards quickly and trust the game to register every input?
- Can I read enemy intent, compare routes, and choose an event option at a glance?
- Does the run offer useful pieces early and build complexity through their interactions?
- Is the harder version asking me to make better decisions, or just making me wait, read, or draw more filler?

## Event Screen Layout

Every event screen uses a full-bleed scene image across the game viewport. Place titles, narrative, choices, rewards, and navigation over the art, never in a separate panel that shrinks the image. Use a soft, localized dark gradient for readability. Keep the artwork behind the UI when the controls scroll. Chained events swap the scene image per stage without changing the layout. Event Library thumbnails are not event screens. Use in-world flavor for the scene copy instead of instructions or advance reward reveals; keep costs and confirmations clear in the controls.
