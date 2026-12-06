# Close-range siege moves

**Repel** is a dedicated defensive move: Knockback 2, no damage. A siege engine with this option shows Repel in its intent when a player is at Frontline on the marked attack's turn. It is one enemy action, replacing the attack. It never fires as an interrupt or at Midline or Backline. Normal targeting, immobilization, and battlefield limits still apply.

- **Dwarf Cannon:** Repel can replace Grapeshot. Its regular Cannon Fire still deals damage and Knockback 2; reload turns remain.
- **Ballista:** No Repel. Siege Bolt already has Knockback 2, Heavy Bolt keeps Knockback 1, and Fire Bolt only burns.
- Applies in Story v98 and later and in Illusion Training. Older Story versions retain their original moves.

All seven proposed siege engines below should gain Repel once integrated. This change does not create the units or add them to encounters.

| Future engine | Repel replaces this attack at Frontline |
| --- | --- |
| Frost Trebuchet | Glacier Stone |
| Thornpod Bombard | Thornpod Volley |
| Hymn Engine | Hymn Blast |
| Starfall Lens | Starbeam |
| Sun Mirror | Solar Lance |
| Dragonfire Siphon | Dragonbreath |
| Judgment Engine | Spear of Heaven |

Set `closeRangeShove: true` on one chosen attack per engine, not on a reload, focus or support move. Out of close range, the authored attack and effects continue normally.
