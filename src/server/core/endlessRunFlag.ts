// ===================================================================
// ENDLESS RUN FLAG (server)
// Admins turn the Endless Run mode on or off live from Developer Tools.
// The stored value overrides the FEATURES.endlessRun default, and
// is applied per request.
// ===================================================================

import { redis } from '@devvit/web/server';
import { FEATURES } from '../../shared/game/features';
import { redisKeys } from './redisKeys';

// --- DEFAULT ---
/** The build's default, captured once so a stored "false" can't overwrite it for later reads. */
const BUILD_DEFAULT = FEATURES.endlessRun;

// --- FUNCTIONS ---
/** Reads the admin override, falling back to the build default. */
export const readEndlessRun = async (): Promise<boolean> => {
  const saved = await redis.get(redisKeys.endlessRun());
  return saved === 'true' ? true : saved === 'false' ? false : BUILD_DEFAULT;
};

/** Loads the stored name into FEATURES for this request. */
export const applyEndlessRun = async (): Promise<boolean> => {
  FEATURES.endlessRun = await readEndlessRun();
  return FEATURES.endlessRun;
};

/** Saves the admin's choice and applies it to this server instance. */
export const saveEndlessRun = async (enabled: boolean): Promise<void> => {
  await redis.set(redisKeys.endlessRun(), String(enabled));
  FEATURES.endlessRun = enabled;
};
