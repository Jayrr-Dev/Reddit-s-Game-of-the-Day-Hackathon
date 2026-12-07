import type { ReactNode } from 'react';
import type { SinCurioScene } from '../../../shared/game/sinCurios';
import { SIN_SHOP_PLAQUES } from '../../content/sinShopPlaques';
import { FantasyOrnament } from '../ui/FantasyOrnament';

// --- SIN SHOP PLAQUE ---
/**
 * The Sin's name plate in the corner of its shop: the shared fantasy-float metal frame,
 * tinted by the Sin's accent colour (set in sinShops.css), with the stock and a motto.
 */
export function SinShopPlaque({ merchant, title, headingId, roaming, children }: {
  merchant: Exclude<SinCurioScene, 'wrath'>; title: string; headingId: string; roaming?: boolean | undefined;
  /** Extra rows under the motto, such as the Gold balance. */
  children?: ReactNode;
}) {
  const { wares, motto } = SIN_SHOP_PLAQUES[merchant];
  return <header className="metatron-shop-heading sin-shop-header sin-shop-plaque fantasy-float" data-sin={merchant}>
    <FantasyOrnament/>
    <p className="sin-shop-plaque-kicker">{roaming ? 'Roadside encounter' : 'Shop'}</p>
    <h2 id={headingId} className="sin-shop-plaque-title">{title}</h2>
    <p className="sin-shop-plaque-wares">{wares}</p>
    <span className="sin-shop-plaque-rule" aria-hidden="true"><i/></span>
    <p className="sin-shop-plaque-motto">“{motto}”</p>
    {children}
  </header>;
}
