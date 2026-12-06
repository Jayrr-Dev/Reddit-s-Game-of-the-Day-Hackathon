import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { localPreviewStateFile, openLocalPreviewState } from './local-preview-state.ts';

type Snapshot = { profile: { xp: number }; wallet: string[]; paid: string[] };
const isSnapshot = (raw: unknown): Snapshot | undefined => raw && typeof raw === 'object' && 'profile' in raw && 'wallet' in raw && 'paid' in raw
  ? raw as Snapshot : undefined;
const initial: Snapshot = { profile: { xp: 0 }, wallet: [], paid: [] };
const gained: Snapshot = { profile: { xp: 50 }, wallet: ['ring-receipt'], paid: ['daily:run:1'] };

void test('state is opt-in and scoped to exactly one preview port', () => {
  const directory = join(tmpdir(), 'villain-run-tests');
  assert.equal(localPreviewStateFile(5303, {}), undefined);
  assert.equal(localPreviewStateFile(5304, { VILLAIN_RUN_PREVIEW_STATE_DIR: directory, VILLAIN_RUN_PREVIEW_STATE_PORT: '5303' }), undefined);
  assert.equal(localPreviewStateFile(5303, { VILLAIN_RUN_PREVIEW_STATE_DIR: directory, VILLAIN_RUN_PREVIEW_STATE_PORT: '5303' }), join(directory, 'preview-5303.json'));
  assert.throws(() => localPreviewStateFile(5303, { VILLAIN_RUN_PREVIEW_STATE_DIR: 'relative', VILLAIN_RUN_PREVIEW_STATE_PORT: '5303' }), /absolute path/);
});

void test('profile, wallet and dedupe receipts restore together and are never reset by a bad write', t => {
  const dir = mkdtempSync(join(tmpdir(), 'villain-run-profile-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'preview-5303.json');
  const store = openLocalPreviewState(file, 5303, isSnapshot);
  store.save(initial, initial);
  assert.equal(existsSync(file), false, 'reading/unchanged defaults never create a save');
  store.save(gained, initial);
  const reopened = openLocalPreviewState(file, 5303, isSnapshot);
  assert.deepEqual(reopened.saved, gained);
  const before = readFileSync(file, 'utf8');
  const cycle = { ...gained, cycle: undefined as unknown };
  cycle.cycle = cycle;
  assert.throws(() => reopened.save(cycle, gained), /circular/);
  assert.equal(readFileSync(file, 'utf8'), before);
  assert.deepEqual(openLocalPreviewState(file, 5303, isSnapshot).saved, gained);
});

void test('the existing file is preserved and a bad checksum or wrong port fails closed', t => {
  const dir = mkdtempSync(join(tmpdir(), 'villain-run-bad-profile-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'profile.json');
  openLocalPreviewState(file, 5303, isSnapshot).save(gained, initial);
  assert.throws(() => openLocalPreviewState(file, 5304, isSnapshot), /existing file was preserved/);
  const corrupted = readFileSync(file, 'utf8').replace('ring-receipt', 'bad-receipt');
  writeFileSync(file, corrupted, 'utf8');
  assert.throws(() => openLocalPreviewState(file, 5303, isSnapshot), /existing file was preserved/);
  assert.equal(readFileSync(file, 'utf8'), corrupted);
});

