import { APPLE_QUEST_COUNT, REALM_APPLE_QUEST_COUNT } from '../../shared/game/ringShop';

// ===================================================================
// METATRON QUEST DIALOGUE
// Each offer is spoken in beats: greeting, introduction, the ask, then
// the reason (and what he gives back). The shop's Continue button steps
// through them; the last beat asks the player to Confirm.
// ===================================================================
export const QUEST_CALLOUT = 'Wait... Demon, before you go.';

/** The ask on its own, so it can linger in the bubble after the offer is accepted. */
export const QUEST_ASK = {
  offered: 'Bring me ' + APPLE_QUEST_COUNT + ' Apples, with the earth still on them.',
  realm: 'Bring me ' + REALM_APPLE_QUEST_COUNT + ' Realm Apples, if Hell has left any on the branch.',
} as const;

export const QUEST_DIALOGUE = {
  offered: [QUEST_CALLOUT,
    'Thou knowest my shelves, but not my name. Metatron, once the Voice of Heaven.',
    QUEST_ASK.offered,
    'Heaven has no orchards. I have not tasted fruit in an age. Do this, and I will share what the tree left me.'],
  realm: [QUEST_CALLOUT,
    'Metatron, again. Thy apples filled my reliquary with the smell of an orchard.',
    QUEST_ASK.realm,
    'The first harvest was sweet. What I miss is bitter, the ash of home. Bring it, and I will give thee something golden.'],
} as const;
export const REALM_QUEST_COMPLETE = 'Ash on the tongue. Just as I remember. Take this. Heaven never could keep its hands off a golden thing.';
export const APPLE_QUEST_COMPLETE = 'One for every year I went without a taste. And not one bruised. Here. The tree never grew another like it.';
