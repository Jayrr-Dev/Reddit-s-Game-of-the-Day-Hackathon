import { useLayoutEffect, useRef, type RefObject } from 'react';
import { YULAEL_BOSS_ID } from '../../shared/game/angelknightYulael';
import { isAnchored, rowDepth } from '../../shared/game/battlefield';
import { prefersReducedMotion } from '../lib/motion';
import type { HeroUnit } from '../../shared/game/types';
import { isBoss } from '../content/heroLooks';
import { rowPerspective } from '../components/game/combat/rowPerspective';
import { chooseReliefOffsets, keepPlateAboveHud, laneReliefPoints, nameRelief, type FieldBox as Box } from '../../shared/game/fieldRelief';
import { HELD_CARD_ATTR } from './useCardDrag';

export const PLATE_UID_ATTR = 'data-plate-uid';
export const FLOATING_UID_ATTR = 'data-floating-uid';
export const HERO_LAYOUT_ATTR = 'data-hero-layout';
const GAP = 3;
const INTENT_HEAD_GAP = GAP + 14;
const HEALTH_GAP = 4;
const HEALTH_FLOOR_PADDING = 25;
const PLAYER_HUD_CLEARANCE = 6;
const FRONT_RELIEF_FORWARD_PX = 8;
const NAME_GAP = 1;
const HELD_CARD_CLEARANCE = 5;
const HELD_CARD_SCALE = 1.4;
const HELD_CARD_RISE = 34;
/**
 * LAYOUT TOLERANCE (px): how far a measure must move before the spacing
 * is solved again. The side-step gait bobs and tilts the sprites while
 * they walk, which nudges their boxes by a pixel or two every frame;
 * re-solving on that noise flipped the chosen spots back and forth, and
 * the heroes shook instead of settling.
 */
const RELAYOUT_TOLERANCE = 3;

/** True when any measure moved past RELAYOUT_TOLERANCE (or the set changed). */
const hasMoved = (previous: readonly number[], next: readonly number[]): boolean =>
  previous.length !== next.length ||
  next.some((value, i) => Math.abs(value - previous[i]!) > RELAYOUT_TOLERANCE);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Fit the raised card under HUD elements without moving the targets. */
function fitHeldCard(slot: HTMLElement, frame: DOMRect, sx: number, sy: number, obstacles: readonly Box[]) {
  const hand = slot.offsetParent?.getBoundingClientRect();
  if (!hand || !slot.offsetHeight) return;
  const x = (hand.left - frame.left) * sx + slot.offsetLeft;
  const bottom = (hand.top - frame.top) * sy + slot.offsetTop + slot.offsetHeight;
  const half = slot.offsetWidth * HELD_CARD_SCALE / 2;
  const limit = Math.max(0, ...obstacles.filter(box => x + half > box.left && x - half < box.left + box.width)
    .map(box => box.top + box.height + HELD_CARD_CLEARANCE));
  const room = bottom - limit;
  const scale = clamp(room / slot.offsetHeight, .75, HELD_CARD_SCALE);
  const rise = clamp(room - slot.offsetHeight * scale, 0, HELD_CARD_RISE);
  const nextScale = scale.toFixed(3);
  const nextRise = `${-Math.floor(rise)}px`;
  if (slot.style.getPropertyValue('--held-scale') !== nextScale) slot.style.setProperty('--held-scale', nextScale);
  if (slot.style.getPropertyValue('--held-rise') !== nextRise) slot.style.setProperty('--held-rise', nextRise);
}

type Placement = { shift: number; lift: number; labelOffset: number };
type PlacementMotion = Placement & { at: number };
type ReliefSolution = { roster: string; key: number[]; targets: Placement[] };

/**
 * REPOSITION WALK PACE: how heroes walk to a new spot when the field
 * re-spaces them. EASE_MS is the ease-out time constant (larger is a
 * softer approach); WALK_SPEED caps the pace in px per ms (0.18 = 180
 * px/s, a calm walk instead of a slide).
 */
const EASE_MS = 220;
const WALK_SPEED = 0.18;

