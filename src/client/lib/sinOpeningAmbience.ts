import { useAtlasAmbience, useGreedTheme } from './mapAudio';
import type { SinCurioScene } from '../../shared/game/sinCurios';

// Reuse distinct existing ambience beds without adding a second soundtrack.
const LAIR_AMBIENCE = {
  pride: 'Castle Gates',
  greed: 'Royal Court',
  lust: 'Gateway of Souls',
  envy: 'Old Aqueduct',
  gluttony: 'Volcanic Pass',
  sloth: 'Ancient Ruins',
  wrath: 'Home',
} satisfies Record<SinCurioScene, string>;

export function useSinOpeningAmbience(sin: SinCurioScene | undefined, active = true) {
  // Greed brings his own theme; the other sins keep their ambience beds.
  const isGreed = sin === 'greed';
  useAtlasAmbience(sin ? LAIR_AMBIENCE[sin] : 'Home', active && sin !== undefined && !isGreed);
  useGreedTheme(active && isGreed);
}
