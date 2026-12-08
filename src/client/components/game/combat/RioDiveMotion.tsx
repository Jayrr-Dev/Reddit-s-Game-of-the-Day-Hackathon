import { useLayoutEffect, useRef } from 'react';
import rioStill from '../../../assets/heroes/rio-grounded.webp';
import rioFlight from '../../../assets/heroes/rio-airborne-still.webp';
import charge from '../../../assets/heroes/rio-action-charge.webp';
import { rioFeatherFilter } from '../../../content/rioPalette';
import { tyrellFramePosition as atlasFramePosition } from '../../../content/tyrellMotion';
import { GRIFFON_DIVE_LAND_MS } from '../../../hooks/useHeroTurn';
import { prefersReducedMotion } from '../../../lib/motion';
import './rio-combat-dive.css';

const END_MS = 500;
const CONTACT_MS = GRIFFON_DIVE_LAND_MS;
const CUE_EASE = 'cubic-bezier(.46,.12,.7,.79)';
const offset = (ms: number) => ms / END_MS;
const at = (ms: number, frame: Keyframe): Keyframe => ({ ...frame, offset: offset(ms) });
/** Normalized padding in the source atlas; feet share the standing cel's 501/512 baseline. */
const toes = (frame: number, toeY: number): Keyframe => ({
  backgroundPosition: atlasFramePosition(frame, 2),
  translate: '0 ' + (100 * (501 - toeY) / 512) + '%',
});
const VISIBLE = { visibility: 'visible' };
const HIDDEN = { visibility: 'hidden' };

export function RioDiveMotion() {
  const stage = useRef<HTMLDivElement>(null);
  const flight = useRef<HTMLImageElement>(null);
  const cels = useRef<HTMLDivElement>(null);
  const smear = useRef<HTMLDivElement>(null);
  const resting = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const box = stage.current;
    if (!box?.animate || !flight.current || !cels.current || !smear.current || !resting.current || prefersReducedMotion()) return;
    // Cap the forward rush for short/narrow screens without moving the feet anchor.
    const side = box.offsetWidth || 1;
    const peak = Math.max(1.05, Math.min(1.52, .81 * window.innerWidth / side, .77 * window.innerHeight / side));
    const run = (element: Element, frames: Keyframe[], easing = 'linear') =>
      element.animate(frames, { duration: END_MS, fill: 'both', easing });
    const travel = run(box, [
      at(0, { scale: '.52', translate: '0 -65%', easing: CUE_EASE }),
      at(92, { scale: '.75', translate: '0 -42%', easing: CUE_EASE }),
      at(168, { scale: String(1 + (peak - 1) * .43), translate: '0 -18%', easing: 'cubic-bezier(.25,.65,.5,1)' }),
      at(CONTACT_MS, { scale: String(peak), translate: '0 0' }),
      at(CONTACT_MS + 56, { scale: String(peak), translate: '0 0', easing: 'cubic-bezier(.14,.68,.36,1)' }),
      at(438, { scale: '1', translate: '0 0' }),
      at(END_MS, { scale: '1', translate: '0 0' }),
    ]);
    const wing = run(flight.current, [at(0, VISIBLE), at(81, HIDDEN), at(END_MS, HIDDEN)], 'steps(500,end)');
    const body = run(cels.current, [
      at(0, { ...HIDDEN, ...toes(1, 442), easing: 'steps(1,end)' }),
      at(81, { ...VISIBLE, ...toes(1, 442), easing: 'steps(1,end)' }),
      at(144, { ...VISIBLE, ...toes(2, 421), easing: 'steps(1,end)' }),
      at(CONTACT_MS + 56, { ...VISIBLE, ...toes(3, 446), easing: 'steps(1,end)' }),
      at(387, { ...VISIBLE, ...toes(4, 467), easing: 'steps(1,end)' }),
      at(455, HIDDEN),
      at(END_MS, HIDDEN),
    ]);
    const idle = run(resting.current, [
      at(0, { ...HIDDEN, easing: 'steps(1,end)' }),
      at(455, VISIBLE), at(END_MS, VISIBLE),
    ]);
    const trace = run(smear.current, [
      at(0, { opacity: 0, scale: '.6 1' }),
      at(160, { opacity: 0, scale: '.6 1' }),
      at(210, { opacity: .78, scale: '1 1' }),
      at(CONTACT_MS - 12, { opacity: .27, scale: '1.12 1' }),
      at(CONTACT_MS, { opacity: 0, scale: '1.12 1' }),
      at(END_MS, { opacity: 0, scale: '1.12 1' }),
    ]);
    return () => [travel, wing, body, idle, trace].forEach(animation => animation.cancel());
  }, []);
  return <div className="rio-combat-dive" data-rio-combat-dive="" aria-hidden="true">
    <div ref={stage} className="rio-dive-travel">
      <img ref={resting} className="rio-dive-rest" src={rioStill} draggable={false} alt="" />
      <div ref={smear} className="rio-dive-trail" aria-hidden="true"><i /><i /><i /></div>
      <img ref={flight} className="rio-dive-flight" style={{filter: rioFeatherFilter}} src={rioFlight} draggable={false} alt="" />
      <div ref={cels} className="rio-dive-cel" style={{backgroundImage: 'url("' + charge + '")', filter: rioFeatherFilter}} />
    </div>
  </div>;
}