/** Follow the layout target with an eased, speed-capped walk, not a CSS jump. */
const easeStep = (value: number, target: number, elapsed: number): number => {
  const delta = target - value;
  if (Math.abs(delta) <= .55) return target;
  const eased = delta * (1 - Math.exp(-elapsed / EASE_MS));
  return value + clamp(eased, -WALK_SPEED * elapsed, WALK_SPEED * elapsed);
};

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.left + a.width + GAP, b.left + b.width + GAP) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.top + a.height + GAP, b.top + b.height + GAP) - Math.max(a.top, b.top));

/** Fit the label vertically without shifting its hero off the chosen ground point. */
function fitPlate(natural: Box, placed: readonly Box[], figures: readonly Box[], frame: Box, head: number) {
  const yMax = Math.min(frame.top + frame.height, head - GAP) - natural.height;
  const obstacles = [...placed, ...figures];
  const ys = [natural.top, frame.top, yMax, ...obstacles.flatMap(box => [box.top - natural.height - GAP, box.top + box.height + GAP])];
  let best = natural;
  let bestCost = Infinity;
  for (const y of ys) {
    const top = clamp(y, frame.top, Math.max(frame.top, yMax));
    const box = { ...natural, top };
    const cost = obstacles.reduce((sum, other) => sum + overlap(box, other), 0);
    if (cost < bestCost || (cost === bestCost && Math.abs(top - natural.top) < Math.abs(best.top - natural.top))) {
      best = box;
      bestCost = cost;
    }
    if (!cost && top === natural.top) break;
  }
  return best;
}

