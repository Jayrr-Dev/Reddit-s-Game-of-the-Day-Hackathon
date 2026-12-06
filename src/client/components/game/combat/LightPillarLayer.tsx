// LIGHT PILLAR LAYER
// Big Magic spells (3+ Energy) call down light: a magic circle opens on the
// ground under each target, then a pillar strikes it, one target at a time.
// An AoE spell opens one circle across the whole board and drops one laser.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { MagicElement } from '../../../../shared/game/types';
import { isPillarSpellHit, type HitPop } from '../../../hooks/useHitPops';
import { FIELD_ATTR, HERO_UID_ATTR } from '../../../hooks/useCardDrag';
import { PILLAR_MS, PILLAR_STRIKE_MS, pillarPaceOf, pillarStartOf, type LightPillarMode } from '../../../lib/lightPillar';
import { ELEMENT_LOOK } from '../../../content/visuals';
import { MagicCircle } from '../fx/MagicCircle';
import { channelColorOf, channelSigilScaleOf } from '../../../lib/channelHeat';
import { playSound } from '../../../lib/gameAudio';
import { shakeElement } from '../../../lib/screenShake';
import './light-pillar.css';

// --- TIMING ---
/** Each Channel turn drops the pillar's sounds this much lower. */
const DEEPER_PER_HEAT = .06;
/** The landing boom drops faster, so a full Channel lands with a much deeper blast. */
const BOOM_DEEPER_PER_HEAT = .11;
/** At +75% Channel (3 turns) or more, the strike flashes the screen and shakes it a little. */
const FLASH_MIN_HEAT = 3;
const FLASH_MS = 650;
const FLASH_SHAKE_SCALE = .8;
/** Default arcane tone: the blue-white of the reference art. */
const ARCANE_TONE = '#5fb6ff';

// --- TYPES ---
type Pillar = {
  key: string;
  /** Ground point the pillar lands on, in layer px. */
  at: { x: number; y: number };
  /** Circle width in layer px. */
  width: number;
  delay: number;
  area: boolean;
  /** This pillar's full length in ms (longer for a hotter Channel). */
  ms: number;
  /** Where its circle sits on the ground plane under the heroes (plane px), when that plane exists. */
  groundAt?: { x: number; y: number };
};

/** The ground plane under the hero rows: circles draw there so they never cover a unit. */
const GROUND_PLANE_SELECTOR = '[data-heaven-seal-plane]';

// --- HELPERS ---

/** Where a hero stands: the bottom centre of its figure, else under its hit point. */
const groundOf = (arena: Element, pop: HitPop, field: DOMRect) => {
  const figure = arena.parentElement?.querySelector(`[${HERO_UID_ATTR}="${pop.uid}"] .hero-flight`)?.getBoundingClientRect();
  if (figure?.width) return { x: figure.left + figure.width / 2 - field.left, y: figure.bottom - figure.height * .06 - field.top, width: figure.width * 1.15 };
  return { x: pop.point.x - field.left, y: pop.point.y - field.top + 40, width: 110 };
};

/** Where the board-wide circle sits on the field when no enemy figure is measurable. */
const BOARD_FALLBACK_DEPTH = .78;

/**
 * One board-wide circle centred on the enemy formation: halfway between the
 * nearest and farthest feet, so it covers every lane instead of sitting a lane back.
 */
const boardOf = (arena: Element, field: DOMRect) => {
  const board = arena.parentElement?.querySelector(`[${FIELD_ATTR}]`)?.getBoundingClientRect() ?? field;
  const feet = [...(arena.parentElement?.querySelectorAll(`[${HERO_UID_ATTR}] .hero-flight`) ?? [])]
    .map(figure => figure.getBoundingClientRect()).filter(box => box.width > 0).map(box => box.bottom);
  const y = feet.length ? (Math.min(...feet) + Math.max(...feet)) / 2 : board.top + board.height * BOARD_FALLBACK_DEPTH;
  return { x: board.left + board.width / 2 - field.left, y: y - field.top, width: board.width * .96 };
};

// --- SUBCOMPONENTS ---
/** What a pillar draws flat on the ground: its magic circle, the light pool and the boom ring. */
const PillarGround = ({ pillar }: { pillar: Pick<Pillar, 'area'> }) => (
  <>
    <div className="light-pillar-circle">
      <MagicCircle complexity={pillar.area ? 'complex' : 'large'} seed={pillar.area ? 11 : 7} color="var(--pillar-tone)" placement="ground" spinSpeed={2.4} />
    </div>
    <div className="light-pillar-pool" />
    <div className="light-pillar-boom" />
  </>
);

