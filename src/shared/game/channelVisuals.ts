import { SPIRIT_BOMB_CHANNEL_TURNS } from './rules.ts';

/** Spirit Bomb builds every turn, but its final phase only uses earned turns. */
export const spiritBombChargeOf = (earnedTurns: number) => {
  const turns = Math.min(SPIRIT_BOMB_CHANNEL_TURNS, Math.max(0, earnedTurns));
  const progress = turns / SPIRIT_BOMB_CHANNEL_TURNS;
  const ready = turns === SPIRIT_BOMB_CHANNEL_TURNS;
  return {
    ready,
    orbDiameter: 150 + 390 * progress,
    /** Bigger bombs fall slower, so a full charge hangs in the sky before it lands. */
    fallMs: 950 + 1150 * progress,
    gridShakePx: turns >= 6 ? 4 + (turns - 6) * 3 : 0,
    whiteoutMs: ready ? 1000 : 0,
    scale: ready ? 1.35 : .65 + .5 * progress,
    color: ready ? '#d6faff' : `hsl(${230 - 42 * progress} 80% ${48 + 24 * progress}%)`,
    heat: ready ? 4 : Math.floor(3 * progress),
  };
};
