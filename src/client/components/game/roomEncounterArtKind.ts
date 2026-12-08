import type { RoomEvent } from '../../../shared/game/conquestAreas.ts';

type RoomArtKind = 'cache' | 'reliquary' | 'shrine' | 'ruins';

/** Choose painted scene art for any generic room, never a scaled inventory glyph. */
export function roomEncounterArtKind(event: Pick<RoomEvent, 'heal' | 'reward' | 'secret'>, hexBox = false): RoomArtKind {
  if (hexBox || (event.secret && event.reward)) return 'reliquary';
  if (event.reward) return 'cache';
  return event.heal ? 'shrine' : 'ruins';
}
