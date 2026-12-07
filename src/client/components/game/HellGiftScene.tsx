import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { ComponentProps } from 'react';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import type { HellArtifactId } from '../../../shared/game/hellArtifacts';
import { hellOpeningFollowUp, hellOpeningImpatientLine, hellOpeningLine } from '../../../shared/game/sinOpeningDialogue';
import { HELL_HOSTS, openingLairPlate } from '../../content/sinScenes';
import { Button } from '../ui/Button';
import { playSound } from '../../lib/gameAudio';
import { SpeechBubble } from '../ui/SpeechBubble';
import { SPEECH_EXIT_MS, TypedSpeechText, typedSpeechDuration } from '../ui/TypedSpeechText';
import { HellGiftOffers } from './HellGiftOffers';
import { insetBox, placeClear } from './hellGiftPlacement';
import { SinLairMotion } from './SinLairMotion';
import { SinRoomArt } from './SinRoomArt';
import './conquestPrelude.css';

type GiftSceneProps = ComponentProps<typeof HellGiftOffers> & {
  host: (typeof HELL_HOSTS)[number];
  sceneSeed: string;
  onAccept: (id: HellArtifactId) => void;
  /** Present only where a reroll is allowed; `rerollUsed` greys it out after the one reroll. */
  onReroll?: (() => void) | undefined;
  rerollUsed?: boolean | undefined;
};

