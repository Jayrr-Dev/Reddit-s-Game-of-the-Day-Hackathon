# Regional painted weapon rigs

Run from the repository root: node tools/regional-rigs/extract.mjs. FFmpeg and FFprobe are required.

| Unit | Painted layers | Wrist pivot | Action |
| --- | --- | --- | --- |
| Frostborn Spearman | Fur/armor body, spear, gloved grip | 15%, 49% | Draw back, lead with the spear point, recover |
| Hedge Wizard | Robes, wooden staff, grip | 14%, 46% | Wind up the staff, turn through the cast, settle |
| Rime Witch | Robes, crystal staff, grip | 21%, 41% | Wind up the staff, turn through the cast, settle |

The approved originals under assets/heroes/regions are untouched and stay the neutral art. The extractor saves transparent WebPs on the exact original canvas. The torso goes behind the staff and the grip goes in front. The in-game move clock drives the action; reduced motion uses the untouched neutral art.

The Glacier March roster also has synced body motion and painted part overlays driven by the common attack clock (see `glacierAction.ts` and `GlacierActionArt.tsx`). Snow Ranger, Glacier Warden, Frost Trapper, Harpoon Whaler, Hearth Priest and Mammoth Rider use small registered masks over their original sprites. Frostborn Spearman and Rime Witch reuse the weapon layers above. Mammoth Rider has a separate charge, planted recovery and rider mace motion. No data in the attack definitions is modified by the animation.
