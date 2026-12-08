import type { StoryCurioFilteredCardGroup } from './storyCurioCardRewards.ts';
import type { WorldCurseType } from './worldCurses.ts';

type RiskResult = { kind: 'none' } | { kind: 'gold'; amount: number } |
  { kind: 'loseHp'; maxHpPercent: number; nonlethal?: true } | { kind: 'curse'; family: WorldCurseType } |
  { kind: 'heal'; amount: number } | { kind: 'card' | 'cardOffer'; group: StoryCurioFilteredCardGroup; withoutEligible?: string };
export type CurioRiskOutcome = { weight: number; narration: string; result: RiskResult };
export type CurioRisk = { kind: 'curioRisk'; visual?: 'coin' | 'wheel'; outcomes: readonly CurioRiskOutcome[] };

export function curioRiskWeightTotal(risk: CurioRisk) {
  return risk.outcomes.reduce((total, { weight }) => total + weight, 0);
}

export function hasValidCurioRiskWeights(risk: CurioRisk) {
  const total = curioRiskWeightTotal(risk);
  return total >= 1 && total <= 10000 && risk.outcomes.every(({ weight }) => Number.isSafeInteger(weight) && weight > 0);
}

export function pickCurioRiskOutcome(risk: CurioRisk, percentile: number) {
  for (const outcome of risk.outcomes) {
    if (percentile < outcome.weight) return outcome;
    percentile -= outcome.weight;
  }
}