/** The live opening and its Dev preview share the same stage and gift controls. */
export function HellGiftScene({ host, sceneSeed, offers, standalone = false, themed, legendaryTollOf,
  selected, onSelect: setSelected, onAccept, onReroll, rerollUsed = false }: GiftSceneProps) {
  const scene = useRef<HTMLElement>(null);
  const openingLine = hellOpeningLine(host.id, sceneSeed, host.line, standalone);
  const chosen = offers.find(offer => offer.id === selected);
  const sceneKey = host.id + ':' + sceneSeed;
  const followUpLine = hellOpeningFollowUp(host.id);
  const [linger, setLinger] = useState<{ scene: string; beat: 0 | 1 | 2; leaving?: boolean }>();
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const exitMs = reducedMotion ? 0 : SPEECH_EXIT_MS;
    const quietMs = 7_000;
    const readableMs = (line: string) => (reducedMotion ? 0 : typedSpeechDuration(line))
      + 26_000 + Math.max(0, line.length - 65) * 76;
    const firstFadeAt = readableMs(openingLine);
    const loreAt = firstFadeAt + exitMs + quietMs;
    const loreFadeAt = loreAt + readableMs(followUpLine);
    const transitions = [[firstFadeAt, 0, 1], [loreFadeAt, 1, 2]] as const;
    const timers = transitions.flatMap(([at, previous, next]) => [
      window.setTimeout(() => setLinger({ scene: sceneKey, beat: previous, leaving: true }), at),
      window.setTimeout(() => setLinger({ scene: sceneKey, beat: next }), at + exitMs + quietMs),
    ]);
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [sceneKey, openingLine, followUpLine]);
  const leavingSpeech = linger?.scene === sceneKey && linger.leaving;
  const visibleSpeech = linger?.scene !== sceneKey || linger.beat === 0 ? openingLine : linger.beat === 1
    ? followUpLine
    : hellOpeningImpatientLine(host.id, sceneSeed);
  useLayoutEffect(() => {
    const room = scene.current;
    const speech = room?.querySelector<HTMLElement>('.sin-opening-voice, .sin-speech-desktop');
    const rewards = room?.querySelector<HTMLElement>('.sin-artifacts');
    const label = room?.querySelector<HTMLElement>('.sin-host-name');
    const sceneArt = speech?.closest<HTMLElement>('.sin-opening-layer') ?? room;
    if (!room || !speech || !rewards || !sceneArt) return;
    const reviewBar = room.closest('dialog')?.querySelector<HTMLElement>('.dev-event-review-bar');
    const keepClear = [rewards, label, reviewBar].filter((node): node is HTMLElement => !!node);
    const place = () => {
      // Measure the unshifted CSS anchor, not the previously resolved position.
      speech.style.translate = '';
      const size = speech.getBoundingClientRect();
      if (!size.width || !size.height) return;
      const obstacles = keepClear.map(node => node.getBoundingClientRect())
        .filter(box => box.width && box.height);
      const { left, top } = placeClear(size, insetBox(sceneArt.getBoundingClientRect(), 8), obstacles, 10);
      const dx = left - size.left;
      const dy = top - size.top;
      if (Math.abs(dx) > .5 || Math.abs(dy) > .5) speech.style.translate = `${dx}px ${dy}px`;
    };
    const observer = new ResizeObserver(place);
    for (const node of new Set([room, sceneArt, speech, ...keepClear])) observer.observe(node);
    place();
    return () => {
      observer.disconnect();
      speech.style.translate = '';
    };
  }, [host.id, visibleSpeech]);
  return <section ref={scene} className="sin-prelude prelude-enter atlas-scrollbar-hidden" aria-label="A meeting before revival"
    data-opening-host={host.id} data-label-side="right" data-source-side={host.side} style={{ '--sin-lair': 'url("' + host.backdrop + '")', '--sin-focus': host.focus } as CSSProperties}>
    <div className="sin-prelude-content">
      {openingLairPlate(host.id)
        ? <div className="sin-opening-layer"><SinRoomArt sin={host.id} opening openingVoiceSide="left" openingLine={visibleSpeech} openingLeaving={leavingSpeech} /></div>
        : <SinLairMotion host={host.id} art={host.backdrop} />}
      <div className="sin-lair-art" aria-hidden="true" />
      <div className="sin-host-voice">
        <header className="sin-host-name"><h1>{host.name}</h1><p>{host.lair}</p></header>
        {!openingLairPlate(host.id) && <SpeechBubble className="sin-line sin-speech-desktop" tail="left" data-speech-leaving={leavingSpeech || undefined} aria-hidden={leavingSpeech || undefined}><TypedSpeechText key={visibleSpeech} text={visibleSpeech} /></SpeechBubble>}
      </div>
      {!openingLairPlate(host.id) && <SpeechBubble className="sin-speech-mobile" tail="right" data-speech-leaving={leavingSpeech || undefined} aria-hidden={leavingSpeech || undefined}><TypedSpeechText key={visibleSpeech} text={visibleSpeech} /></SpeechBubble>}
      {openingLairPlate(host.id) && <SpeechBubble className="sin-opening-fallback" tail="up-left" data-speech-leaving={leavingSpeech || undefined} aria-hidden={leavingSpeech || undefined}><TypedSpeechText key={visibleSpeech} text={visibleSpeech} /></SpeechBubble>}
      <div className="sin-artifacts">
        <header>
          <div className="sin-artifacts-title"><h2>Artifacts from Hell</h2>{onReroll && <HellGiftRerollButton used={rerollUsed} onReroll={onReroll} />}</div>
          <p>Take one in to the world</p>
        </header>
        <HellGiftOffers legendaryTollOf={legendaryTollOf} offers={offers} themed={themed} standalone={standalone} selected={selected} onSelect={setSelected} />
        <Button className="sin-artifact-action" variant="menuPrimary" disabled={!chosen} onClick={() => { if (!chosen) return; playSound('hellGiftAccept'); onAccept(chosen.id); }}>{standalone && chosen && hellCurseRule(chosen.id) ? 'Bring curse' : standalone && chosen && ('cards' in chosen || 'card' in chosen) ? 'Bring card' : 'Bring artifact'}</Button>
      </div>
    </div>
  </section>;
}

// REROLL BUTTON
/** Small circular-arrow button beside the title; one press swaps the offers, then it stays disabled. */
function HellGiftRerollButton({ used, onReroll }: { used: boolean; onReroll: () => void }) {
  const label = used ? 'Gifts already rerolled' : 'Reroll the gifts (once)';
  return <button type="button" className="sin-artifacts-reroll" disabled={used} aria-label={label} title={label}
    onClick={() => { playSound('shuffle'); onReroll(); }}>
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v5h-5" />
    </svg>
  </button>;
}
