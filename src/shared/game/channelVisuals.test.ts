import assert from 'node:assert/strict';
import { test } from 'node:test';
import { channelPercentForTurns, channelTurnsForPercent, SPIRIT_BOMB_CHANNEL_TURNS } from './rules.ts';
import { spiritBombChargeOf } from './channelVisuals.ts';

void test('Spirit Bomb grows for each earned turn and only shows its final phase at ten', () => {
  let previous = 0;
  let previousDiameter = 0;
  for (let turn = 0; turn <= SPIRIT_BOMB_CHANNEL_TURNS; turn++) {
    const visuals = spiritBombChargeOf(channelTurnsForPercent(channelPercentForTurns(turn)));
    assert.ok(visuals.scale > previous);
    assert.ok(visuals.orbDiameter > previousDiameter);
    assert.equal(visuals.ready, turn === SPIRIT_BOMB_CHANNEL_TURNS);
    assert.equal(visuals.whiteoutMs, turn === SPIRIT_BOMB_CHANNEL_TURNS ? 1000 : 0);
    assert.equal(visuals.gridShakePx, turn < 6 ? 0 : 4 + (turn - 6) * 3);
    if (!visuals.ready) assert.ok(visuals.heat < 3);
    previous = visuals.scale;
    previousDiameter = visuals.orbDiameter;
  }
});
