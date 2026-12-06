import { redis } from '@devvit/web/server';
import { defaultBuild, isPlayerBuild, type PlayerBuild } from '../../shared/game/playerBuild';
import { createRun, runReducer } from '../../shared/game/run';
import { allowsSkillEdits, respecBuildSkills } from '../../shared/game/skillRespec';
import type { ShopRingId } from '../../shared/game/ringShop';
import { getItems } from './playerItems';
import { redisKeys } from './redisKeys';

export async function getBuild(id: string) {
  const raw = await redis.get(redisKeys.playerBuild(id));
  const data: unknown = raw ? JSON.parse(raw) : null;
  return isPlayerBuild(data) ? data : defaultBuild();
}

type Progress = { wins: number; xpStartWins?: number | undefined; bonusXp?: number | undefined; shopRings: ShopRingId[] };

/** Serializes save/reset against stale profiles and all inventory operations. */
export async function writePlayerBuild(id: string, build: PlayerBuild, reset?: Progress) {
  const key = redisKeys.playerBuild(id);
  const bag = redisKeys.playerItems(id);
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(...(reset ? [key, bag] : [key]));
    let pending = false;
    let complete = false;
    try {
      if (!allowsSkillEdits(await getBuild(id), build)) return { status: 'stale' } as const;
      const result = reset
        ? respecBuildSkills(build, await getItems(id), build.character.reduce(runReducer,
            createRun('profile', undefined, 0, reset.wins, reset.shopRings, undefined, undefined, undefined,
              false, undefined, reset.xpStartWins, false, reset.bonusXp)).character)
        : { status: 'saved', build } as const;
      if (result.status !== 'saved' && result.status !== 'respec') return result;
      await tx.multi(); pending = true;
      await tx.set(key, JSON.stringify(result.build));
      if (result.status === 'respec') await tx.set(bag, JSON.stringify(result.items));
      const writes = await tx.exec(); complete = true;
      if (writes[0] === 'OK') return result;
    } finally {
      if (!complete) {
        if (pending) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not save your profile. Try again.');
}
