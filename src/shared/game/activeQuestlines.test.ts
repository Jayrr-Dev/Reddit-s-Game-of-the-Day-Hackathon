import { test } from 'node:test';
import assert from 'node:assert/strict';
import { metatronActiveQuestlines } from './activeQuestlines.ts';
import { SHOP_APPLE, REALM_APPLE } from './items.ts';

void test('only offered stages appear in the quest log, with no hidden reward details', () => {
  for (const stage of [undefined, 'first-completed', 'completed'] as const) {
    assert.deepEqual(metatronActiveQuestlines(stage), []);
  }
  assert.deepEqual(metatronActiveQuestlines('offered'), [{
    id: 'metatron-apples', giver: 'metatron', title: 'Apples for Metatron', objective: 'Bring Metatron 33 Apples.', itemId: SHOP_APPLE, target: 33,
  }]);
  assert.deepEqual(metatronActiveQuestlines('realm'), [{
    id: 'metatron-realm-apples', giver: 'metatron', title: 'Realm Apples for Metatron', objective: 'Bring Metatron 16 Realm Apples.', itemId: REALM_APPLE, target: 16,
  }]);
});
