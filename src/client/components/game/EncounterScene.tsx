import { GoldAmount } from './GoldAmount';
import { playQuestAccepted, playSound, type Sound } from '../../lib/gameAudio';
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { CardId } from '../../../shared/game/cards';
import { CardView } from './CardView';
import { EventRuleText } from './EventRuleText';
import { EventOptionIcon } from './EventOptionIcon';
import { SpeechBubble } from '../ui/SpeechBubble';
import { TypedSpeechText, typedSpeechDuration } from '../ui/TypedSpeechText';
import { tapDialogue, type DialogueStep } from './dialogueStep';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import './encounterScene.css';
import './encounterCenteredChoices.css';
import { LegendaryText } from '../ui/LegendaryText';

/**
 * Every event's screen. Its reward (offerCard for a card, or any reward node)
 * always sits above the kicker and title, the Card Cache layout, so events can't drift apart.
 */
export function EncounterScene({ title, kicker = 'Encounter', art, offerCard, reward, description, narration, result, children, fullBleed = false, choiceLayout, centerChoices = false, plainHeading = false, uiPosition }: {
  title:string; kicker?:string; art:ReactNode; offerCard?:CardId | undefined; reward?:ReactNode; description?:ReactNode; narration?:ReactNode; result?:ReactNode; children?:ReactNode; fullBleed?: boolean; choiceLayout?: 'stack'; centerChoices?: boolean; plainHeading?: boolean; uiPosition?: 'left' | 'center' | 'right' | undefined;
}) {
  const titleId = useId();
  const rewardShown = offerCard ? <CardView cardId={offerCard} size="offer" isPreview /> : reward;
  return <section className="encounter-scene" data-full-bleed={fullBleed || undefined} data-ui-position={uiPosition} data-card-offer={rewardShown ? '' : undefined} data-plain-heading={plainHeading || undefined} aria-labelledby={titleId}>
    <div className="encounter-illustration">{art}</div>
    <div className="encounter-side">
      <div className="encounter-copy">
        {rewardShown && <div className="encounter-reward-card" role="group" aria-label="Reward">{rewardShown}</div>}
        {kicker.trim() && <small><LegendaryText text={kicker} /></small>}
        <h1 id={titleId}>{title}</h1>
        {description && <div className="encounter-description">{description}</div>}
      </div>
      {(narration || result || children) && <div className="encounter-options" data-choice-layout={choiceLayout} data-center-choices={centerChoices || undefined}>
        {(narration || typeof result === 'string') && <p className="encounter-narration" aria-live="polite">
          {narration || <EventRuleText text={result as string}/>}
        </p>}
        {result && typeof result !== 'string' && <div className="encounter-result" aria-live="polite">{result}</div>}
        {children}
      </div>}
    </div>
  </section>;
}
export function EncounterImage({ src, alt = '', objectPosition, lighting }: {src:string;alt?:string;objectPosition?:string | undefined;lighting?:'dusk' | undefined}) {
  return <ProgressiveImg src={src} alt={alt} className="encounter-image" style={objectPosition || lighting ? { objectPosition, ...(lighting === 'dusk' && { filter: 'brightness(.66) saturate(.76) hue-rotate(14deg)' }) } : undefined} />;
}
// --- DIALOGUE BEATS ---
/** Dialogue types slower than ambient speech so a whole beat can be read as it appears. */
const DIALOGUE_STEP_MS = 55;
const stripQuotes = (line: string) => line.replace(/^["“]|["”]$/g, '');

/**
 * One speech bubble that speaks its beats in order (greeting, introduction, ask, reason).
 * Beats never auto-advance: a tap finishes the typing, then the Next arrow (or another tap) moves on.
 * The last beat stays, so the ask is still on screen while the player decides.
 */
export function EncounterDialogue({ text }: { text: string | readonly string[] }) {
  const beats = (typeof text === 'string' ? [text] : text).map(stripQuotes);
  const script = beats.join('\n');
  // Step is tied to its script so a new conversation always starts at its first beat.
  const [spoken, setSpoken] = useState({ script, step: { index: 0, typed: false } as DialogueStep });
  const step = spoken.script === script ? spoken.step : { index: 0, typed: false };
  const line = beats[step.index] ?? '';
  const hasMore = step.index < beats.length - 1;
  const tap = () => setSpoken({ script, step: tapDialogue(step, beats.length) });

  // TYPING DONE: mark the beat typed once its letters have all faded in, so the Next arrow shows.
  useEffect(() => {
    if (step.typed) return;
    const timer = window.setTimeout(() => setSpoken({ script, step: { index: step.index, typed: true } }), typedSpeechDuration(line, DIALOGUE_STEP_MS));
    return () => window.clearTimeout(timer);
  }, [script, step.index, step.typed, line]);

  return <SpeechBubble className="encounter-dialogue" tail="left" data-more={hasMore || !step.typed || undefined} onClick={tap}>
    <TypedSpeechText key={script + ':' + step.index} text={line} stepMs={DIALOGUE_STEP_MS} instant={step.typed} />
    {hasMore && step.typed && <button type="button" className="encounter-dialogue-next" aria-label="Next"
      onClick={event => { event.stopPropagation(); tap(); }}>
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2l6 4-6 4z" fill="currentColor"/></svg>
    </button>}
  </SpeechBubble>;
}

/** Second line for a bespoke event action without replacing its button component. */
export function EventActionCopy({ title, detail }: { title: ReactNode; detail: string }) {
  return <span className="event-action-copy"><span>{title}</span><small>{detail}</small></span>;
}

const INN_ACTION_CUES = {
  // Sam's enemy footsteps, pitched lower so leaving the firelight doesn't sound like an enemy advancing.
  campExplore: ['enemyStep', .8, .7],
  explore: ['innExplore', 1, .72],
  forge: ['forgeHammer', 1, .69],
  bucket: ['bucketSplash', 1, .82],
  drink: ['innDrink', 1, .72],
  stash: ['equip', .79, .55],
} as const satisfies Record<string, readonly [Sound, number, number] | undefined>;
export type EncounterActionCue = keyof typeof INN_ACTION_CUES;

export function EncounterChoice({ label, detail, goldCost, icon, onClick, disabled, autoFocus, actionCue, questAccept = /^accept quest$/i.test(label) }: {
  label:string; detail?:string; goldCost?:number; icon?:ReactNode; onClick:()=>void; disabled?:boolean; autoFocus?:boolean; questAccept?:boolean; actionCue?: EncounterActionCue | undefined;
}) {
  return <button type="button" className="encounter-choice" data-choice-icon data-own-sound={(questAccept || !!actionCue) || undefined}
    onClick={() => {
      if (questAccept) playQuestAccepted();
      else if (actionCue) {
        const cue = INN_ACTION_CUES[actionCue];
        if (cue) playSound(cue[0], cue[1], cue[2]);
      }
      onClick();
    }} disabled={disabled} autoFocus={autoFocus}>
    <span className="encounter-choice-icon" aria-hidden="true">{/^(leave|exit)\b/i.test(label.trim()) ? <EventOptionIcon label={label}/> : icon ?? <EventOptionIcon label={label} {...(detail && { detail })}/>}</span>
    <strong><EventRuleText text={label}/></strong>{detail && <span className="encounter-choice-detail"><EventRuleText text={detail}/></span>}{goldCost !== undefined && <span className="encounter-choice-detail"><GoldAmount amount={goldCost}/></span>}
  </button>;
}
