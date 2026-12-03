import { EventRuleText } from '../EventRuleText';
import { CardView } from '../CardView';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { FortuneIcon } from './FortuneIcon';
import type { FortuneReward } from './fortuneRewards';

export type FortuneVisual =
  | { kind: 'card'; card: CardId }
  | { kind: 'gold' | 'hazard'; amount: number }
  | { kind: 'gear' | 'world' | 'curse' };

/** Resolve the preview visual from the outcome, not the wheel artwork. */
export function fortuneVisual(reward: FortuneReward, wheel: boolean, hp: number): FortuneVisual {
  if (reward.kind === 'card') return { kind: 'card', card: 'firstLightSigil' };
  if (reward.kind === 'gold') return { kind: 'gold', amount: wheel ? reward.wheelAmount : reward.amount };
  if (reward.kind === 'hazard') return { kind: 'hazard', amount: Math.min(hp, reward.amount) };
  return { kind: reward.kind };
}

export function FortuneRewardReveal({ result }: { result: FortuneVisual }) {
  if (result.kind === 'card') return <div className="fortune-reveal fortune-reveal-card" role="status"
    aria-label={getCard(result.card).name + ' won'}>
    <CardView cardId={result.card} size="offer" isPreview />
  </div>;

  const label = result.kind === 'gold' ? '+' + result.amount + ' COINS'
    : result.kind === 'hazard' ? '−' + result.amount + ' HP'
      : result.kind === 'gear' ? 'GEAR FOUND' : result.kind === 'world' ? 'WORLD ITEM' : 'CURSE';
  return <div className="fortune-reveal" data-kind={result.kind} role="status">
    <span className="fortune-medallion"><FortuneIcon kind={result.kind} size={53} /></span>
    <strong><EventRuleText text={label}/></strong>
    {result.kind === 'gold' && <div className="fortune-coin-burst" aria-hidden="true">
      {[0, 1, 2].map((i) => <FortuneIcon key={i} kind="gold" size={23} />)}
    </div>}
  </div>;
}
