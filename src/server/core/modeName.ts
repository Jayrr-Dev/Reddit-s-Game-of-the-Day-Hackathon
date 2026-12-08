// ===================================================================
// MODE NAME FLAG (server)
// Admins flip "Endless Run" vs "Daily Run" live from Developer Tools.
// The stored value overrides the FEATURES.endlessRunName default, and
// is applied before the server writes any player-facing text.
// ===================================================================

import { redis } from '@devvit/web/server';
import { FEATURES } from '../../shared/game/features';
import { redisKeys } from './redisKeys';

// --- DEFAULT ---
/** The build's default, captured once so a stored "false" can't overwrite it for later reads. */
const BUILD_DEFAULT = FEATURES.endlessRunName;

// --- FUNCTIONS ---
/** Reads the admin override, falling back to the build default. */
export const readEndlessRunName = async (): Promise<boolean> => {
  const saved = await redis.get(redisKeys.endlessRunName());
  return saved === 'true' ? true : saved === 'false' ? false : BUILD_DEFAULT;
};

/** Loads the stored name into FEATURES so dailyModeName() matches before text is built. */
export const applyEndlessRunName = async (): Promise<boolean> => {
  FEATURES.endlessRunName = await readEndlessRunName();
  return FEATURES.endlessRunName;
};

/** Saves the admin's choice and applies it to this server instance. */
export const saveEndlessRunName = async (enabled: boolean): Promise<void> => {
  await redis.set(redisKeys.endlessRunName(), String(enabled));
  FEATURES.endlessRunName = enabled;
};
