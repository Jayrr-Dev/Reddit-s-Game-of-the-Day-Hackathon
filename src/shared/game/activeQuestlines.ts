import { REALM_APPLE, SHOP_APPLE, type ItemId } from './items.ts';
import { APPLE_QUEST_COUNT, REALM_APPLE_QUEST_COUNT, type AppleQuestStatus } from './ringShop.ts';

export type ActiveQuestline = {
  id: string;
  title: string;
  objective: string;
  itemId: ItemId;
  target: number;
  giver: 'metatron';
};

/** Only show a stage Metatron has offered. Future stages and rewards stay hidden. */
export function metatronActiveQuestlines(stage?: AppleQuestStatus): ActiveQuestline[] {
  if (stage === 'offered') return [{
    id: 'metatron-apples', giver: 'metatron', title: 'Apples for Metatron',
    objective: 'Bring Metatron 33 Apples.', itemId: SHOP_APPLE, target: APPLE_QUEST_COUNT,
  }];
  if (stage === 'realm') return [{
    id: 'metatron-realm-apples', giver: 'metatron', title: 'Realm Apples for Metatron',
    objective: 'Bring Metatron 16 Realm Apples.', itemId: REALM_APPLE, target: REALM_APPLE_QUEST_COUNT,
  }];
  return [];
}
