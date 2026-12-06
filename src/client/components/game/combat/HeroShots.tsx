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
import { DWARF_CANNON_GRAPESHOT, DWARF_CANNON_PELLETS } from '../../../../shared/game/regionUnits';
import type { FieldHit } from '../../../../shared/game/fieldObjects';
import type { MagicElement } from '../../../../shared/game/types';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { spread } from '../../../lib/seeded';
import { HERO_SHOT_RELEASE_MS as SHOT_RELEASE_MS, HERO_SHOT_FLIGHT_MS as SHOT_FLIGHT_MS } from '../../../hooks/useHeroTurn';
import { POV_ANCHOR_ATTR } from './PovImpact';
import { Projectile, type ProjectileFlight, type ProjectileKind } from './Projectile';

// --- TYPES ---
type Shot = { id: number; from: Point; to: Point; kind: Exclude<ProjectileKind, 'fireball' | 'demonArrow'>; element?: MagicElement; frontOnRelease: boolean };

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
  intercepted?: FieldHit
): Pick<Shot, 'from' | 'to' | 'frontOnRelease'> | null => {
  const hero = document.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
  const spriteBow = kind === 'arrow' ? hero?.querySelector('[data-archer-arrow-origin]') : null;
  const muzzle = kind === 'cannonball' || kind === 'grapeshot' ? hero?.querySelector('[data-dwarf-cannon-muzzle]') : null;
  const origin = spriteBow ?? muzzle ?? hero?.querySelector(kind === 'spear' ? '[data-mikhael-spear-origin]'
    : kind === 'lightning' ? '[data-fulgur-cast-origin]' : '.hero-arrow');
  const from = centreOf(origin ?? null) ?? centreOf(hero);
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
  const shootingRef = useRef(new Set<number>());
  const nextIdRef = useRef(0);

  // NEW RANGE MOVES -> NEW SHOTS
  useEffect(() => {
    const shooting = new Map<number, Shot['kind']>();
    for (const [uid, action] of acting) {

      const regional = document.querySelector<HTMLElement>('[' + HERO_UID_ATTR + '="' + uid + '"] [data-regional-sprite]');
      if (action.style === 'range') {
        const spear = document.querySelector('[' + HERO_UID_ATTR + '="' + uid + '"] [data-mikhael-spear-origin]');
        const weapon = regional?.dataset.regionalWeapon;
        if (regional?.dataset.regionalSprite === 'dwarfCannon') {
          shooting.set(uid, action.moveName === DWARF_CANNON_GRAPESHOT ? 'grapeshot' : 'cannonball');
        } else shooting.set(uid, spear ? 'spear' : weapon === 'crossbow' ? 'quarrel' : weapon === 'gun' ? 'musket' : weapon === 'thrown' ? 'throw' : 'arrow');
      }
      else if (action.style === 'magic' &&
        document.querySelector('[' + HERO_UID_ATTR + '="' + uid + '"] [data-fulgur-cast-origin]')) {
        shooting.set(uid, 'lightning');
      } else if (action.style === 'magic' && regional && !action.isCharging) {
        shooting.set(uid, 'bolt');
      }
    }
    const fresh = [...shooting]
      .filter(([uid]) => !shootingRef.current.has(uid))
      .flatMap<Shot>(([uid, kind]) => {
        const id = nextIdRef.current++;
        const intercept = fieldHits?.find(hit => hit.impact?.kind === 'enemy' && hit.impact.shooterUid === uid);
        const path = shotPath(uid, id, kind, intercept);
        const element = acting.get(uid)?.element;
        if (!path) return [];
        if (kind !== 'grapeshot') return [{ id, kind, ...(element && { element }), ...path }];
        return Array.from({ length: DWARF_CANNON_PELLETS }, (_, pellet) => {
          const fan = pellet - (DWARF_CANNON_PELLETS - 1) / 2;
          return { ...path, id: pellet === 0 ? id : nextIdRef.current++, kind,
            to: { x: path.to.x + fan * (intercept ? 8 : 42), y: path.to.y + spread(id + pellet, 3) * 14 } };
        });
      });
    shootingRef.current = new Set(shooting.keys());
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
