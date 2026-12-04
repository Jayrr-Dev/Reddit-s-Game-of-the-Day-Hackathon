// SELF CHANNEL SEAL
// A Channel spell cast on yourself (Arcane Shell's Guard) opens the same heat-tinted
// magic circle under the villain that attack Channels open under their targets.
import { useState, type CSSProperties } from 'react';
import { VILLAIN_ANCHOR_ATTR } from '../../../hooks/useCardDrag';
import { channelColorOf, channelSigilScaleOf } from '../../../lib/channelHeat';
import { MagicCircle } from '../fx/MagicCircle';
import './self-channel-seal.css';

/** How much wider than the portrait the circle draws at its base size. */
const PORTRAIT_SPREAD = 2.4;

/** Opens over the portrait for `ms`, spinning faster and redder the longer the spell channeled. */
export function SelfChannelSeal({ heat, ms, onDone }: { heat: number; ms: number; onDone: () => void }) {
  // MEASURE ONCE: the portrait sits in the bottom band, outside the field, so place the circle by its screen box.
  const [box] = useState(() => document.querySelector(`[${VILLAIN_ANCHOR_ATTR}]`)?.getBoundingClientRect());
  if (!box?.width) return null;
  const size = box.width * PORTRAIT_SPREAD * channelSigilScaleOf(heat);
  const style = {
    left: box.left + box.width / 2, top: box.top + box.height * .82,
    width: size, animationDuration: ms + 'ms',
  } as CSSProperties;
  return <div className="self-channel-seal" style={style} aria-hidden="true" onAnimationEnd={event => { if (event.target === event.currentTarget) onDone(); }}>
    <MagicCircle complexity={heat >= 3 ? 'complex' : 'large'} seed={5} color={channelColorOf(heat)} placement="ground" spinSpeed={1 + heat * .5} />
  </div>;
}
