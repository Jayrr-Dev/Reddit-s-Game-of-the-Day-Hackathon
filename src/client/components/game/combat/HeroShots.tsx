// ===================================================================
// HERO SHOTS
// When an archer looses, its arrow leaves the bow (see HeroFigure,
// which hides the arrow at the release) and flies across the screen
// at the middle of the screen (you see it through the villain's eyes;
// see PovImpact), each a little off centre. Drawn in viewport pixels on a fixed,
// click-through layer, so it can cross from the battlefield into the
// bottom band.
// TIMING: each shot is laid out when the hero's move starts and waits
// SHOT_RELEASE_MS (the release point in the draw) before it flies.
// ===================================================================

import { useEffect, useRef, useState } from 'react';
import { RIO_TWIN_LIGHTNING, RIO_TWIN_SKIES } from '../../../../shared/game/rioAir';
import { DWARF_CANNON_PELLETS } from '../../../../shared/game/regionUnits';
import type { FieldHit } from '../../../../shared/game/fieldObjects';
import type { MagicElement } from '../../../../shared/game/types';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { spread } from '../../../lib/seeded';
import { enemyShotArt, type EnemyProjectileLook } from '../../../lib/enemyProjectileArt';
import { HERO_SHOT_RELEASE_MS as SHOT_RELEASE_MS, HERO_SHOT_FLIGHT_MS as SHOT_FLIGHT_MS } from '../../../hooks/useHeroTurn';
import { POV_ANCHOR_ATTR } from './PovImpact';
import { Projectile, type ProjectileFlight, type ProjectileKind } from './Projectile';

// --- TYPES ---
type Shot = { id: number; from: Point; to: Point; kind: Exclude<ProjectileKind, 'fireball' | 'demonArrow'>; element?: MagicElement; enemyLook?: EnemyProjectileLook; frontOnRelease: boolean };

/** A hero's shot as a projectile: an arrow, loosed at the release. */
const asFlight = (shot: Shot): ProjectileFlight => ({
  ...shot,
  delayMs: SHOT_RELEASE_MS,
});

// --- HELPERS ---
/** The middle of an element's box on screen, or null if it is gone. */
const centreOf = (element: Element | null): Point | null => {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/** How far (px) a shot lands from the screen's middle, at most. */
const AIM_SCATTER_PX = 60;

/**
 * Where a hero's shot starts (its arrow on the string) and lands: the
 * middle of the screen, nudged by the shot's seed so a volley spreads.
 */
const shotPath = (
  uid: number,
  seed: number,
  kind: Shot['kind'],
  look: EnemyProjectileLook | undefined,
  intercepted?: FieldHit
): Pick<Shot, 'from' | 'to' | 'frontOnRelease'> | null => {
  const hero = document.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
  const spriteBow = kind === 'arrow' ? hero?.querySelector('[data-archer-arrow-origin]') : null;
  const muzzle = kind === 'cannonball' || kind === 'grapeshot' ? hero?.querySelector('[data-dwarf-cannon-muzzle]') : null;
  const origin = spriteBow ?? muzzle ?? hero?.querySelector(kind === 'spear' ? '[data-mikhael-spear-origin]'
    : kind === 'lightning' ? '[data-fulgur-cast-origin]' : '.hero-arrow');
  const rect = hero?.getBoundingClientRect();
  const siegeMouth = look === 'thornpod' || look === 'dragonFlame' || look === 'iceBoulder' || look === 'hymnRing' || look === 'starBeam' || look === 'solarLance' || look === 'judgmentSpear';
  const from = siegeMouth && rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height * .43 }
    : centreOf(origin ?? null) ?? centreOf(hero);
  const barrier = intercepted && (document.querySelector(`[data-field-unit="${intercepted.uid}"] img`) ??
    document.querySelector(`[data-melt-slot="${intercepted.slot}"]`));
  const centre = centreOf(barrier || null) ?? centreOf(document.querySelector(`[${POV_ANCHOR_ATTR}]`));
  if (!from || !centre) return null;
  if (barrier) return { from, to: centre, frontOnRelease: !!spriteBow };
  const to = {
    x: centre.x + spread(seed, 1) * (kind === 'lightning' ? 10 : AIM_SCATTER_PX),
    y: centre.y + spread(seed, 2) * (kind === 'lightning' ? 10 : AIM_SCATTER_PX),
  };
  return { from, to, frontOnRelease: !!spriteBow };
};

