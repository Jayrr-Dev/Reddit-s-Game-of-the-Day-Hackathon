import { eventRuleTokens } from './eventRuleTokens';
import './eventRuleText.css';

/** The existing event UI copy, with important mechanical words made easier to scan. */
export function EventRuleText({ text }: { text: string }) {
  return <>{eventRuleTokens(text).map(({ text: part, tone }, index) => tone
    ? <b key={index} className={tone === 'legendary' ? 'event-keyword legendary-shimmer' : 'event-keyword'} data-tone={tone}>{part}</b> : part)}</>;
}
