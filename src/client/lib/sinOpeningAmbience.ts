import { hasSinTheme, useAtlasAmbience, useSinTheme } from './mapAudio';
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
  // Sins with a theme song bring it; the others keep their ambience beds.
  const themed = hasSinTheme(sin);
  useAtlasAmbience(sin ? LAIR_AMBIENCE[sin] : 'Home', active && sin !== undefined && !themed);
  useSinTheme(sin, active && themed);
}
