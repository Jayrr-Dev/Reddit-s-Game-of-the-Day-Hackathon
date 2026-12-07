import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react';
import type { PendingWaitPlay } from '../../../../shared/game/combat';
import { channelPercentOf, liveGatheredBurn, sealedTurnsOf, SELF_TARGET_UID } from '../../../../shared/game/combat';
import { isChannelSpell } from '../../../../shared/game/imbue';
import { getCard } from '../../../../shared/game/cards';
import type { CombatState } from '../../../../shared/game/types';
import { CATACLYSM_CARD } from '../../../lib/meteorShower';
import { FIELD_ATTR, HERO_ANCHOR_ATTR, HERO_UID_ATTR, VILLAIN_ANCHOR_ATTR, type CardBox, type Point } from '../../../hooks/useCardDrag';
import { playBlackNoteCue, playCardSound, playSound } from '../../../lib/gameAudio';
import { BLACK_NOTE_SEAL_MS, isBlackNoteCard, waitMotion } from '../../../lib/waitMotion';
import { CardView } from '../CardView';
import { LIFT_SCALE } from './DraggedCard';
import { WaitSeal } from './WaitSeal';
import { channeledAmountOf, channelStatOf } from '../../../lib/channelDamage';
import { BlackNoteSeal, blackNoteSealPoint } from './BlackNoteSeal';

export type WaitFlight = {
  spell: PendingWaitPlay;
  targets: readonly number[];
  before: CombatState;
  resolved: CombatState;
  impacts?: readonly CombatState[];
  origin?: CardBox | undefined;
};

/** Keep pane queries local so another open game cannot supply flight points. */
const centerOf = (box: DOMRect): Point => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

const targetCenter = (view: HTMLElement, targets: readonly number[]): Point | null => {
  const points = targets.flatMap(uid => {
    const anchor = uid === SELF_TARGET_UID ? view.querySelector(`[${VILLAIN_ANCHOR_ATTR}]`)
      : view.querySelector(`[${HERO_UID_ATTR}="${uid}"] [${HERO_ANCHOR_ATTR}]`)
        ?? view.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
    return anchor ? [centerOf(anchor.getBoundingClientRect())] : [];
  });
  if (points.length) {
    const sum = points.reduce((total, point) => ({ x: total.x + point.x, y: total.y + point.y }), { x: 0, y: 0 });
    return { x: sum.x / points.length, y: sum.y / points.length };
  }
  const field = view.querySelector(`[${FIELD_ATTR}]`);
  return field ? centerOf(field.getBoundingClientRect()) : null;
};

