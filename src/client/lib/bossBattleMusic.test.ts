import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import process from 'node:process';
import { HEROES, getCatalogHero, type HeroId } from '../../shared/game/heroes.ts';
import { BOSS_BATTLE_MUSIC, bossBattleMusicOf, bossMusicLeadOf } from './bossBattleMusic.ts';

void test('every boss has a distinct catalog entry except Mikhael, who keeps the original', () => {
  const bossIds = (Object.keys(HEROES) as HeroId[]).filter(id => getCatalogHero(id).tier === 'boss');
  assert.ok(bossIds.includes('archangelMikhael'));
  assert.equal(bossBattleMusicOf('archangelMikhael'), undefined);
  assert.ok(existsSync(new URL('../assets/audio/boss-army-of-minotaur.ogg', import.meta.url)));
  const stems = new Set<string>();
  for (const id of bossIds.filter(id => id !== 'archangelMikhael')) {
    const cue = BOSS_BATTLE_MUSIC[id];
    assert.ok(cue, id + ' needs a battle theme');
    assert.equal(stems.has(cue.stem), false, id + ' must not reuse another boss track');
    stems.add(cue.stem);
  }
  assert.equal(stems.size, Object.keys(BOSS_BATTLE_MUSIC).length);
});

const assetPath = (stem: string) => new URL('../assets/audio/boss/' + stem + '.ogg', import.meta.url);
const cues = Object.values(BOSS_BATTLE_MUSIC);
const provisioned = cues.some(cue => cue && existsSync(assetPath(cue.stem)));
void test('licensed release assets are present, compressed, and different for every boss', {
  skip: !provisioned && process.env.REQUIRE_BOSS_AUDIO !== '1' ? 'Licensed soundtrack files are provisioned separately for release builds' : false,
}, () => {
  const hashes = new Set<string>();
  for (const cue of cues) {
    assert.ok(cue);
    const id = cue.stem;
    const audio = readFileSync(assetPath(cue.stem));
    assert.equal(audio.subarray(0, 4).toString(), 'OggS', id);
    assert.ok(audio.length > 50_000 && audio.length < 1_250_000, id + ' should use a compressed game loop');
    const hash = createHash('sha256').update(audio).digest('hex');
    assert.equal(hashes.has(hash), false, id + ' must not reuse another boss track');
    hashes.add(hash);
  }
  assert.equal(hashes.size, Object.keys(BOSS_BATTLE_MUSIC).length);
});

void test('boss identity follows the actual lineup, including escort cleanup and alternate city placements', () => {
  const escort = { heroId: 'paladin', hp: 27 } as const;
  const mori = { heroId: 'lightLordMori', hp: 90 } as const;
  assert.equal(bossMusicLeadOf([escort], []), undefined);
  assert.equal(bossMusicLeadOf([escort, mori], []), mori.heroId);
  assert.equal(bossMusicLeadOf([escort], [mori]), mori.heroId);
  assert.equal(bossMusicLeadOf([], [mori]), undefined);
  assert.equal(bossBattleMusicOf('grandangelCerviel'), bossBattleMusicOf('cervielSword'));
  assert.equal(bossBattleMusicOf('cervielBow'), bossBattleMusicOf('cervielSword'));
  const mikhael = { heroId: 'archangelMikhael', hp: 50 } as const;
  assert.equal(bossMusicLeadOf([escort, mikhael], []), mikhael.heroId);
  assert.equal(bossMusicLeadOf([escort], [mikhael]), mikhael.heroId);
});
