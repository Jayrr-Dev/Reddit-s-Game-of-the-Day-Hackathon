import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeKnockbackRule } from './describe.ts';

void test('Knockback tooltips print the card distance and only the two core rules', () => {
  assert.equal(describeKnockbackRule('Knockback 2')?.description,
    'Knocks the target **2 lines** back\nAdds **25% of the damage dealt** for each line moved');
  assert.equal(describeKnockbackRule('Knockback 1')?.description,
    'Knocks the target **1 line** back\nAdds **25% of the damage dealt** for each line moved');
  assert.equal(describeKnockbackRule('Damage 12'), undefined);
});
