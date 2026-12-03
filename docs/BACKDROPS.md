# Replace a Villain Run backdrop

For new artwork use the [canonical prompt and negative prompt](../ART_STYLE.md#default-generation-prompt). For a replacement, use the exact approved source. Keep originals outside the live asset slots; previous versions stay in Git after commit.

| Slot | Screen |
| --- | --- |
| `inn` | Wayside Inn, including village, rest site, and event preview |
| `forge` | Gar Fireforge's still shop painting |

From the repository root:

```sh
npm run backdrop:replace -- inn "path/to/approved-image.png" --dry-run
npm run backdrop:replace -- inn "path/to/approved-image.png"
```

Use `forge` in place of `inn` for Gar. The command makes a static WebP, preserves framing and color, caps dimensions without enlarging, strips metadata, and refreshes only that backdrop's loading placeholder. The stable import stays the same and Vite hashes the updated file for production. No component edits are needed just to swap the art.

Open the local event preview at both a wide viewport and the Reddit inline size (430 x 512 is a useful check). Check that the subject and face stay visible, dialogue doesn't cover the face, and choices remain readable. Keep crop or placement fixes scoped to the scene; do not bake a text overlay or filter into the source. Commit the changed backdrop and the generated placeholder together when publishing a release. Other art still uses the normal `npm run images:placeholders` flow.