// --- HOOKS ---
/**
 * The arrows in flight. A shot starts when a hero begins a Range move
 * (each move fires once, even while it stays in the acting list) and
 * removes itself after it lands.
 */
const useShots = (acting: ReadonlyMap<number, HeroAction>, fieldHits?: readonly FieldHit[]): Shot[] => {
  const [shots, setShots] = useState<Shot[]>([]);
  const shootingRef = useRef(new Map<number, number>());
  const nextIdRef = useRef(0);

  // NEW RANGE MOVES -> NEW SHOTS
  useEffect(() => {
    const shooting = new Map<number, { kind: Shot['kind']; look?: EnemyProjectileLook; count: number }>();
    for (const [uid, action] of acting) {
      if (action.isCharging || (action.style !== 'range' && action.style !== 'magic')) continue;
      if (action.heroId === 'grandGriffon' && (action.moveName === RIO_TWIN_SKIES || action.moveName === RIO_TWIN_LIGHTNING || action.rioThundercry)) continue;
      const hero = document.querySelector('[' + HERO_UID_ATTR + '="' + uid + '"]');
      const art = enemyShotArt(action.heroId, action.style, action.moveName, !!hero?.querySelector('[data-mikhael-spear-origin]'));
      if (art) {
        const singleStream = art.look === 'dragonFlame';
        const count = art.kind === 'grapeshot' ? DWARF_CANNON_PELLETS : singleStream ? 1 : Math.min(5, Math.max(1, action.attackHits ?? 1));
        shooting.set(uid, { ...art, count });
      } else if (hero?.querySelector('[data-fulgur-cast-origin]')) {
        shooting.set(uid, { kind: 'lightning', count: 1 });
      } else if (hero?.querySelector('[data-regional-sprite]')) {
        shooting.set(uid, { kind: 'bolt', count: 1 });
      }
    }
    const fresh = [...shooting]
      .filter(([uid]) => shootingRef.current.get(uid) !== (acting.get(uid)?.playbackBeat ?? -1))
      .flatMap<Shot>(([uid, { kind, look, count }]) => {
        const id = nextIdRef.current++;
        const intercept = fieldHits?.find(hit => hit.impact?.kind === 'enemy' && hit.impact.shooterUid === uid);
        const path = shotPath(uid, id, kind, look, intercept);
        const element = acting.get(uid)?.element;
        if (!path) return [];
        const art = { kind, ...(look && { enemyLook: look }), ...(element && { element }) };
        if (count === 1) return [{ id, ...art, ...path }];
        return Array.from({ length: count }, (_, index) => {
          const fan = index - (count - 1) / 2;
          const spacing = intercept ? 6 : kind === 'grapeshot' ? 42 : 24;
          return { ...path, ...art, id: index === 0 ? id : nextIdRef.current++,
            to: { x: path.to.x + fan * spacing, y: path.to.y + spread(id + index, 3) * 14 } };
        });
      });
    shootingRef.current = new Map(Array.from(shooting.keys(), uid => [uid, acting.get(uid)?.playbackBeat ?? -1]));
    if (fresh.length === 0) return;
    setShots((current) => [...current, ...fresh]);
    const ids = fresh.map((shot) => shot.id);
    // No cleanup on purpose: a newer shot must not cancel this removal.
    window.setTimeout(
      () => setShots((current) => current.filter((s) => !ids.includes(s.id))),
      SHOT_RELEASE_MS + SHOT_FLIGHT_MS + 50
    );
  }, [acting, fieldHits]);

  return shots;
};

// --- COMPONENT ---
/** Renders every arrow in flight from its archer to the villain. */
export const HeroShots = ({
  acting, fieldHits,
}: {
  acting: ReadonlyMap<number, HeroAction>;
  fieldHits?: readonly FieldHit[] | undefined;
}) => {
  const shots = useShots(acting, fieldHits);
  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      {shots.map((shot) => (
        <Projectile key={shot.id} flight={asFlight(shot)} />
      ))}
    </div>
  );
};
