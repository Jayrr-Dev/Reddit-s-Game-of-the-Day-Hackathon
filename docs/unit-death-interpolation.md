# Unit death motion interpolation

The frames in `src/client/assets/heroes/reactions/<unitId>/death-NN.webp` are the authored animation cels. Keep those original files. After adding or updating authored poses, run this from the repo root:

```powershell
uv run --python 3.12 scripts/interpolate_unit_deaths.py --unit <unitId> --force
```

Omit `--unit` for all units that have at least two death cels. For an isolated visual check, pass `--preview dist/death-motion-preview`; it writes no assets into the game.

The exporter tracks the collapse between the source outlines and uses forward/backward dense optical flow to warp the detailed silhouettes. It interpolates on the premultiplied alpha matte, not a flat background. Per pair it generates five WebPs, with `death-inbetween-NN-01.webp` through `death-inbetween-NN-05.webp` indicating the five frames after the source `death-NN.webp`. It never writes a new original or changes authored timing, and intentionally ignores hit-only units and bespoke clips outside the new reaction folders.

Previewed Halberdier (weapon drop), King Artus (armored collapse), and Grandangel Geonosis (airborne wings folding). For difficult poses, review every generated cel on the combat background, looking for clipped silhouettes, stray pixels, sudden size changes and visible ghosting.
