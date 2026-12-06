# Close-range siege attacks

A marked siege attack adds **Knockback 1** when it hits from Frontline (the engine is in the player's melee line). The intent shows this before the turn resolves. It adds no separate action, damage, or movement for the engine. Ordinary misses, Invincible, interception, and blocked movement retain their usual rules. Midline and Horizon use the normal attack. The marked attack is at most one slot in the rotation; reloads and support turns stay intact.

Current roster: Ballista (**Fire Bolt**) and Dwarf Cannon (**Grapeshot**). Existing knockback on their other attacks is unchanged. This is enabled in new Story runs and in Illusion Training; previously issued Story runs retain their combat rules.

When the other siege units are implemented, use these future opt-ins; this does not add the units to the game:

| Engine | Attack | Close-range behavior |
| --- | --- | --- |
| Frost Trebuchet | Glacier Stone | Already proposed to push one line on impact. Retain authored knockback, do not stack another one. |
| Thornpod Bombard | Thornpod Volley | Add one shove total if any hit lands, never one per hit. |
| Starfall Lens | Starbeam | Add one shove on the attack; leave Focus unchanged. |
| Sun Mirror | Solar Lance | Add one shove on the attack; leave Gather Light unchanged. |
| Dragonfire Siphon | Dragonbreath | Add one shove if any hit lands; leave Stoke the Bellows unchanged. |
| Hymn Engine | None | A ward/support specialist; retain Hymn Blast and Chorus Ward. |
| Judgment Engine | None | Retain the long-range homing attack and separate Halo Charge. |

Set `closeRangeKnockback: true` on the one chosen attack, not on buffs or an attack with an authored shove.
