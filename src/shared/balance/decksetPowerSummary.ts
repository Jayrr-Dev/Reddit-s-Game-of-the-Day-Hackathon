import { scoreDecksetCard, scoreDecksetScaling } from './decksetCostCurve.ts';
import { getCard, type CardId } from '../game/cards.ts';

type CurvePosition = 'below' | 'on' | 'above';

/** Summarizes the modeled value of a deckset, not its win rate or synergy. */
export function summarizeDecksetPower(cards: readonly CardId[]) {
  let benefit = 0;
  let cost = 0;
  let scalingBenefit = 0;
  const counts = { below: 0, on: 0, above: 0 };
  const rows = cards.map((id) => {
    const score = scoreDecksetCard(id);
    const scaled = scoreDecksetScaling(id);
    const position: CurvePosition = score.verdict === 'too weak' ? 'below' :
      score.verdict === 'too strong' ? 'above' : 'on';
    benefit += score.benefit;
    cost += score.cost;
    scalingBenefit += scaled.benefit;
    counts[position]++;
    return { id, name: getCard(id).name, percent: score.percent, scaledPercent: scaled.percent, position };
  }).sort((a, b) => b.percent - a.percent || a.name.localeCompare(b.name));
  return {
    counts,
    rows,
    percent: cost > 0 ? Math.round(100 * benefit / cost) : null,
    scaledPercent: cost > 0 ? Math.round(100 * scalingBenefit / cost) : null,
    scale: Math.max(125, ...rows.map(row => Math.ceil(Math.max(row.percent, row.scaledPercent) / 25) * 25)),
  };
}
