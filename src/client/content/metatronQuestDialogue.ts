import { APPLE_QUEST_COUNT, REALM_APPLE_QUEST_COUNT } from '../../shared/game/ringShop';

export const QUEST_CALLOUT = 'Wait... Demon before you go';
export const QUEST_DIALOGUE = {
  offered: ['Thou hast lightened my shelves. A favor, then.',
    'Bring me ' + APPLE_QUEST_COUNT + ' apples, with the earth still on them.'],
  realm: ['The first harvest was sweet. What I miss is bitter.',
    'Bring me ' + REALM_APPLE_QUEST_COUNT + ' Realm Apples, if Hell has left any on the branch.'],
} as const;
export const REALM_QUEST_COMPLETE = 'Ash on the tongue. Just as I remember. Take this. Heaven never could keep its hands off a golden thing.';
export const APPLE_QUEST_COMPLETE = 'One for every year I went without a taste. And not one bruised. Here. The tree never grew another like it.';
