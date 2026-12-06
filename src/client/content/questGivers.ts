// ===================================================================
// QUEST GIVERS (DATA)
// Name and avatar art for whoever handed out each active questline.
// Capacity hosts reuse their quest plates; Sins and Metatron reuse
// their NPC art. The Profile's Active Questlines list reads this.
// ===================================================================

import { CAPACITY_QUEST_HOSTS } from '../../shared/game/capacityQuests';
import { SIN_CURIO_NAMES } from '../../shared/game/sinCurios';
import type { QuestGiverId } from '../../shared/game/activeRunQuestlines';
import { eventIllustration } from '../components/game/menu/eventIllustrations';
import envyArt from '../assets/npcs/sin-curio-envy.webp';
import wrathArt from '../assets/npcs/sin-curio-wrath.webp';
import metatronArt from '../assets/npcs/metatron-the-fallen-angel.webp';

// --- TYPES ---
/** A quest giver's name, avatar art, and where in the art its face sits. */
export type QuestGiverLook = { name: string; art: string | undefined; focus: string; zoom: number };

// --- DATA ---
const hostLook = (id: keyof typeof CAPACITY_QUEST_HOSTS, focus: string): QuestGiverLook => ({
  name: CAPACITY_QUEST_HOSTS[id].name, art: eventIllustration(CAPACITY_QUEST_HOSTS[id].art), focus, zoom: 2.2,
});

export const QUEST_GIVERS: Record<QuestGiverId, QuestGiverLook> = {
  stash: hostLook('stash', '19% 30%'),
  backpack: hostLook('backpack', '28% 30%'),
  carry: hostLook('carry', '24% 28%'),
  envy: { name: SIN_CURIO_NAMES.envy, art: envyArt, focus: '53% 82%', zoom: 2 },
  wrath: { name: 'A Stranger', art: wrathArt, focus: '79% 62%', zoom: 2.4 },
  metatron: { name: 'Metatron', art: metatronArt, focus: '50% 42%', zoom: 1.6 },
};
