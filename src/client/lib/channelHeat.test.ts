import assert from 'node:assert/strict';
import { test } from 'node:test';
import { channelPercentForTurns, SPIRIT_BOMB_CHANNEL_TURNS } from '../../shared/game/rules.ts';
import { channelHeatOf, spiritBombChargeOf } from './channelHeat.ts';

void test('Spirit Bomb grows for each earned turn and only shows its final phase at ten', () => {
  let previous = 0;
  for (let turn = 0; turn <= SPIRIT_BOMB_CHANNEL_TURNS; turn++) {
    const visuals = spiritBombChargeOf(channelHeatOf(channelPercentForTurns(turn)));
    assert.ok(visuals.scale > previous);
    assert.equal(visuals.ready, turn === SPIRIT_BOMB_CHANNEL_TURNS);
    if (!visuals.ready) assert.ok(visuals.heat < 3);
    previous = visuals.scale;
  }
});
