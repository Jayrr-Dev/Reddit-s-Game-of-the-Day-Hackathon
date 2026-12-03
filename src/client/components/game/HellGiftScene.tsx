import { useEffect, useState, type CSSProperties } from 'react';
import type { ComponentProps } from 'react';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import type { HellArtifactId } from '../../../shared/game/hellArtifacts';
import { hellOpeningFollowUp, hellOpeningImpatientLine, hellOpeningLine } from '../../../shared/game/sinOpeningDialogue';
import { HELL_HOSTS, openingLairPlate } from '../../content/sinScenes';
import { Button } from '../ui/Button';
import { SpeechBubble } from '../ui/SpeechBubble';
import { SPEECH_EXIT_MS, TypedSpeechText, typedSpeechDuration } from '../ui/TypedSpeechText';
import { HellGiftOffers } from './HellGiftOffers';
import { SinLairMotion } from './SinLairMotion';
import { SinRoomArt } from './SinRoomArt';
import './conquestPrelude.css';

type GiftSceneProps = ComponentProps<typeof HellGiftOffers> & {
  host: (typeof HELL_HOSTS)[number];
  sceneSeed: string;
  onAccept: (id: HellArtifactId) => void;
};

/** The live opening and its Dev preview share the same stage and gift controls. */
export function HellGiftScene({ host, sceneSeed, offers, standalone = false, themed, legendaryDrawTrade = false,
  selected, onSelect: setSelected, onAccept }: GiftSceneProps) {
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
  return <section className="sin-prelude prelude-enter" aria-label="A meeting before revival"
    data-opening-host={host.id} data-label-side="right" data-source-side={host.side} style={{ '--sin-lair': 'url("' + host.backdrop + '")', '--sin-focus': host.focus } as CSSProperties}>
    <div className="sin-prelude-content">
      {openingLairPlate(host.id)
        ? <div className="sin-opening-layer"><SinRoomArt sin={host.id} opening openingVoiceSide="left" openingLine={visibleSpeech} openingLeaving={leavingSpeech} /></div>
        : <SinLairMotion host={host.name} art={host.backdrop} />}
      <div className="sin-lair-art" aria-hidden="true" />
      <div className="sin-host-voice">
        <header className="sin-host-name"><h1>{host.name}</h1><p>{host.lair}</p></header>
        {!openingLairPlate(host.id) && <SpeechBubble className="sin-line sin-speech-desktop" tail="left" data-speech-leaving={leavingSpeech || undefined} aria-hidden={leavingSpeech || undefined}><TypedSpeechText key={visibleSpeech} text={visibleSpeech} /></SpeechBubble>}
      </div>
      {!openingLairPlate(host.id) && <SpeechBubble className="sin-speech-mobile" tail="right" data-speech-leaving={leavingSpeech || undefined} aria-hidden={leavingSpeech || undefined}><TypedSpeechText key={visibleSpeech} text={visibleSpeech} /></SpeechBubble>}
      <div className="sin-artifacts">
        <header><h2>Artifacts from Hell</h2><p>Take one in to the world</p></header>
        <HellGiftOffers legendaryDrawTrade={legendaryDrawTrade} offers={offers} themed={themed} standalone={standalone} selected={selected} onSelect={setSelected} />
        <Button className="sin-artifact-action" variant="menuPrimary" disabled={!chosen} onClick={() => { if (chosen) onAccept(chosen.id); }}>{standalone && chosen && hellCurseRule(chosen.id) ? 'Bring curse' : standalone && chosen && ('cards' in chosen || 'card' in chosen) ? 'Bring card' : 'Bring artifact'}</Button>
      </div>
    </div>
  </section>;
}
