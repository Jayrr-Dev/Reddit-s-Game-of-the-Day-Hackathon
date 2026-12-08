# Unit height and pose scale

Use the standing Lowlands Squire as the **visual 6-foot ruler**. This is a calibration reference, not a story height for the Squire. Compare units on the same lane with normal camera framing: row perspective still applies across different lanes. Larger battle footprints and boss staging are not height measurements.

## Register a known height

1. Get the explicitly specified height in feet and inches. Do not infer a canonical height from a tier, pose, or example. Put it in `UNIT_HEIGHTS` in `src/client/content/unitHeight.ts`.
2. Measure the approved neutral standing pose at native source size. Record the canvas height, canvas width (unless square), common point under the planted soles (`soleY`), and top of the anatomical head (`crownY`). Ignore a weapon, hat/helmet crest, literal crown, halo, horns, wings, flying cloth, hair ornaments, cast shadows, and VFX. For a grounded quadruped use paws to head crown in its neutral stance, not wing span. Use the same measurement in every move.
3. Lock the animation canvas size, camera angle, visual body scale, body pivot, and ground line. Place every grounded pose on the same sole baseline; an airborne pose lifts away from that ground without moving the reference. A crouch may naturally sit lower. Do not independently scale poses to fill their opaque bounds.
4. At runtime, use the common same-lane box and apply the calibration exactly once around the ground anchor. `unitHeightScaleOf` adjusts the common lane box for the supplied inches and the authored body fraction. `artSoleOffsetShare` compensates transparent padding under the feet; it does not stretch the art.
5. Check idle, anticipation, release, landing, and recovery side by side at game scale, on mobile and desktop. Check that the anchored feet do not jump when swapping frames and that large props can remain visible without enlarging the body.

Example: a **specified** 6-foot unit with a 768 px square pose canvas, crown at y76 and soles at y726 has `height: { feet: 6, inches: 0 }, art: { canvasHeight: 768, crownY: 76, soleY: 726 }`. Its rendered body matches the Squire ruler in the same lane even if its canvas has different padding.

An unmeasured unit keeps its existing art and sizing. A visual-only multiplier, such as Tyrell’s existing 1.25, is not a lore height. Registration changes the drawing only; it does not change occupied cells, hitboxes, targeting, movement, or lane physics. See [Pose to WebP](ANIMATION_WORKFLOW.md) for export and frame checks.