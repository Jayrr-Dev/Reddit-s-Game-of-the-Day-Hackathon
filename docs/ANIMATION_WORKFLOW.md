# Pose to WebP

**Show it:** Image 1 → GIF → Image 2 → WebP.

**Make it:** lock both still poses first, draw the motion between them, review the GIF, then export WebP from the same source frames.

1. **Image 1 / start.** Use the approved original as your reference. Preserve its silhouette, proportions, colors, grip, camera angle, scale, and ground line. Keep the original untouched. Use one transparent canvas with room for weapons, wings, tails, and the full motion.
2. **Image 2 / finish.** Draw the exact pose the character should end in before making the in-betweens. For a one-shot, also specify how it hands back to idle; for a loop, match the start and end so there's no visible jump.
3. **GIF / review.** Draw distinct full-body poses for anticipation, impact or release, and recovery. Start on a 24 fps timeline; holding each new drawing for three frames is a good default, not a requirement. Keep the important poses crisp. Add directional smears only during fast transit, not over the entire character. Preview at the real game size and speed. Fix warping, doubled limbs, clipping, sliding feet, or muddy contact by cleaning the drawings, not by adding more blur.
4. **WebP / ship.** Export from the approved transparent master frames rather than reconverting the GIF. GIF has limited colors and binary transparency; WebP can preserve soft alpha and full color. Use an animated WebP for a self-contained clip, or a transparent WebP atlas when the game needs to select exact frames. Keep one-shots distinct from looping idles. Verify timing, transparency, dimensions, and decoded frames in the target player. Preserve the start/end PNGs and source frames.

Use a live rig only when explicitly requested or when extending an approved rig. Don't slide, scale, or rotate the idle sprite as a substitute for drawing new attack poses.

## Deliverables

Name files by character and action: `start.png`, `review.gif`, `end.png`, and `game.webp` (or `atlas.webp` plus frame timings). Keep the source frames separately. A blog preview can composite the same animation on a background, but don't bake that background into the game asset.
