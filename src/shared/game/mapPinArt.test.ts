import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curioDesignsWithExtras, curioDesigns } from './curioDesign.ts';
import { showsStopLandmark, type PinScene } from './mapPinArt.ts';

const SCENES: readonly PinScene[] = ['atlas', 'city', 'village'];

void test('every Curio pin draws a landmark sprite in every scene', () => {
  for (const scene of SCENES) for (const hasCurioDesign of [true, false]) for (const usesServiceArt of [true, false])
    assert.ok(showsStopLandmark({ nodeKind: 'curio', scene, hasCurioDesign, usesServiceArt }), scene + ' curio');
});

void test('main-path cache and secret doors get Curio art without reshuffling the others', () => {
  const ids = ['curio-a', 'curio-b', 'curio-c'];
  const designs = curioDesignsWithExtras('river', ids, ['vault-cache', 'secret-door'], 'city');
  for (const id of [...ids, 'vault-cache', 'secret-door']) assert.ok(designs.get(id), id);
  const plain = curioDesigns('river', ids, 'city');
  for (const id of ids) assert.equal(designs.get(id), plain.get(id));
});
