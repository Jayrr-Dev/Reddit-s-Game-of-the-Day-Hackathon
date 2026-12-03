# Villain Run event UI: locked reference

**Apply to Story and Dev regional events.** Benny in the Well is the reference for the screen composition: full-screen art; a centered rarity, title, and permanent framed dialogue bar; then the choice stack. Frostbound Benny's “Take Benny” and “Leave” reference defines the approved **inside of choice buttons**: icon on the left, text left-aligned. Do not copy centered icons or labels from a preview variation.

## Layout, top to bottom

1. **Artwork:** full-bleed behind the whole encounter. Use only enough darkening to keep text readable. Don't make extra panels behind the title or the whole screen. Choose framing that leaves faces and important props visible.
2. **Rarity and title:** existing small, uppercase rarity above the large serif title. Use the existing title/color/contrast treatment for the encounter; Benny uses warm cream over dark art. Don't add an explanation or subtitle below the title.
3. **Permanent dialogue bar:** always render one framed bar directly below the title for a centered scene, aligned to the choice width. It has a deep plum interior, thin muted-gold frame, restrained corner detail and a small tail only for actual dialogue. Use readable cream text. A character speaks in their own voice with the shared typed fade-in; object or area events use in-world narration in the same bar, without a character tail. When a wide character layout already has an approved clear position near the portrait, preserve it; when space is tight, keep the bar in flow above choices. Don't cover faces, cards or buttons.
4. **Choice stack:** center equal-width, equal-height rows as a group. Use the existing shared `EncounterChoice`: dark plum-brown fill, subtle rounded rectangle, thin muted-gold edge, consistent vertical gap. The reference is approximately 384 px wide, 58 px high per row and 8–9 px gap; use responsive sizing where smaller. Each row has a fixed left icon column; the icon has no background or frame. Its text column is left-aligned: bold gold serif action title above a smaller cream line. Preserve the shared shape, padding, hover and disabled styles. Never center the row's internal icon and label when asked to center the group.
5. **Rewards and exits:** real reward cards, seals and other objects may appear as visuals after a choice. Keep a single centered Continue or Leave when only that action remains; same shared button look and door icon for exiting.

The no-subtext rule is for standalone screen copy only. It does not apply to the one approved second line inside an event button.

## After a choice

- Keep the **same dialogue bar** on screen. Replace its contents with the action response, NPC line, or outcome flavor. Do not append another paragraph, result banner, separate speech box, or duplicated copy underneath.
- Put Gold or healing feedback in that bar as part of the scene. “The warmth reaches your bones” is flavor, not a tutorial. If the text states a number, use the actual resolved change, not a guess or preview; show Gold as the coin icon followed by its amount. Do not repeat it in a second standalone +Gold/Heal readout. Keep the original rewards, decisions, and functions unchanged.
- Inspect every event button, including Continue and Leave, for a missing second line. Give narrative actions one short, scene-specific line; an existing price or immediate instruction occupies that slot. No generic filler, spoilers, new titles, or extra copy blocks.

## Review gate

- Check Story and its matching Dev preview, before and after at least one choice.
- On wide and narrow screens (including a Reddit-height embed), check that the same bar is visible, updates replace in place, artwork stays clear behind UI, and button internals match the approved left-column reference.
- Layout requests change position only unless the user explicitly asks for a redesign. Do not hot-reload the player's current playtest while applying staged work.