// --- COMPONENT ---
/** Watches new Magic hits and calls down the light for the spell that dealt them. */
export const LightPillarLayer = ({ pops, mode, element, channelHeat }: {
  pops: readonly HitPop[]; mode: LightPillarMode | undefined; element?: MagicElement | undefined;
  /** Turns a Channel spell charged: takes the seal's colour, plays slower and deeper. */
  channelHeat?: number | undefined;
}) => {
  const layer = useRef<HTMLDivElement>(null);
  const seen = useRef(new Set<number>());
  const timers = useRef<number[]>([]);
  // An AoE laser is one event: later hits of the same spell don't start another.
  const areaUntil = useRef(0);
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [flashes, setFlashes] = useState<number[]>([]);
  const [groundPlane, setGroundPlane] = useState<Element | null>(null);

  // NEW HITS -> PILLARS
  useLayoutEffect(() => {
    const fresh = pops.filter(pop => isPillarSpellHit(pop) && !seen.current.has(pop.id));
    fresh.forEach(pop => seen.current.add(pop.id));
    const arena = layer.current;
    if (!mode || !fresh.length || !arena) return;
    if (mode === 'area' && performance.now() < areaUntil.current) return;
    const field = arena.getBoundingClientRect();
    // CHANNEL PACE: a hotter Channel stretches every beat and lowers every sound.
    const heat = channelHeat ?? 0;
    const pace = pillarPaceOf(channelHeat);
    const pitch = 1 - heat * DEEPER_PER_HEAT;
    const boomPitch = 1 - heat * BOOM_DEEPER_PER_HEAT;
    const ms = PILLAR_MS * pace;
    const size = channelHeat === undefined ? 1 : channelSigilScaleOf(heat);
    // One pillar per target, in the order the hits arrived.
    const targets = [...new Map(fresh.map(pop => [pop.uid, pop])).values()];
    const measured: Pillar[] = mode === 'area'
      ? [{ key: 'area-' + fresh[0]!.id, ...placed(boardOf(arena, field), size), delay: 0, area: true, ms }]
      : targets.map((pop, i) => ({ key: 'pillar-' + pop.id, ...placed(groundOf(arena, pop, field), size), delay: pillarStartOf(i, mode, channelHeat), area: false, ms }));
    // GROUND PLANE: the same spot, measured from the plane under the hero rows.
    const plane = groundPlaneOf(arena);
    const ground = plane?.getBoundingClientRect();
    const next = ground ? measured.map(pillar => ({ ...pillar, groundAt: { x: pillar.at.x + field.left - ground.left, y: pillar.at.y + field.top - ground.top } })) : measured;
    setGroundPlane(plane ?? null);
    if (mode === 'area') areaUntil.current = performance.now() + ms;
    setPillars(previous => [...previous, ...next]);
    // SOUND: a deep circle hum as each circle opens, your bomb blast as its laser lands.
    if (!arena.closest('[inert]')) for (const pillar of next) {
      timers.current.push(window.setTimeout(() => playSound('mikhaelSealReveal', (pillar.area ? .62 : .72) * pitch, .8), pillar.delay));
      timers.current.push(window.setTimeout(() => playSound('barrelExplosion', (pillar.area ? .85 : 1) * boomPitch, pillar.area ? 1 : .85), pillar.delay + PILLAR_STRIKE_MS * pace));
    }
    // BIG CHANNEL: a light flash and a small shake as each laser lands.
    if (heat >= FLASH_MIN_HEAT) for (const pillar of next) {
      timers.current.push(window.setTimeout(() => {
        const flash = performance.now();
        setFlashes(previous => [...previous, flash]);
        if (!arena.closest('[inert]')) shakeElement(arena.parentElement, FLASH_SHAKE_SCALE);
        timers.current.push(window.setTimeout(() => setFlashes(previous => previous.filter(other => other !== flash)), FLASH_MS));
      }, pillar.delay + PILLAR_STRIKE_MS * pace));
    }
    const lifetime = ms + Math.max(...next.map(pillar => pillar.delay));
    timers.current.push(window.setTimeout(() => setPillars(previous => previous.filter(pillar => !next.some(done => done.key === pillar.key))), lifetime));
  }, [pops, mode, channelHeat]);

  // UNMOUNT -> CLEAR TIMERS
  useEffect(() => () => timers.current.forEach(timer => window.clearTimeout(timer)), []);

  const tone = channelHeat !== undefined ? channelColorOf(channelHeat) : element ? ELEMENT_LOOK[element].energy : ARCANE_TONE;
  return (
    <div ref={layer} className="light-pillar-layer" aria-hidden="true" style={{ '--pillar-tone': tone } as CSSProperties}>
      {pillars.map(pillar => (
        <div key={pillar.key} className="light-pillar" data-area={pillar.area || undefined}
          style={{ left: pillar.at.x, top: pillar.at.y, '--pillar-width': pillar.width + 'px', '--pillar-height': pillar.at.y + 'px', '--pillar-delay': pillar.delay + 'ms', '--pillar-ms': pillar.ms + 'ms' } as CSSProperties}>
          {!(groundPlane && pillar.groundAt) && <PillarGround pillar={pillar} />}
          <div className="light-pillar-beam" />
          <div className="light-pillar-rays" />
          <div className="light-pillar-sparks">{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <i key={i} style={{ '--spark': i } as CSSProperties} />)}</div>
        </div>
      ))}
      {/* GROUND UNDER THE UNITS: circle, pool and boom draw on the ground plane, behind every hero row; the beam stays on top. */}
      {groundPlane && createPortal(<div className="light-pillar-ground" style={{ '--pillar-tone': tone } as CSSProperties}>
        {pillars.filter(pillar => pillar.groundAt).map(pillar => <div key={pillar.key} className="light-pillar" data-area={pillar.area || undefined}
          style={{ left: pillar.groundAt!.x, top: pillar.groundAt!.y, '--pillar-width': pillar.width + 'px', '--pillar-delay': pillar.delay + 'ms', '--pillar-ms': pillar.ms + 'ms' } as CSSProperties}>
          <PillarGround pillar={pillar} />
        </div>)}
      </div>, groundPlane)}
      {flashes.map(flash => <div key={flash} className="light-pillar-flash" style={{ '--flash-ms': FLASH_MS + 'ms' } as CSSProperties} />)}
    </div>
  );
};

/** The plane under the hero rows, beside this layer in the combat table. */
const groundPlaneOf = (arena: Element) => arena.closest('.dueling-table')?.querySelector(GROUND_PLANE_SELECTOR) ?? null;

/** Ground point and circle width, split out of a measured spot. */
const placed = ({ x, y, width }: { x: number; y: number; width: number }, size = 1) => ({ at: { x, y }, width: width * size });
