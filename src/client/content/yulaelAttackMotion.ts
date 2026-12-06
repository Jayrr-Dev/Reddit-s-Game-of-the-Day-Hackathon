import {
  YULAEL_CUT, YULAEL_DIVE, YULAEL_FEINT, YULAEL_RAY, YULAEL_SWEEP, YULAEL_VERDICT,
} from '../../shared/game/angelknightYulael';

export const YULAEL_ANIMATED_ATTACKS = [
  YULAEL_CUT, YULAEL_FEINT, YULAEL_SWEEP, YULAEL_VERDICT, YULAEL_DIVE, YULAEL_RAY,
] as const;

export const yulaelAttackMs = (move: string | undefined): number => {
  switch (move) {
    case YULAEL_CUT: return 500;
    case YULAEL_VERDICT: return 500;
    case YULAEL_SWEEP: return 440;
    case YULAEL_DIVE: return 400;
    default: return 330;
  }
};
