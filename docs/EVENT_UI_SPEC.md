# Villain Run event UI: locked reference

**Apply to Story events and their Dev previews.** Reuse the same scene component when both modes represent the same event; Dev may supply sample data, not a separate layout. Benny in the Well is the reference for the screen composition: full-screen art; a centered rarity, title, and permanent framed dialogue bar; then the choice stack. Frostbound Benny's “Take Benny” and “Leave” reference defines the approved **inside of choice buttons**: icon on the left, text left-aligned. Do not copy centered icons or labels from a preview variation.

## Layout placement

- **Center by default.** Treat the rarity, title, persistent dialogue, choices, and any reveal as one centered UI group, not individually positioned pieces.
- Character Curios can provide an authored opening with `speaker: { name, opening }`. Type it in the same permanent dialogue bar; replace it with the outcome after choosing. Without an authored line, keep the approved narration. Never stack a second box.
- Where the artwork calls for it, use the rule of thirds: center that group on the **left third** or **right third** guide, whichever keeps the main face, figure, or prop clear. Middle remains the default. Never change how icons or text are aligned inside the buttons.
- In a Story Curio definition, set `uiPosition` to `'left'`, `'center'`, or `'right'`. Omit it for the current centered layout. Narrow embeds use center automatically; Story and Dev share the same setting. Keep the art crop separate from UI placement.

## Layout, top to bottom

1. **Artwork:** full-bleed behind the whole encounter. Use only enough darkening to keep text readable. Don't make extra panels behind the title or the whole screen. Choose framing that leaves faces, figures, and important props visible at wide and narrow sizes. Fill the available viewport instead of using a fixed-height desktop crop. Keep artwork and its copy in-world: no modern signs, road markings, or lettering unless the setting explicitly calls for it.
2. **Rarity and title:** existing small, uppercase rarity above the large serif title. Use a white serif title with a dark outline or shadow for new standard encounters. Preserve separately approved title treatments, such as Benny's warm cream. Don't add an explanation or subtitle below the title.
3. **Permanent dialogue bar:** always render one framed bar directly below the title for a centered scene, aligned to the choice width. It has a deep plum interior, thin muted-gold frame, restrained corner detail and a small tail only for actual dialogue. Use readable cream text. A character speaks in their own voice with the shared typed fade-in; object or area events use in-world narration in the same bar, without a character tail. When a wide character layout already has an approved clear position near the portrait, preserve it; when space is tight, keep the bar in flow above choices. Don't cover faces, cards or buttons.
4. **Choice stack:** center equal-width, equal-height rows as a group. Use the existing shared `EncounterChoice`: dark plum-brown fill, subtle rounded rectangle, thin muted-gold edge, consistent vertical gap. The reference is approximately 384 px wide, 58 px high per row and 8–9 px gap; use responsive sizing where smaller. Each row has a fixed left icon column; the icon has no background or frame. Its text column is left-aligned: bold gold serif action title above a smaller cream line. Preserve the shared shape, padding, hover and disabled styles. Never center the row's internal icon and label when asked to center the group.
5. **Rewards and exits:** earned cards, seals, and other objects may appear below the dialogue bar after the choice resolves. A curse panel uses the **same responsive outer width and horizontal edges as the dialogue bar and buttons**, even when its text is short. Keep the seal and its text left-aligned inside. Reward cards keep their natural proportions. Keep a single centered Continue or Leave when only that action remains; use the shared button look and a door icon for exits.

## Two different button families

- **Wood-grain and gold menu buttons:** a single action label, with an optional simple icon. Use the existing `Button` variants `menu` and `menuPrimary`: dark wood grain for secondary, flat or softly textured gold for primary, fine gold trim, serif type, and the existing small ornaments. Preserve their one-line alignment. **No subtext, ever**, including flavour, costs, helper text, subtitles, or outcome hints inside the button. Put any needed price in the separately styled offer row or another appropriate place outside the button.
- **Plum event choices:** `EncounterChoice` keeps its one approved second line of brief in-world flavour, an immediate instruction, or a price. No spoilers. Keep standalone screen subtitles out unless requested.

## After a choice

- A timed character speech bubble, such as Gar's forge chatter, is separate from the permanent event narration bar. Let each line finish typing, linger, fade completely away, and leave a brief quiet beat before the next line starts. Do not overlap or loop lines.
- Keep the **same dialogue bar** on screen. Replace its contents with the action response, NPC line, or outcome flavor. Do not append another paragraph, result banner, separate speech box, or duplicated copy underneath.
- Put Gold or healing feedback in that bar as part of the scene. “The warmth reaches your bones” is flavor, not a tutorial. If the text states a number, use the actual resolved change, not a guess or preview; show Gold as the coin icon followed by its amount. Do not repeat it in a second standalone +Gold/Heal readout. Keep the original rewards, decisions, and functions unchanged.
- Play the existing coin sound **once when a positive Gold gain resolves**. No gain cue for paying, rolling nothing, reopening a resolved event, or re-rendering. Use the normal SFX volume setting.
- **Card Cache:** Story and Dev use the same scene. Show only the setup before the choice; don't show the reward card or a separate FOUND banner in advance. Take and Skip each update the same dialogue bar. Reveal the card only after a successful claim.
- Inspect every event button, including Continue and Leave, for a missing second line. Give narrative actions one short, scene-specific line; an existing price or immediate instruction occupies that slot. No generic filler, spoilers, new titles, or extra copy blocks.

## Review gate

- Check Story and its matching Dev preview, before and after a choice. For caches, check both Take and Skip. For Gold, check one gain cue and no gain cue on a toll.
- On wide and narrow screens (including a Reddit-height embed), check that the same bar is visible, updates replace in place, artwork stays clear behind UI, the curse panel shares the same left and right edges as the dialogue and Continue, and button internals match the approved left-column reference.
- Layout requests change position only unless the user explicitly asks for a redesign. Do not hot-reload the player's current playtest while applying staged work.
