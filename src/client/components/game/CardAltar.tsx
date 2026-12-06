import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react';
import { AltarSigil } from './AltarSigil';
import './menu/cardPlacementDemo.css';

type AltarProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  card?: ReactNode;
  charged?: boolean;
  imbued?: boolean;
  recessRef?: Ref<HTMLDivElement>;
  animateEntry?: boolean;
};

/** The same framed recess and sigil for free placement, offerings, and the live forge. */
export function CardAltar({
  card, charged, imbued, recessRef, animateEntry = true, className, ...dropProps
}: AltarProps) {
  return <div {...dropProps} className={className ? 'placement-altar ' + className : 'placement-altar'}
    data-charged={charged || undefined} data-imbued={imbued || undefined}>
    <div className="placement-etching" aria-hidden="true"><AltarSigil/></div>
    <div className="placement-recess" ref={recessRef}>
      {card ? <div className={animateEntry ? 'placement-locked' : 'placement-seated'}>{card}</div>
        : <span>Place here</span>}
    </div>
  </div>;
}

export function CardAltarButton({ className, ...props }: ComponentPropsWithoutRef<'button'>) {
  return <button {...props} type={props.type ?? 'button'}
    className={className ? 'placement-action-button ' + className : 'placement-action-button'}/>;
}