/** Spin in place, then fly the same card from hand/drop to its aimed targets. */
export const WaitRelease = ({ cast, combat, viewRef, onLaunch }: {
  cast: WaitFlight; combat: CombatState; viewRef: RefObject<HTMLDivElement | null>;
  onLaunch: (cast: WaitFlight, origin: Point) => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const soundedKill = useRef<string | undefined>(undefined);
  const { spell, targets, origin } = cast;
  const spiritBomb = spell.cardId === 'spiritBomb';
  const releaseTurn = spiritBomb ? cast.before.turn : combat.turn;
  const blackNote = isBlackNoteCard(spell.cardId);
  const sealedTarget = blackNote ? targets.find(uid => uid >= 0 &&
    cast.before.heroes.some(hero => hero.uid === uid && hero.hp > 0) &&
    (cast.resolved.fallen.some(hero => hero.uid === uid) || cast.resolved.heroes.some(hero => hero.uid === uid && hero.hp <= 0))) : undefined;
  const { spin, flight, total, reduced } = waitMotion(spell.cardId, spiritBomb ? sealedTurnsOf(spell, releaseTurn) : 0);
  useLayoutEffect(() => {
    const view = viewRef.current;
    const face = ref.current;
    if (!face || !view) return;
    if (note.current && sealedTarget !== undefined) {
      const spot = blackNoteSealPoint(view, sealedTarget);
      if (spot) Object.assign(note.current.style, { left: spot.x + 'px', top: spot.y + 'px', visibility: 'visible' });
    }
    const slot = view.querySelector(`[data-wait-slot="${spell.id}"]`)?.getBoundingClientRect();
    const from = origin ?? (slot && { center: centerOf(slot), width: slot.width, height: slot.height });
    const to = targetCenter(view, targets) ?? from?.center;
    const landing = sealedTarget === undefined ? undefined : window.setTimeout(() => {
      if (soundedKill.current === spell.id || view.closest('[inert]')) return;
      soundedKill.current = spell.id;
      playBlackNoteCue('kill');
    }, total);
    if (!from || !to) return () => window.clearTimeout(landing);
    const left = from.center.x - from.width / 2;
    const top = from.center.y - from.height / 2;
    Object.assign(face.style, { left: left + 'px', top: top + 'px', width: from.width + 'px', height: from.height + 'px', visibility: 'visible' });
    face.style.setProperty('--table-card-height', from.height + 'px');
    face.style.setProperty('--table-card-width', from.width + 'px');
    const start = `scale(${origin ? LIFT_SCALE : 1})`;
    const dx = to.x - from.center.x;
    const dy = to.y - from.center.y;
    const pose = (progress: number, scale: number) => reduced
      ? start
      : 'translate(' + dx * progress + 'px, ' + dy * progress + 'px) scale(' + scale + ')';
    const animation = face.animate([
      { opacity: 1, transform: start },
      { opacity: 1, transform: reduced ? start : 'scale(1.13)', offset: spin / total, easing: 'cubic-bezier(.25,.65,.32,1)' },
      { opacity: .58, transform: pose(.78, .56), offset: (spin + flight * .68) / total },
      { opacity: 0, transform: pose(1, .22) },
    ], { duration: total, fill: 'forwards' });
    if (!blackNote && !view.closest('[inert]')) playSound('mikhaelSealReveal', 1.28, .68);
    const launch = window.setTimeout(() => {
      if (view.closest('[inert]')) return;
      if (!blackNote) playCardSound(spell.cardId);
      if (!reduced || spell.cardId === 'funeralStar' || spell.cardId === CATACLYSM_CARD || spiritBomb) onLaunch(cast, from.center);
    }, spin);
    return () => { animation.cancel(); window.clearTimeout(launch); window.clearTimeout(landing); };
  }, [blackNote, cast, flight, onLaunch, origin, reduced, spin, sealedTarget, spell, spiritBomb, targets, total, viewRef]);
  return (<>
    {sealedTarget !== undefined && <div ref={note} className="black-note-landing" aria-hidden="true"
      data-black-note-target={sealedTarget}
      style={{ '--black-note-delay': total + 'ms', '--black-note-duration': BLACK_NOTE_SEAL_MS + 'ms' } as CSSProperties}>
      <BlackNoteSeal/>
    </div>}
    <div ref={ref} aria-hidden="true" data-wait-release={spell.id}
      className="pointer-events-none invisible fixed z-[55]"
      style={{ '--wait-spin-ms': spin + 'ms' } as CSSProperties} inert>
      <CardView cardId={spell.cardId} imbues={spell.imbues} attacker={combat.player} size="fan" hideEnergy />
      <WaitSeal element={getCard(spell.cardId).element} channel={isChannelSpell(spell)} spiritBomb={spiritBomb} channelStat={channelStatOf(spell.cardId)} channelBonusPercent={channelPercentOf(spell, releaseTurn)} channelNextDamage={liveGatheredBurn(spell.cardId, cast.before, channelPercentOf(spell, releaseTurn)) ?? channeledAmountOf(spell.cardId, channelPercentOf(spell, spiritBomb ? releaseTurn : spell.resolvesOnTurn))} turns={Math.max(1, spell.resolvesOnTurn - combat.turn)} cost={0} canRelease releasing />
    </div>
  </>);
};
