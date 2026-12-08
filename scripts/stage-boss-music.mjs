
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve, join } from 'node:path';
import { BOSS_BATTLE_MUSIC } from '../src/client/lib/bossBattleMusic.ts';

const dest = resolve('src/client/assets/audio/boss');
const localArchive = process.env.VILLAIN_RUN_BOSS_MUSIC_DIR
  || join(homedir(), 'Villain-Run-Boss-Music-Sources', 'ogg');
let missing = [];
for (const cue of Object.values(BOSS_BATTLE_MUSIC)) {
  const name = cue.stem + '.ogg';
  const target = join(dest, name);
  if (existsSync(target)) continue;
  const source = join(localArchive, name);
  if (!existsSync(source)) {
    missing.push(name);
    continue;
  }
  mkdirSync(dest, { recursive: true });
  copyFileSync(source, target);
}
if (missing.length) {
  console.error('Missing licensed boss music for this release: ' + missing.join(', '));
  console.error('Set VILLAIN_RUN_BOSS_MUSIC_DIR to the private Ogg pack or provision the assets directly. Public source preview still works with npm run build.');
  process.exitCode = 1;
}

