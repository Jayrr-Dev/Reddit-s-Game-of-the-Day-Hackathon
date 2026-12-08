import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import rioGrounded from '../../../assets/heroes/rio-grounded.webp';
import rioAirborne from '../../../assets/heroes/rio-airborne-still.webp';
import sheet from '../../../assets/heroes/rio-action-defeat.webp';
import { rioFeatherFilter } from '../../../content/rioPalette';
import {
  rioDefeatCellPosition, RIO_DEFEAT_AIR, RIO_DEFEAT_AIR_CONTACT_MS, RIO_DEFEAT_GROUND,
  RIO_DEFEAT_GROUND_CONTACT_MS, RIO_DEFEAT_TOTAL_MS,
} from '../../../content/rioDefeatMotion';
import { playSound } from '../../../lib/gameAudio';
import { prefersReducedMotion } from '../../../lib/motion';
import './rio-defeat.css';

let decode: Promise<void> | undefined;
export function preloadRioDefeat() {
  if (!decode) {
    const image = new Image();
    image.src = sheet;
    decode = image.decode().catch(() => { decode = undefined; });
  }
  return decode;
}

type RioDefeatProps = {
  floor: CSSProperties; body: CSSProperties; air?: CSSProperties; aloft?: number; hover: boolean;
};

export function RioDefeat({ floor, body, air, aloft, hover }: RioDefeatProps) {
  const source = useRef<HTMLDivElement>(null);
  const outer = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLDivElement>(null);
  const sheetArt = useRef<HTMLDivElement>(null);
  const firstPose = useRef<HTMLImageElement>(null);
  const inAir = !!aloft;
  const contact = inAir ? RIO_DEFEAT_AIR_CONTACT_MS : RIO_DEFEAT_GROUND_CONTACT_MS;
  useLayoutEffect(() => {
    const stage = outer.current;
    const layer = square.current;
    const art = sheetArt.current;
    const first = firstPose.current;
    if (!stage || !layer?.animate || !art?.animate || !first?.animate || prefersReducedMotion()) return;
    const keys = inAir ? RIO_DEFEAT_AIR : RIO_DEFEAT_GROUND;
    const sourceRect = source.current?.getBoundingClientRect();
    const restRect = layer.getBoundingClientRect();
    const full = { duration: RIO_DEFEAT_TOTAL_MS, fill: 'both' as const };
    const motion: Animation[] = [];
    if (sourceRect && restRect.width > 0) {
      const x = (sourceRect.left + sourceRect.width / 2 - restRect.left - restRect.width / 2) * layer.offsetWidth / restRect.width;
      const y = Math.min(0, sourceRect.bottom - restRect.bottom) * layer.offsetHeight / restRect.height;
      const size = sourceRect.width / restRect.width;
      motion.push(layer.animate([
        { transform: `translate(${x}px,${y}px) scale(${size})`, easing: 'cubic-bezier(.3,0,.66,1)' },
        { transform: `translate(${x * .93}px,${y * .92}px) scale(${size + (1-size)*.08})`, offset: .26, easing: 'cubic-bezier(.56,.03,.78,.7)' },
        { transform: 'translate(0,0) scale(1)' },
      ], { duration: contact, fill: 'both' }));
    } else if (hover) {
      motion.push(layer.animate([
        { transform: 'translateY(-3.2%)' }, { transform: 'translateY(0)' },
      ], { duration: 150, fill: 'both', easing: 'ease-in' }));
    }
    const posed = keys.filter(key => key.cel >= 0);
    const framePosition = rioDefeatCellPosition;
    motion.push(art.animate([
      { visibility: 'hidden', offset: 0, easing: 'steps(1,end)' },
      ...posed.map(({ ms, cel }) => ({ visibility: 'visible', offset: ms / RIO_DEFEAT_TOTAL_MS,
        backgroundPosition: framePosition(cel), easing: 'steps(1,end)' })),
      { visibility: 'visible', offset: 1, backgroundPosition: framePosition(6) },
    ], full));
    motion.push(first.animate([
      { visibility: 'visible', easing: 'steps(1,end)' },
      { visibility: 'hidden', offset: posed[0]!.ms / RIO_DEFEAT_TOTAL_MS },
      { visibility: 'hidden' },
    ], full));
    const timer = window.setTimeout(() => {
      if (!stage.closest('[inert]')) playSound('bossTouchdown', inAir ? .9 : 1.07, inAir ? .59 : .28);
    }, contact);
    return () => { window.clearTimeout(timer); motion.forEach(animation => animation.cancel()); };
  }, [contact, hover, inAir]);

  return <>
    {air && <div className="rio-defeat-source" data-aloft={aloft} style={air} aria-hidden="true">
      <div className="unit-stage relative size-full [container-type:size]">
        <div className="rio-defeat-body" style={body}>
          <div className="rio-defeat-grid hero-flight">
            <div ref={source} className="rio-defeat-square" />
          </div>
        </div>
      </div>
    </div>}
    <div ref={outer} data-rio-defeat={inAir ? 'air' : 'ground'} className="rio-defeat" style={{
      ...floor, '--rio-defeat-contact': contact + 'ms', '--rio-defeat-total': RIO_DEFEAT_TOTAL_MS + 'ms',
    } as CSSProperties} aria-hidden="true">
      <div className="relative size-full [container-type:size]">
        <div className="rio-defeat-body" style={body}>
          <div className="rio-defeat-grid">
            <div ref={square} className="rio-defeat-square">
              <img ref={firstPose} className="rio-defeat-start" src={inAir || hover ? rioAirborne : rioGrounded}
                style={inAir || hover ? { filter: rioFeatherFilter } : undefined} alt="" draggable={false} />
              <div ref={sheetArt} data-rio-defeat-cel="" className="rio-defeat-cel" style={{
                backgroundImage: `url("${sheet}")`, backgroundSize: '300% 300%',
                backgroundPosition: rioDefeatCellPosition(6), filter: rioFeatherFilter,
              }}/>
            </div>
          </div>
          <div className="rio-defeat-ground-dust"><i /><i /></div>
        </div>
      </div>
    </div>
  </>;
}
