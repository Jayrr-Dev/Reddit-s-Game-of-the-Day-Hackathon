import type { StoryCurioFilteredCardGroup } from './storyCurioCardRewards.ts';
import type { WorldCurseType } from './worldCurses.ts';

type RiskResult = { kind: 'none' } | { kind: 'gold'; amount: number } |
  { kind: 'loseHp'; maxHpPercent: number } | { kind: 'curse'; family: WorldCurseType } |
  { kind: 'heal'; amount: number } | { kind: 'card'; group: StoryCurioFilteredCardGroup };
export type CurioRiskOutcome = { weight: number; narration: string; result: RiskResult };
export type CurioRisk = { kind: 'curioRisk'; outcomes: readonly CurioRiskOutcome[] };

export function hasValidCurioRiskWeights(risk: CurioRisk) {
  return risk.outcomes.every(({ weight }) => Number.isSafeInteger(weight) && weight > 0) &&
    risk.outcomes.reduce((total, { weight }) => total + weight, 0) === 100;
}

export function pickCurioRiskOutcome(risk: CurioRisk, percentile: number) {
  for (const outcome of risk.outcomes) {
    if (percentile < outcome.weight) return outcome;
    percentile -= outcome.weight;
  }
}