/** Follow the models with separate head and feet anchors in one read/write pass. */
export const usePlateSpacing = (fieldRef: RefObject<HTMLElement | null>, heroes: readonly HeroUnit[], introPlaying: boolean, throttleReads = false) => {
  const placements = useRef(new WeakMap<HTMLElement, PlacementMotion>());
  const solved = useRef<ReliefSolution | null>(null);
  useLayoutEffect(() => {
    const motion = placements.current;
    const field = fieldRef.current;
    const table = field?.closest('.dueling-table');
    const layer = table?.querySelector<HTMLElement>('.hero-plate-layer');
    const header = table?.querySelector<HTMLElement>('.table-header');
    const console = table?.querySelector<HTMLElement>('.table-console');
    if (!field || !layer) return;
    // Plates are hidden during the cinematic. Re-layout must not steer a falling boss.
    if (introPlaying) {
      solved.current = null;
      field.querySelectorAll<HTMLElement>('[' + HERO_LAYOUT_ATTR + ']').forEach(layout => {
        layout.style.removeProperty('translate');
        layout.removeAttribute('data-spacing-walk');
        layout.removeAttribute('data-relief-position');
        motion.delete(layout);
      });
      return;
    }
    // Rear units have the least room above their heads. Place those rows first.
    const ordered = [...heroes].sort((a, b) => rowDepth(b.row) - rowDepth(a.row) || a.col - b.col || a.uid - b.uid);
    const findPlates = () => ordered.flatMap(unit => {
      const anchor = field.querySelector<HTMLElement>(`[${PLATE_UID_ATTR}="${unit.uid}"]`);
      const plate = layer.querySelector<HTMLElement>(`[${FLOATING_UID_ATTR}="${unit.uid}"]`);
      const intent = plate?.querySelector<HTMLElement>('.hero-plate-head');
      const health = plate?.querySelector<HTMLElement>('.hero-plate-health');
      const visual = anchor?.closest<HTMLElement>('[data-hero-visual-box]');
      const figure = anchor?.closest<HTMLElement>('.hero-flight');
      const layout = figure?.closest<HTMLElement>('[' + HERO_LAYOUT_ATTR + ']');
      const hitbox = figure?.closest<HTMLButtonElement>('button[data-hero-uid]');
      return visual && plate && intent && health && figure && layout && hitbox
        ? [{ visual, plate, intent, health, figure, layout, hitbox, unit }] : [];
    });
    let entries = findPlates();
    const position = (time = performance.now()) => {
      const bounds = layer.getBoundingClientRect();
      if (!bounds.width || !bounds.height || !entries.length) return;
      const sx = layer.clientWidth / bounds.width;
      const sy = layer.clientHeight / bounds.height;
      const top = Math.max(0, ((header?.getBoundingClientRect().bottom ?? bounds.top) - bounds.top) * sy) + GAP;
      const floor = Math.min(bounds.bottom, field.getBoundingClientRect().bottom,
        console?.getBoundingClientRect().top ?? bounds.bottom);
      const frame = { left: GAP, top, width: layer.clientWidth - GAP * 2, height: (floor - bounds.top) * sy - top - GAP };
      const stageBox = field.getBoundingClientRect();
      const platformTop = field.dataset.arenaGroundPlane === 'half'
        ? (stageBox.top + stageBox.height / 2 - bounds.top) * sy : undefined;
      const measures = entries.map(({visual, intent, health, figure, layout, hitbox, unit}) => {
        const { row } = unit;
        const body = visual.getBoundingClientRect();
        // Remove this hook's translation before reading the normal placement.
        const rowBox = layout.getBoundingClientRect();
        const scaleX = rowBox.width / layout.offsetWidth || 1;
        const scaleY = rowBox.height / layout.offsetHeight || 1;
        const [tx = 0, ty = 0] = layout.style.translate.split(' ').map(value => Number.parseFloat(value) || 0);
        const shift = tx * scaleX;
        const lift = ty * scaleY;
        // Placing labels from the visible art box avoids transparent padding.
        const center = (body.left + body.width / 2 - shift - bounds.left) * sx;
        const silhouette = {
          left: (body.left + body.width * .18 - shift - bounds.left) * sx,
          top: (body.top - lift - bounds.top) * sy,
          width: body.width * .64 * sx,
          height: body.height * sy,
        };
        const ground = { left: (rowBox.left - shift - bounds.left) * sx,
          top: (rowBox.top - lift - bounds.top) * sy, width: rowBox.width * sx, height: rowBox.height * sy };
        // The button's layout dimensions exclude the attack, aim and idle transforms of the sprite.
        const feet = { x: ground.left + (hitbox.offsetLeft + hitbox.offsetWidth / 2) * scaleX * sx,
          y: ground.top + (hitbox.offsetTop + hitbox.offsetHeight) * scaleY * sy };
        const bodyWidth = figure.offsetWidth * .84 * scaleX * sx;
        const bodyHeight = figure.offsetHeight * .86 * scaleY * sy;
        const bodyLane = { left: feet.x - bodyWidth / 2, top: feet.y - bodyHeight, width: bodyWidth, height: bodyHeight };
        const width = intent.offsetWidth;
        const height = intent.offsetHeight;
        const shownIntent = intent.getBoundingClientRect();
        const intentBox = { left: (shownIntent.left - bounds.left) * sx, top: (shownIntent.top - bounds.top) * sy, width, height };
        const name = intent.querySelector<HTMLElement>('.hero-plate-name');
        const naturalTop = silhouette.top - height - INTENT_HEAD_GAP;
        const natural = { width, height, left: center - width / 2, top: naturalTop };
        const healthY = (body.bottom - lift - bounds.top) * sy + HEALTH_GAP;
        const healthWidth = health.offsetWidth;
        const healthBox = { left: center - healthWidth / 2, top: healthY,
          width: healthWidth, height: health.offsetHeight };
        const minLift = platformTop !== undefined && hitbox.hasAttribute('data-ground-plane-actor')
          ? Math.min(0, platformTop - feet.y) : -Infinity;
        const relief = { body: bodyLane, health: healthBox, feet, row, movable: !isBoss(unit) && !isAnchored(unit) };
        return { width, silhouette, relief, ground, minLift, center, scaleX, scaleY, naturalTop, natural, healthY,
          intentBox, healthBox: { ...healthBox, left: healthBox.left + shift * sx, top: healthBox.top + lift * sy },
          nameWidth: name?.offsetWidth ?? 0, nameHeight: name?.offsetHeight ?? 0 };
      });
      // Only re-seat for a physical layout change. Intent labels and status
      // rows update independently; using their changing bounds as an
      // invalidation source can keep a unit walking between relief spots.
      const roster = entries.map(({ unit }) => [unit.uid, unit.row, unit.col].join(':')).join('|');
      const key = [frame.width, frame.height, top, ...measures.flatMap(({ relief, ground }) => [
        relief.feet.x, relief.feet.y,
        relief.body.width, relief.body.height, ground.width, ground.height,
      ])];
      let solution = solved.current;
      if (!solution || solution.roster !== roster || hasMoved(solution.key, key)) {
        const groundBottom = Math.max(...measures.map(({ground}) => ground.top + ground.height));
        const layoutFrame = { ...frame, height: groundBottom - frame.top };
        const offsets = chooseReliefOffsets(measures.map(({relief, natural, ground, minLift}) => {
          const { farBoundary: normalFar, boundary } = rowPerspective(relief.row);
          const farBoundary = ground.height > 0
            ? Math.max(normalFar, (relief.feet.y + minLift - ground.top) / ground.height) : normalFar;
          // Front-row relief can step sideways or back, but never into the player HUD.
          const near = relief.row === 'front' && ground.height > 0
            ? Math.max(farBoundary, Math.min(boundary, (relief.feet.y + FRONT_RELIEF_FORWARD_PX - ground.top) / ground.height))
            : Math.max(farBoundary, boundary);
          return { ...relief, plate: natural, spots: relief.movable
            ? laneReliefPoints(ground, farBoundary, near, relief.feet, relief.body, natural, layoutFrame, relief.health) : [] };
        }), layoutFrame);
        const placed: Box[] = [];
        const figures = measures.map(({silhouette}, i) => ({
          ...silhouette, left: silhouette.left + offsets[i]!.x, top: silhouette.top + offsets[i]!.y,
        }));
        const targets = measures.map(({ width, natural, naturalTop }, i) => {
          const { x: shift, y: lift } = offsets[i]!;
          if (!width || !natural.height) return { shift, lift, labelOffset: 0 };
          const aboveHead = naturalTop + lift;
          const intentFrame = { ...frame, top: Math.max(0, Math.min(frame.top, aboveHead)) };
          const box = fitPlate({ ...natural, left: natural.left + shift, top: aboveHead },
            placed, figures.filter((_, index) => index !== i), intentFrame, figures[i]!.top);
          placed.push(box);
          return { shift, lift, labelOffset: box.top - naturalTop - lift };
        });
        solution = { roster, key, targets };
        solved.current = solution;
      }
      const stableTargets = solution.targets;
      // The model and portaled plate use the same interpolated offset. The
      // base anchor still follows attacks and row transitions without lag.
      const reduced = prefersReducedMotion();
      const held = console?.querySelector<HTMLElement>(`[${HELD_CARD_ATTR}]`);
      const playerHud: Box[] = Array.from(console?.querySelectorAll('.table-player-health, .table-pips') ?? [], element => {
        const rect = element.getBoundingClientRect();
        return { left: (rect.left - bounds.left) * sx, top: (rect.top - bounds.top) * sy,
          width: rect.width * sx, height: rect.height * sy };
      }).filter(box => box.width > 0 && box.height > 0);
      const heldObstacles = held ? [...playerHud] : [];
      measures.forEach(({ center, scaleX, scaleY, minLift, naturalTop, healthY, nameHeight, nameWidth }, i) => {
        const { plate, layout, unit, intent } = entries[i]!;
        const target = stableTargets[i];
        if (!target) return;
        const prior = motion.get(layout);
        const dt = clamp(time - (prior?.at ?? time), 0, 34);
        const shift = prior && !reduced ? easeStep(prior.shift, target.shift, dt) : target.shift;
        const lift = Math.max(minLift, prior && !reduced ? easeStep(prior.lift, target.lift, dt) : target.lift);
        const labelOffset = prior && !reduced
          ? easeStep(prior.labelOffset, target.labelOffset, dt) : target.labelOffset;
        motion.set(layout, { shift, lift, labelOffset, at: time });
        const walking = !reduced && !!prior && (Math.hypot(shift - target.shift, lift - target.lift) > 4 || Math.hypot(shift - prior.shift, lift - prior.lift) > 1);
        if (layout.hasAttribute('data-spacing-walk') !== walking) layout.toggleAttribute('data-spacing-walk', walking);
        const relief = Math.hypot(target.shift, target.lift) > 0.5;
        if (layout.hasAttribute('data-relief-position') !== relief) layout.toggleAttribute('data-relief-position', relief);
        const translate = (shift / (sx * scaleX)).toFixed(3) + 'px ' + (lift / (sy * scaleY)).toFixed(3) + 'px';
        const x = center + shift;
        const left = x.toFixed(3) + 'px';
        // Keep the wider action strip on-screen without shifting Yulael herself or her HP.
        const intentWidth = measures[i]!.width;
        const horizontalRow = unit.heroId === YULAEL_BOSS_ID && !!intent.querySelector('[data-action-layout="row"]');
        const intentCenter = horizontalRow ? clamp(x, frame.left + intentWidth / 2, frame.left + frame.width - intentWidth / 2) : x;
        const intentShift = (intentCenter - x).toFixed(1) + 'px';
        // A selected name may rise over the arena header and top frame (Sam):
        // clamping it below the header pushed a far-row boss's name and
        // intent down over its own art. Only the layer's top edge limits it.
        const nameFloor = nameHeight ? GAP + nameHeight + NAME_GAP : 0;
        const intentTop = clamp(naturalTop + lift + Math.min(0, labelOffset), nameFloor, frame.top + frame.height);
        const intentY = intentTop.toFixed(3) + 'px';
        // The first pixel is transparent padding inside the intent button.
        // Still use the rest of its box when another chip displaces the name.
        const ownIntent = { ...measures[i]!.natural, top: intentTop + NAME_GAP,
          height: Math.max(0, measures[i]!.natural.height - NAME_GAP), left: intentCenter - intentWidth / 2 };
        const centeredNameLeft = intentCenter - nameWidth / 2;
        const nameLeft = clamp(centeredNameLeft, frame.left, frame.left + frame.width - nameWidth);
        const nudge = nameHeight ? nameRelief(
          { left: nameLeft, top: intentTop - nameHeight - NAME_GAP, width: nameWidth, height: nameHeight },
          [...measures.flatMap((other, j) => i === j ? [] : [other.intentBox, other.healthBox]), ownIntent],
          { ...frame, top: GAP, height: Math.max(intentTop, measures[i]!.silhouette.top + lift) - GAP }
        ) : { x: 0, y: 0 };
        const namePosition = `calc(-50% + ${(nudge.x + nameLeft - centeredNameLeft).toFixed(1)}px) ${nudge.y.toFixed(1)}px`;
        const health = measures[i]!.healthBox;
        const naturalHealth = { ...health, left: x - health.width / 2,
          top: Math.min(healthY + lift, frame.top + frame.height - Math.max(HEALTH_FLOOR_PADDING, health.height)) };
        const hpTop = keepPlateAboveHud(naturalHealth, playerHud, PLAYER_HUD_CLEARANCE);
        const hpY = hpTop.toFixed(3) + 'px';
        if (held) heldObstacles.push({ ...naturalHealth, top: hpTop });
        if (layout.style.translate !== translate) layout.style.translate = translate;
        if (plate.style.left !== left) plate.style.left = left;
        if (nameHeight && plate.style.getPropertyValue('--hero-name-position') !== namePosition) plate.style.setProperty('--hero-name-position', namePosition);
        if (unit.heroId === YULAEL_BOSS_ID && plate.style.getPropertyValue('--hero-intent-shift-x') !== intentShift)
          plate.style.setProperty('--hero-intent-shift-x', intentShift);
        if (plate.style.getPropertyValue('--hero-intent-y') !== intentY) plate.style.setProperty('--hero-intent-y', intentY);
        if (plate.style.getPropertyValue('--hero-hp-y') !== hpY) plate.style.setProperty('--hero-hp-y', hpY);
        if (plate.style.visibility !== 'visible') plate.style.visibility = 'visible';
      });
      if (held) fitHeldCard(held, bounds, sx, sy, heldObstacles);
    };
    // React inserts portal children in a second commit; the field can already have its final size.
    const mounted = new MutationObserver(() => { entries = findPlates(); position(); });
    mounted.observe(layer, { childList: true });
    position();
    let frameId = 0;
    // Let pointer and wide spell animations stay smooth without measuring
    // every nameplate on every frame. Combat state changes still reposition immediately.
    // Avoid forced synchronous geometry reads at full refresh rate. Immediate
    // React commits and newly portaled labels still position above.
    const layoutIntervalMs = throttleReads ? 40 : 30;
    let lastReadAt = 0;
    const follow = (time: number) => {
      if (time - lastReadAt >= layoutIntervalMs) {
        lastReadAt = time;
        position(time);
      }
      frameId = requestAnimationFrame(follow);
    };
    frameId = requestAnimationFrame(follow);
    return () => { mounted.disconnect(); cancelAnimationFrame(frameId); };
  }, [fieldRef, heroes, introPlaying, throttleReads]);
};
