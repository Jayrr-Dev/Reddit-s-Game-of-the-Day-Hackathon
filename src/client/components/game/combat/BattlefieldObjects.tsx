import { KuromoriSummonFigure } from './KuromoriSummonFigure';
import { StorySummonFigure } from './StorySummonFigure';
import { hasStorySummonMotion, storySummonMotionOf } from './storySummonMotion';
import { eventSummonImage } from '../../../content/eventSummonArt';
import './storySummon.css';
import { eventSummonArt, fieldTriggeredGuard, isChapelSentinel } from '../../../../shared/game/fieldObjects';
import { bombArtOf } from '../../../content/bombArt';
import { placedBombOf } from '../../../../shared/game/bombCards';
import { equipmentValue } from '../../../../shared/game/equipmentCatalog';
import cryobombImage from '../../../assets/table/cryobomb.svg';
import { CRYOBOMB_WINDUP_MS } from '../../../lib/cryobombMotion';
import { MagicCircle } from '../fx/MagicCircle';
import { IceBennyFigure, IceGolemFigure } from './IceGolemFigure';
import { GOLEM_STEP_MS, GOLEM_WINDUP_MS } from '../../../hooks/useHeroTurn';
import type { AimState } from '../../../hooks/useCombatControls';
import { HERO_ROW_ATTR, HERO_UID_ATTR } from '../../../hooks/useCardDrag';
import type { Combatant, HeroRow } from '../../../../shared/game/types';
import { useEffect, useId, useRef, useState } from 'react';
import { elementalStacks } from '../../../../shared/game/combatant';
import { FIELD_OBJECTS, FIELD_SLOTS, cryobombBlastBands, fieldBurstId, fieldObjectDamage, fieldFrostOnHit, frostSummonUsesMagic, fieldSlotOf, isFrostSummon, isIceGolem, isTrap, summonTriggerCapacity, trapPayload, type FieldExplosion, type FieldHit, type FieldObject, type TrapFx } from '../../../../shared/game/fieldObjects';
import iceBeaconImage from '../../../assets/table/ice-beacon.svg';
import iceWardImage from '../../../assets/table/ice-ward.svg';
import iceWallImage from '../../../assets/table/ice-wall.svg';
import matchboxImage from '../../../assets/table/matchbox.svg';
import barrelImage from '../../../assets/table/exploding-barrel.svg';
import { getCard } from '../../../../shared/game/cards';
import { rowLabel } from '../../../../shared/game/describe';
import { activeRows } from '../../../../shared/game/battlefield';
import { BATTLEFIELD_COLUMNS } from '../../../../shared/game/rules';
import { rowDistanceScale, rowFormationSpan, rowGroundBottom } from './rowPerspective';
import { EnemyStatusTile } from '../StatusRow';
import { EnemyHealthShield } from './EnemyHealthShield';
import { Chip } from '../../ui/Chip';
import { Glyph } from '../../ui/Glyph';
import { Tooltip } from '../../ui/Tooltip';
import { cssVars } from '../../../lib/cssVars';
import { playCombatImpact, playKnockbackImpact, playSound } from '../../../lib/gameAudio';
import './battlefield-objects.css';

const BLAST_MS = 1050;
const EMPTY_OBJECTS: readonly FieldObject[] = [];
const EMPTY_EXPLOSIONS: readonly FieldExplosion[] = [];
const EMPTY_HITS: readonly FieldHit[] = [];
const FIELD_HIT_POP_MS = 1100;
const GOLEM_TRAIL_MS = 1400;
const TRAIL_MARKS = [0, .18, .36, .54, .72] as const;
type FrostTrail = { id: number; from: number; to: number };
const FIELD_HIT_STAGGER_MS = 90;
const hitId = (event: FieldHit) => event.id;
const playRemovalSound = (event: FieldExplosion) => {
  if (event.kind === 'trap') {
    playSound('barrelExplosion', event.trapFx === 'fire' ? .93 : 1.15, event.trapFx === 'fire' ? .94 : .82);
  }
  else if (event.kind === 'matchbox') playSound('burnTickA', .94, .75);
  else if (event.kind === 'cryobomb') {
    playSound('magicIceHit', .91, .92);
    playSound('barrelExplosion', 1.07, .65);
  } else if ((event.kind === 'iceWard' || event.kind === 'iceWardPulse')) playSound('guardSet', 1, .82);
  else if (event.kind) playSound('magicIceHit', .94, event.kind === 'iceGolem' ? .9 : .63);
  else playSound('barrelExplosion', 1, .9);
};

/** Use the original attack's contact sound, not a menu click. */
function playFieldHitSound({ impact }: FieldHit) {
  if (impact?.kind === 'turnEnd') { playSound('runeClick', 1.12, .7); return; }
  if (impact?.kind === 'knockback') { playKnockbackImpact(); return; }
  if (impact?.kind === 'card') {
    const card = getCard(impact.cardId);
    const heavy = card.effects.some(effect => effect.kind === 'damage' && effect.amount >= 12);
    const light = card.effects.some(effect => effect.kind === 'damage' && effect.amount <= 4);
    playCombatImpact(card.type, card.element, card.edge, .92, heavy, light);
    return;
  }
  playCombatImpact(impact?.type ?? 'melee', undefined, impact?.edge, .92);
}

// --- EFFECTS ---
/** Replay a field event only once across the playback and its committed state. */
function useFieldEffects<Event>(events: readonly Event[], key: (event: Event) => string | number, sound: (event: Event) => void, lifetime: number | ((event: Event) => number), gap = 0) {
  const seen = useRef(new Set(events.map(key)));
  const [active, setActive] = useState<readonly Event[]>([]);
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const later = (run: () => void, ms: number) => {
      const timer = window.setTimeout(() => { timers.current.delete(timer); run(); }, ms);
      timers.current.add(timer);
    };
    let delay = 0;
    for (const event of events) {
      const id = key(event);
      if (seen.current.has(id)) continue;
      seen.current.add(id);
      const show = () => {
        sound(event);
        setActive(previous => [...previous, event]);
        later(() => setActive(previous => previous.filter(item => key(item) !== id)), typeof lifetime === 'number' ? lifetime : lifetime(event));
      };
      if (delay > 0) later(show, delay);
      else show();
      delay += gap;
    }
  }, [events, key, sound, lifetime, gap]);
  useEffect(() => () => { for (const timer of timers.current) window.clearTimeout(timer); }, []);
  return active;
}

/** A low-poly fire flash, pressure ring, smoke and barrel splinters. */
export function BarrelBlast({ uid }: { uid: number }) {
  return (
    <span className="barrel-blast" data-barrel-explosion={uid} aria-hidden="true">
      <span className="barrel-blast-ring" />
      <span className="barrel-blast-fire" />
      <span className="barrel-blast-smoke" />
      <i /><i /><i /><i /><i /><i />
    </span>
  );
}

/** Show armed ground traps and their remaining charges without putting a target over the enemy. */
function TrapMarker({ object, row, aim, onTarget, onDisarm, player }: {
  object: FieldObject; row: HeroRow; aim: AimState; onTarget: () => void; onDisarm?: (() => void) | undefined; player?: Combatant | undefined;
}) {
  const trap = trapPayload(object.kind, player);
  if (!trap) return null;
  const name = FIELD_OBJECTS[object.kind].name;
  const action = trap.pin ? 'Pins the enemy for **' + trap.pin + ' turns**. It can still attack.'
    : 'Deals **' + trap.damage + ' damage**' + (trap.burn ? ' and applies **Burn ' + trap.burn + '**.' : '.');
  const description = 'Triggers when a grounded enemy enters this tile.\n' + action + '\n**' + object.hitsRemaining
    + ' charge' + (object.hitsRemaining === 1 ? '' : 's') + ' remaining.**';
  const aiming = aim === 'legal' || aim === 'locked';
  const marker = <button type="button" aria-label={(aiming ? 'Target ' : 'Inspect ') + name}
    onClick={aiming ? onTarget : undefined} {...{ [HERO_UID_ATTR]: object.uid, [HERO_ROW_ATTR]: row }}>
    <svg viewBox="0 0 56 24" aria-hidden="true" data-hero-visual-box="">
      <path className="trap-base" d="m4 14 10-7h28l10 7-9 7H13Z" />
      <path className="trap-trim" d="m5 14 10-5h26l10 5-9 5H14Z" />
      {trap.fx === 'fire' ? <path className="trap-point" d="M28 4l6 8-6 5-6-5Z" />
        : trap.fx === 'snare' ? <path className="trap-point" d="m14 11 8 4 6-5 6 5 8-4-6 7-8-3-8 3Z" />
        : <path className="trap-point" d="m14 16 6-9 4 9h-4l8-12 7 13h-3l7-9 5 8Z" />}
    </svg>
    <b aria-hidden="true">{object.hitsRemaining}</b>
  </button>;
  return <span className="field-trap-marker" data-armed-trap={object.kind} data-trap-aim={aiming || undefined}>
    {aiming ? marker : <Tooltip opensOn="click" content={{ title: name, description,
      action: onDisarm ? { label: 'Disarm', onSelect: onDisarm } : undefined }}>{marker}</Tooltip>}
  </span>;
}

/** A short, tile-anchored burst with separate spike and fire silhouettes. */
function TrapBurst({ effect }: { effect: TrapFx }) {
  return <span className="field-trap-burst" data-trap-trigger={effect} aria-hidden="true">
    <span className="trap-burst-ring" />
    <span className="trap-burst-haze" />
    <svg viewBox="0 0 180 142" className="trap-burst-shape">
      {effect === 'spikes' ? <>
        <g className="trap-burst-prongs">
          <path d="m29 126-7-55 33 18 7 39Zm26 2-6-89 35 29 5 60Zm25 0 15-113 19 44-4 71Zm24 1 42-89 1 52-15 36Zm22 0 36-56-4 34-13 22Z" />
          <path d="m22 71 31 24 6 29-20-4Zm27-32 30 43 8 43-18-6Zm46-24 6 94 9 18-22-3Zm51 25-14 75-13 10 19-41Zm16 33-14 41-10 12 14-11Z" />
        </g>
        <path className="trap-burst-crack" d="m11 132 44-7-13-10 26 6 19-1-4-11 14 9 37 5 16-9-5 9 27 9-44-6-30 4-20-5-24 2Z" />
      </> : effect === 'snare' ? <g className="trap-burst-jaws">
        <path d="M30 129 6 38l48 30-15 1 30 32-18-4 27 28Zm120 0 24-91-48 30 15 1-30 32 18-4-27 28Z" />
        <path d="M22 128h136l-12 8H34Z" />
      </g> : <>
        <path className="trap-burst-fire-outer" d="M12 132Q39 116 24 91q25 17 30 6Q74 69 55 44q32 10 29 37 28-36 16-69 35 27 22 63 16-7 24-29 13 34-3 50 20-8 29-16 0 34-27 46-20 13-61 12Z" />
        <path className="trap-burst-fire-inner" d="M34 130q28-8 26-29 16 14 25 8 15-12 14-43 24 15 20 42 13-4 24-20-1 27-19 41-27 12-90 1Z" />
        <path className="trap-burst-fire-hot" d="M56 131q30-9 39-36 4 14 12 19 9 4 17-8-5 25-40 27Z" />
      </>}
    </svg>
    <span className="trap-burst-particles">{Array.from({ length: 7 }, (_, index) => <i key={index} />)}</span>
  </span>;
}

/** Ground position of the tile (row perspective matches the battlefield). */
function tilePoint(row: HeroRow, col: number) {
  const center = (col + .5) / BATTLEFIELD_COLUMNS;
  const x = 50 + (center - .5) * rowFormationSpan(row) * 100;
  return { ...cssVars({ '--field-object-scale': rowDistanceScale(row) }), left: x + '%', bottom: rowGroundBottom(row) };
}

/** Show the trap impact above figures without raising the ground markers or intercepting input. */
export function TrapBurstLayer({ explosions = EMPTY_EXPLOSIONS }: { explosions?: readonly FieldExplosion[] | undefined }) {
  const active = useFieldEffects(explosions.filter(event => event.kind === 'trap'), fieldBurstId, playRemovalSound, BLAST_MS);
  return <div className="field-object-camera field-trap-foreground" aria-hidden="true">
    <div className="table-hero-row field-object-lanes">
      {active.map(event => {
        const tile = fieldSlotOf(event.slot);
        return tile && <div className="field-object-lane" key={fieldBurstId(event)} style={tilePoint(tile.row, tile.col)}>
          <TrapBurst effect={event.trapFx ?? 'spikes'} />
        </div>;
      })}
    </div>
  </div>;
}

/** Leave a trail only when an existing golem changes tiles. */
function useGolemTrails(objects: readonly FieldObject[]) {
  const previous = useRef(objects);
  const serial = useRef(0);
  const timers = useRef(new Set<number>());
  const [trails, setTrails] = useState<readonly FrostTrail[]>([]);
  useEffect(() => {
    const before = previous.current;
    previous.current = objects;
    const fresh = objects.flatMap(object => {
      if (!isIceGolem(object.kind)) return [];
      const from = before.find(old => old.uid === object.uid)?.slot;
      return from !== undefined && from !== object.slot ? [{ id: serial.current++, from, to: object.slot }] : [];
    });
    if (!fresh.length) return;
    setTrails(active => [...active, ...fresh]);
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      setTrails(active => active.filter(trail => !fresh.includes(trail)));
    }, GOLEM_TRAIL_MS);
    timers.current.add(timer);
  }, [objects]);
  useEffect(() => () => { for (const timer of timers.current) window.clearTimeout(timer); }, []);
  return trails;
}

/** Stagger icy footprints along the projected ground path, never over the unit. */
function GolemFrostTrail({ trail }: { trail: FrostTrail }) {
  const start = fieldSlotOf(trail.from);
  const end = fieldSlotOf(trail.to);
  if (!start || !end) return null;
  const a = tilePoint(start.row, start.col);
  const b = tilePoint(end.row, end.col);
  return <span data-golem-ice-trail="" aria-hidden="true">
    {TRAIL_MARKS.map(t => <i key={t} className="field-golem-trail-mark" style={{
      left: 'calc(' + a.left + ' * ' + (1 - t) + ' + ' + b.left + ' * ' + t + ')',
      bottom: 'calc(' + a.bottom + ' * ' + (1 - t) + ' + ' + b.bottom + ' * ' + t + ')',
      animationDelay: (t * GOLEM_STEP_MS) + 'ms',
    }} />)}
  </span>;
}

/** Sweep the barrel's line, in addition to its local burst. */
function LineBlast({ event }: { event: FieldExplosion }) {
  const slot = fieldSlotOf(event.slot);
  if (!slot) return null;
  const origin = tilePoint(slot.row, slot.col);
  return <span data-barrel-lane-blast={event.uid} className="barrel-lane-blast"
    data-blast-line={slot.row} style={{ bottom: origin.bottom, transformOrigin: origin.left + ' 50%' }} aria-hidden="true">
    <i /><b />
  </span>;
}

/** The placement seal and frost crystals play once with the golem’s entry. */
/** The bomb’s seal draws on the floor before the engine shows the blast. */
function CryobombWindup() {
  return <span className="field-cryo-windup" data-cryo-windup="" style={cssVars({ '--cryo-windup': CRYOBOMB_WINDUP_MS })}>
    <MagicCircle complexity="large" seed={5} color="#b4efff" placement="ground" />
  </span>;
}

const CRYO_FIELD_MS = 4400;
const ignoreGroundSound = () => {};

/** Join the affected rows into one frost sheet in ground perspective. */
function CryobombFrost({ event, whiteout = false }: { event?: FieldExplosion; whiteout?: boolean }) {
  const id = useId();
  const origin = event ? fieldSlotOf(event.slot) : undefined;
  const formation = whiteout ? [...activeRows()].reverse().map(row => ({ row, left: 0, right: BATTLEFIELD_COLUMNS })) : [];
  const bands = (origin ? cryobombBlastBands(origin) : formation).map(band => {
    const span = rowFormationSpan(band.row) * 100;
    const edge = (col: number) => 50 + (col / BATTLEFIELD_COLUMNS - .5) * span;
    return { row: band.row, left: Math.max(2, edge(band.left)), right: Math.min(98, edge(band.right)) };
  });
  const far = bands[0];
  const near = bands.at(-1);
  if (!far || !near) return null;
  const left = Math.min(...bands.map(band => band.left));
  const width = Math.max(...bands.map(band => band.right)) - left;
  const x = (value: number) => ((value - left) * 100 / width).toFixed(2);
  const along = (band: typeof far, portion: number) => x(band.left + (band.right - band.left) * portion);
  const rowY = bands.length === 1 ? [48] : bands.length === 2 ? [16, 83] : [11, 46, 89];
  const splitY = rowY.slice(1).map((y, i) => (y + rowY[i]!) / 2);
  const traceSide = (right: boolean) => bands.flatMap((band, i) => {
    const outer = right ? .98 : .02;
    const inner = right ? .93 : .07;
    return [
      ...(i > 0 ? [[along(band, outer), splitY[i - 1]! + 4]] : []),
      [along(band, inner), rowY[i]! - 4],
      [along(band, outer), rowY[i]! + 3],
      ...(i < splitY.length ? [[along(band, outer), splitY[i]! - 4]] : []),
    ];
  });
  const points = [
    [along(far,.12), 5], [along(far,.35), 1], [along(far,.57), 5], [along(far,.79), 2],
    ...traceSide(true),
    [along(near,.92), 95], [along(near,.68), 98], [along(near,.45), 95], [along(near,.20), 99],
    ...traceSide(false).reverse(),
  ];
  const edge = 'M' + points.map(point => point.join(' ')).join(' L') + ' Z';
  const originY = rowY[bands.findIndex(band => band.row === origin?.row)] ?? 50;
  return <svg data-cryo-frost="" className={'field-cryo-ground' + (whiteout ? ' field-whiteout-ground' : '')} aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{
    left: left + '%', width: width + '%',
    bottom: `calc(${rowGroundBottom(near.row)} - 22px)`,
    height: `calc(${rowGroundBottom(far.row)} - ${rowGroundBottom(near.row)} + 46px)`,
    transformOrigin: (origin ? x(parseFloat(tilePoint(origin.row, origin.col).left)) : '50') + '% ' + (originY + '%'),
  }}>
    <defs>
      <clipPath id={id + '-edge'}><path d={edge} /></clipPath>
      <linearGradient id={id + '-ice'} x2=".18" y2="1">
        <stop stopColor="#92d6ec" stopOpacity=".77" />
        <stop offset=".52" stopColor="#3d9bc7" stopOpacity=".78" />
        <stop offset="1" stopColor="#addef3" stopOpacity=".85" />
      </linearGradient>
    </defs>
    <path d={edge} fill={`url(#${id}-ice)`} stroke="#bde9fa" strokeOpacity=".75" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    <g clipPath={`url(#${id}-edge)`}>
      <path fill="#143c72" opacity=".32" d="M0 35 18 22 39 41 53 35 67 49 51 63 27 58 13 73 0 63ZM62 2 66 28 81 29 100 14 100 44 83 43 78 51 71 48 57 34 52 17ZM47 71 60 61 70 67 83 54 100 72 100 95 79 97 66 86 53 97Z" />
      <path fill="#e6f9ff" opacity=".40" d="m8 17 9 4 12-7 10 9-2 5-20-3-8 6zm31 24 15-6 10 14-10 10-13-5zm-24 29 12-12 20 4-11 14-15 5zM68 66l12-11 14 11-7 12-10-8zM41 85l8-9 12 12-9 8z" />
      <path fill="none" stroke="#e3f7ff" strokeOpacity=".76" strokeWidth="1.1" vectorEffect="non-scaling-stroke"
        d="M-1 73 13 63 26 58 35 48 43 48 55 36 63 26 60 11 67-1M26 58 28 71 39 77 45 92 55 103M35 48 28 34 16 28 12 18 5 13M55 36 68 46 75 45 89 59 102 60M75 45 79 30 91 23 99 9M69 47 67 63 58 70 54 85 50 91M58 70 68 77 82 79 87 91 99 98" />
      <path fill="none" stroke="#daf5ff" opacity=".45" strokeWidth=".8" vectorEffect="non-scaling-stroke"
        d="M6 54 12 53 14 46 21 43M14 46 12 40M28 31l6-8 8-4 4-9m-8 13 6 5M43 49l3 8 9 3m-9-3-4 7M77 44l12-3 5-5m-7 5 3 7M67 62l7 3 6-3m-6 3 2 6M22 80l2-8 6-4m-6 4-5-1M69 78l-3 10-5 2m5-2 3 5" />
    </g>
  </svg>;
}

/** Draw settled ice behind combatants, independently of the brief burst above them. */
export function CryobombGround({ explosions = EMPTY_EXPLOSIONS, whiteoutCast }: { explosions?: readonly FieldExplosion[] | undefined; whiteoutCast?: number | undefined }) {
  const active = useFieldEffects(explosions.filter(event => event.kind === 'cryobomb'), fieldBurstId, ignoreGroundSound, CRYO_FIELD_MS);
  return <div className="table-hero-row field-cryo-ground-lanes" aria-hidden="true">
    {whiteoutCast !== undefined && <CryobombFrost key={'whiteout:' + whiteoutCast} whiteout />}
    {active.map(event => <CryobombFrost key={fieldBurstId(event)} event={event} />)}
  </div>;
}

const CRYO_SHARDS = Array.from({ length: 26 }, (_, index) => {
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  const reach = .85 + ((index * 7) % 13) / 10;
  return { x: Math.cos(angle) * reach, lift: -.35 - Math.abs(Math.sin(angle)) * reach,
    spin: (index % 2 ? -1 : 1) * (110 + index * 13), size: .055 + (index % 6) * .022, delay: (index % 5) * 13 };
});

/** Burst from the bomb tile, with airborne ice tumbling out over the ground shockwave. */
function CryobombBlast() {
  return <span className="field-cryo-blast" data-cryo-blast="" aria-hidden="true">
    <i className="field-cryo-shockwave" /><i className="field-cryo-flash" /><i className="field-cryo-vapor" />
    {CRYO_SHARDS.map(shard => <b className="field-cryo-shard" key={shard.spin} style={{
      ...cssVars({ "--cryo-x": shard.x, "--cryo-y": shard.lift, "--cryo-spin": shard.spin, "--cryo-shard-size": shard.size }),
      animationDelay: shard.delay + "ms",
    }} />)}
  </span>;
}

/** The same ice rune marks both ends of the golem’s life. */
function SummonSeal({ ending = false, warm = false }: { ending?: boolean; warm?: boolean }) {
  return <span className="field-golem-circle" data-summon-circle={ending ? "despawn" : "summon"}>
    <MagicCircle complexity="large" seed={5} color={warm ? "#fac47c" : "#c5f4ff"} placement="ground" isSpinning={false} />
  </span>;
}

function GolemSummon() {
  return <span className="field-golem-summon" data-golem-summon="" aria-hidden="true"><SummonSeal /><i /><b /><em /><em /><em /></span>;
}

/** A defeated golem collapses and sheds its ice at the exact tile it occupied. */
function GolemDeath({ mini, summon, hit }: { mini?: true | undefined; summon?: FieldExplosion['summon']; hit?: FieldHit | undefined }) {
  const spriteTint = useGolemHitTint(summon ? undefined : hit);
  return <span className="field-golem-death" ref={spriteTint} data-mini-golem={mini} data-golem-death="" aria-hidden="true">
    {summon ? <img src={eventSummonImage(summon)} alt="" /> : mini ? <IceBennyFigure phase="idle" /> : <IceGolemFigure phase="idle" />}<i /><i /><i /><i /><b />
  </span>;
}

function useGolemHitTint(hit?: FieldHit) {
  const sprite = useRef<HTMLSpanElement>(null);
  const hitId = hit?.id;
  const intercepted = hit?.impact?.kind === 'enemy' && hit.impact.intercepted;
  useEffect(() => {
    if (hitId === undefined) return;
    const figure = sprite.current?.querySelector('.ice-golem-figure');
    if (!figure) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const color = intercepted ? 'brightness(0) invert(1)' : 'sepia(.78) saturate(4) hue-rotate(-58deg) brightness(1.08)';
    const animation = figure.animate([
      { filter: color, offset: 0 }, { filter: color, offset: .18 },
      { filter: 'none', offset: 1 },
    ], { duration: reduced ? 115 : 175, easing: 'ease-out' });
    return () => animation.cancel();
  }, [hitId, intercepted]);
  return sprite;
}

/** Guard gains are real state transitions; a repeated render is not another raise. */
function useKilnGuardCue(kind: FieldObject['kind'], guard: number) {
  const previous = useRef(guard);
  const [cue, setCue] = useState<number>();
  useEffect(() => {
    const before = previous.current;
    previous.current = guard;
    if (kind === 'kilnWitness' && guard > before) setCue(prior => (prior ?? 0) + 1);
  }, [guard, kind]);
  return cue;
}

/** Inspect the allied field unit; the same shield component displays its hit points. */
function PlacedUnit({ object, row, aim, windingUp, attacking, wardCue, interceptCue, castingIntercept, plansIntercept, castingTaunt, plansTaunt, hit, onTap, onDetonate, player }: { castingTaunt?: boolean | undefined; plansTaunt?: boolean | undefined; wardCue?: string | undefined; interceptCue?: number | undefined; hit?: FieldHit | undefined; castingIntercept?: boolean | undefined; plansIntercept?: boolean | undefined; onDetonate?: (() => void) | undefined; player?: Combatant | undefined; windingUp?: boolean | undefined; attacking?: string | undefined; object: FieldObject; row: HeroRow; aim: AimState; onTap: () => void }) {
  const spriteTint = useGolemHitTint(hit);
  const kilnGuard = useKilnGuardCue(object.kind, object.guard ?? 0);
  const motion = storySummonMotionOf(object.kind, { windingUp, attack: attacking, ward: wardCue, intercept: interceptCue, kilnGuard });
  const { name, onDeath } = FIELD_OBJECTS[object.kind];
  const triggerHits = summonTriggerCapacity(object);
  const hasSeparateHp = object.hp !== undefined;
  const bomb = placedBombOf(object.kind);
  const isCryobomb = object.kind === 'cryobomb';
  const isWall = object.kind === 'iceWall';
  const isGolem = isIceGolem(object.kind);
  const GolemFigure = object.kind === 'iceBenny' || object.kind === 'rimeFamiliar' ? IceBennyFigure : IceGolemFigure;
  const isBeacon = object.kind === 'iceBeacon';
  const isKilnWitness = object.kind === 'kilnWitness';
  const isWard = object.kind === 'iceWard' || isChapelSentinel(object.kind);
  const summonArt = eventSummonArt(object.kind);
  const isMatchbox = object.kind === 'matchbox';
  const isIce = !summonArt && (bomb ? bomb.status === 'frost' : object.kind !== 'explodingBarrel' && !isMatchbox);
  const art = (summonArt ? eventSummonImage(summonArt) : undefined) ?? bombArtOf(object.kind) ?? (isMatchbox ? matchboxImage : isCryobomb ? cryobombImage : isBeacon ? iceBeaconImage : isWard ? iceWardImage : isWall ? iceWallImage : barrelImage);
  const stats = FIELD_OBJECTS[object.kind];
  const summonExtra = 'allyHealPercent' in stats ? ' and heals allies for **' + stats.allyHealPercent + '% of max HP per attack**' : 'burn' in stats ? ' and applies **Burn ' + elementalStacks(stats.burn, 'burn', player) + '**' : '';
  const support = isBeacon ? FIELD_OBJECTS.iceBeacon.wrathAura : isWard ? fieldTriggeredGuard(object.kind, player) : 0;
  const countdown = hasSeparateHp ? 'Loses **1 Trigger** at the end of your turn.' : 'Loses **1 Trigger** per hit and at the end of your turn.';
  const damage = fieldObjectDamage(object.kind, player);
  const frost = fieldFrostOnHit(object.kind, player);
  const description = isMatchbox ? 'At 0 Trigger, gain **4 Energy** (up to your cap) and draw **4 cards** at the start of your next turn.\n' + countdown
    : isCryobomb ? 'Deals **' + damage + ' Ice damage** and applies **' + elementalStacks(FIELD_OBJECTS.cryobomb.frost + (object.frostBonus ?? 0), 'frost', player) + ' Frost** within two tiles in a diamond around the bomb when Trigger reaches 0.\n' + countdown
    : isKilnWitness ? 'A guard ally with **24 HP**. Gains **8 Guard** at your turn start. Vanishes after **3 turns**.'
    : object.kind === 'shadeclutch' ? 'An ally with **18 HP**. Grants **Guard 8** when summoned. Strikes the nearest grounded enemy for **' + damage + ' Damage** and applies **Disrupt 1** on its first attack.'
    : object.kind === 'sedgeSaint' ? 'An ally with **18 HP**. Moves toward grounded enemies and strikes the nearest one. Its first hit applies **Poison 5**.'
    : object.kind === 'colossus' ? 'Deals **' + damage + ' Blunt Damage** to nearby enemies.\n' + countdown
    : summonArt && isGolem ? 'Moves toward grounded enemies, then deals **' + damage + ' Damage**' + summonExtra + '.\n' + countdown
    : isGolem ? [
      'Moves toward the nearest enemy at turn end.',
      ...(damage > 0 ? ['**' + damage + (frostSummonUsesMagic(object.kind, player) ? ' Magic Damage**' : ' Ice Damage**') +
        (object.kind === 'iceBenny' || object.kind === 'rimeFamiliar' ? ' to the nearest adjacent enemy.' : ' to all adjacent enemies.')] : []),
      ...(frost > 0 ? ['**Frost ' + frost + '** ' + (damage > 0 ? 'on hit.' : 'to all adjacent enemies.')] : []),
      ...(!hasSeparateHp ? [countdown] : []),
    ].join('\n')
    : isBeacon ? 'Provides **+3 Wrath** while this beacon is on the field.\n' + countdown
    : isWard ? 'Grants **' + support + ' Guard** whenever Trigger ticks down.\nUnused Guard expires when your next turn starts.\n' + countdown
    : bomb ? 'At 0 Trigger: ' + (damage > 0 ? 'deals **' + damage + ' damage** and ' : '') + 'applies **' + elementalStacks(bomb.stacks, bomb.status, player) + ' ' + bomb.status[0]!.toUpperCase() + bomb.status.slice(1) + '** to ' + (bomb.onDeath.target === 'line' ? 'grounded enemies on this line.' : 'nearby grounded enemies.') + '\n' + countdown
    : onDeath ? 'Deals **' + damage + ' damage** to enemies on this unit’s line.\n' + countdown
    : 'Intercepts ranged attacks in its path. Melts at 0 without dealing damage.\n' + countdown;
  return <div className="field-barrel" data-field-unit={object.uid} data-field-object-kind={object.kind}>
    <div className="field-barrel-intent">
      {plansTaunt ? <Chip shape="plain" glyph="taunt" text="" toneClass="text-hp" fill="#f08080"
        info={{ title: 'Taunt', description: 'Nearby melee enemies attack this summon for **3 turns**.' }} /> :
      plansIntercept ? <Chip shape="plain" glyph="shield" text="" toneClass="text-white" fill="#fff"
        info={{ title: 'Intercept', description: 'Intercepts Magic and Ranged hits in its lane for **2 enemy turns**.' }} /> :
      <Chip shape="plain" glyph={isMatchbox ? 'hourglass' : isWard || isWall || isKilnWitness ? 'shield' : isBeacon || object.kind === 'colossus' ? 'fist' : isGolem || isCryobomb ? 'snowflake' : 'skull'} text={isMatchbox ? String(object.hitsRemaining) : isKilnWitness ? String(object.guard ?? 0) : support ? String(support) : isGolem || onDeath ? String(damage) : ''}
        toneClass={isWall ? 'text-white' : isIce ? 'text-ice' : 'text-hp'} fill={isWall ? '#fff' : isIce ? '#ace8ff' : '#f08080'}
        info={{ title: bomb ? 'Bomb Trigger' : isMatchbox ? 'Matchbox' : isCryobomb ? 'Cryo Blast' : isBeacon ? 'Wrath Aura' : isWard ? 'Guard per Trigger' : isWall ? 'Intercept' : isKilnWitness ? 'Guard' : isGolem ? (summonArt ? 'Summon Attack' : 'Ice Slam') : 'On Death · Line', description }} />}
    </div>
    <button type="button" className="field-barrel-target" onClick={onTap} data-barrel-aim={aim}
      {...{ [HERO_UID_ATTR]: object.uid, [HERO_ROW_ATTR]: row }}
      aria-label={`${name}, ${hasSeparateHp ? object.hp + ' of ' + object.maxHp + ' HP, ' + object.hitsRemaining + ' Trigger' : object.hitsRemaining + ' of ' + triggerHits + (isMatchbox ? ' Trigger' : ' HP')}, allied unit`}>
      {hasStorySummonMotion(object.kind) ? <StorySummonFigure id={object.kind} windup={motion.windup} event={motion.event}>
        {object.kind === 'colossus' ? <KuromoriSummonFigure windingUp={windingUp} attack={attacking} />
          : <img src={art} alt="" draggable={false} data-hero-visual-box="" />}
      </StorySummonFigure> : isGolem && !summonArt ? <span className="field-golem-enter" ref={spriteTint}><GolemFigure phase={windingUp ? 'windup' : attacking ? 'impact' : 'idle'} /></span>
        : <img src={art} alt="" draggable={false} data-hero-visual-box="" />}
    </button>
    {object.interceptActive && <span className="field-intercept-bubble" aria-hidden="true" />}
    {(castingIntercept || castingTaunt) && <span className="field-intercept-cast">{castingTaunt ? 'Taunt' : 'Intercept'}</span>}
    {onDetonate && <button type="button" className="field-detonate" onClick={onDetonate} aria-label={'Detonate ' + name} title={'Resolve ' + name + "'s final Trigger at its current tile, then remove it."}>Detonate</button>}
    <span className="field-barrel-health">
      <EnemyHealthShield hp={object.hp ?? object.hitsRemaining} maxHp={object.maxHp ?? triggerHits} showMaximum label={name + ' health'} />
      {object.interceptActive && <span className="enemy-status-grid field-summon-status" data-effect-side="buffs">
        <EnemyStatusTile chip={{ key: 'intercept', glyph: 'shield', toneClass: 'text-white',
          text: String(object.interceptTurnsLeft ?? 1), title: 'Intercept',
          description: 'Intercepts Magic and Ranged hits in its lane.\n**' + (object.interceptTurnsLeft ?? 1) + '** enemy turn' + (object.interceptTurnsLeft === 2 ? 's' : '') + ' left.' }} />
      </span>}
      {hasSeparateHp && <span className="enemy-status-grid field-summon-status" data-effect-side="debuffs">
        <EnemyStatusTile chip={{ key: 'summonTrigger', glyph: 'hourglass', toneClass: 'text-ice',
          text: String(object.hitsRemaining), title: 'Trigger', isDebuff: true,
          description: 'Loses **1 Trigger** at the end of your turn. At **0**, the summon expires.' }} />
      </span>}
    </span>
  </div>;
}

/** Overlay the same projected tile centers used by the enemy formation. */
/** A match lights when the box pays out, once at Trigger 0. */
export function MatchboxIgnition() {
  return <div className="field-matchbox-ignition" data-matchbox-ignition="" role="status" aria-label="Matchbox supplies ready">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="#f5bc64" strokeWidth="1.7">
        <circle cx="50" cy="50" r="37" />
        <circle cx="50" cy="50" r="32" opacity=".64" />
        <path d="M50 8v9m0 66v9M8 50h9m66 0h9" />
      </g>
      <path d="m40 72 16-25" stroke="#d8a878" strokeWidth="5" strokeLinecap="round" />
      <circle cx="57" cy="47" r="4" fill="#ff9c4c" />
      <g className="field-matchbox-flame">
        <path d="M56 49c-10-2-10-11-3-17l6-7c-1 7 8 10 7 16-1 6-4 9-10 8Z" fill="#ff6a28" />
        <path d="M57 47c-4-1-5-5-2-9l4-5c0 4 4 6 3 9-1 4-2 5-5 5Z" fill="#ffe3a0" />
      </g>
    </svg>
  </div>;
}

export function BattlefieldObjects({
  player, objects = EMPTY_OBJECTS, windupUids, fieldCastUid, interceptIntentUid, tauntIntentUid, fieldTauntUid, cryobombsPriming = EMPTY_EXPLOSIONS, explosions = EMPTY_EXPLOSIONS, hits = EMPTY_HITS, placementKind = 'explodingBarrel', placementSlots, pickedSlots, activeSlot, onPlace, aimOf, onTapUnit, onDisarmTrap,
}: {
  player?: Combatant | undefined;
  objects?: readonly FieldObject[] | undefined;
  windupUids?: readonly number[] | undefined;
  fieldCastUid?: number | undefined;
  interceptIntentUid?: number | undefined;
  tauntIntentUid?: number | undefined;
  fieldTauntUid?: number | undefined;
  cryobombsPriming?: readonly FieldExplosion[] | undefined;
  explosions?: readonly FieldExplosion[] | undefined;
  hits?: readonly FieldHit[] | undefined;
  placementKind?: FieldObject['kind'] | undefined;
  placementSlots: readonly number[];
  pickedSlots: readonly number[];
  activeSlot?: number | undefined;
  onPlace: (slot: number) => void;
  aimOf: (uid: number) => AimState;
  onTapUnit: (uid: number) => void;
  onDisarmTrap?: ((uid: number) => void) | undefined;
}) {
  const trails = useGolemTrails(objects);
  const active = useFieldEffects(explosions.filter(event => event.kind !== 'trap'), fieldBurstId, playRemovalSound, BLAST_MS);
  const activeHits = useFieldEffects(hits, hitId, playFieldHitSound, FIELD_HIT_POP_MS, FIELD_HIT_STAGGER_MS);
  return (
    <div className="table-hero-row field-object-lanes">
      {trails.map(trail => <GolemFrostTrail key={trail.id} trail={trail} />)}
      {active.filter(event => event.kind === undefined).map(event => <LineBlast key={event.uid} event={event} />)}
      {objects.map(object => {
        const tile = fieldSlotOf(object.slot);
        if (!tile) return null;
        if (isTrap(object.kind)) return <div key={object.uid} className="field-object-lane field-object-moving" style={tilePoint(tile.row, tile.col)}>
          <TrapMarker player={player} object={object} row={tile.row} aim={aimOf(object.uid)} onTarget={() => onTapUnit(object.uid)}
            onDisarm={onDisarmTrap && (() => onDisarmTrap(object.uid))} />
        </div>;
        const hit = isFrostSummon(object.kind) ? activeHits.findLast(event => event.uid === object.uid &&
          (event.impact?.kind === 'enemy' || event.impact?.kind === 'card')) : undefined;
        const swing = isIceGolem(object.kind) ? active.findLast(event => event.kind === 'iceGolem' && event.uid === object.uid) : undefined;
        const ward = object.kind === 'chapelSentinel' ? active.findLast(event => event.uid === object.uid && event.kind === 'iceWardPulse') : undefined;
        const intercept = object.kind === 'kilnWitness'
          ? activeHits.findLast(event => event.uid === object.uid && event.impact?.kind === 'enemy' && event.impact.intercepted)
          : undefined;
        return <div key={object.uid} className="field-object-lane field-object-moving"
          data-object-row={tile.row} style={{ ...tilePoint(tile.row, tile.col),
            ...(isIceGolem(object.kind) && cssVars({ '--field-step-ms': GOLEM_STEP_MS, '--golem-windup-ms': GOLEM_WINDUP_MS })) }}>
          {isIceGolem(object.kind) ? (eventSummonArt(object.kind) ? <SummonSeal warm /> : <GolemSummon />) : <SummonSeal warm={object.kind === 'explodingBarrel' || object.kind === 'matchbox' || (!!placedBombOf(object.kind) && object.kind !== 'rimeGlobe')} />}
          <PlacedUnit hit={hit} wardCue={ward ? fieldBurstId(ward) : undefined} interceptCue={intercept?.id} castingIntercept={fieldCastUid === object.uid} plansIntercept={interceptIntentUid === object.uid} plansTaunt={tauntIntentUid === object.uid} castingTaunt={fieldTauntUid === object.uid} onDetonate={onDisarmTrap && equipmentValue(player?.equipment, 'detonate') && !player?.equipmentDetonated && (FIELD_OBJECTS[object.kind].onDeath || object.kind === 'matchbox') ? () => onDisarmTrap(object.uid) : undefined} player={player} object={object} row={tile.row} windingUp={windupUids?.includes(object.uid)} attacking={swing ? fieldBurstId(swing) : undefined} aim={aimOf(object.uid)} onTap={() => onTapUnit(object.uid)} />
        </div>;
      })}
      {FIELD_SLOTS.map(({ id: slot, row, col, position }) => {
        const isOpen = placementSlots.includes(slot);
        const picked = pickedSlots.indexOf(slot) + 1;
        const blasts = active.filter(event => event.slot === slot);
        const hitPops = activeHits.filter(event => event.slot === slot && (!event.noTrigger || !!event.hpDamage));
        const melt = explosions.some(event => event.kind === 'iceWall' && event.slot === slot);
        const cryoPriming = cryobombsPriming.some(event => event.slot === slot);
        if (!isOpen && !picked && !blasts.length && !hitPops.length && !melt && !cryoPriming) return null;
        return (
          <div className="field-object-lane" key={slot} data-object-row={row} style={tilePoint(row, col)}>
            {cryoPriming && <CryobombWindup />}
            {melt && <span className="field-melt-anchor" data-melt-slot={slot} aria-hidden="true" />}
            {isOpen && (
              <button type="button" className="field-place-spot" data-field-slot={slot} data-trap-placement={isTrap(placementKind) || undefined} data-placement-active={activeSlot === slot || undefined}
                aria-label={`Place ${FIELD_OBJECTS[placementKind].name} on ${rowLabel(row)} tile ${position}`} onClick={() => onPlace(slot)}>
                <span className="field-place-ring" aria-hidden="true" />
                <svg viewBox="0 0 24 24" className="field-place-arrow" aria-hidden="true">
                  <path d="M9 3h6v9h5l-8 9-8-9h5z" />
                </svg>
              </button>
            )}
            {picked > 0 && <span className="field-place-spot field-place-picked" role="img"
              aria-label={`Selected placement ${picked}: ${rowLabel(row)} tile ${position}`}>{picked}</span>}
            {blasts.filter(event => event.kind !== 'iceGolem' && event.kind !== 'iceWardPulse' && event.kind !== 'trap').map(event =>
              event.kind === 'matchbox' ? <MatchboxIgnition key={fieldBurstId(event)} />
                : <SummonSeal key={fieldBurstId(event) + '-seal'} ending warm={!!event.summon || !event.kind} />)}
            {blasts.filter(event => event.kind !== 'iceWardPulse' && event.kind !== 'matchbox').map(event => event.kind === 'iceWall'
              ? <img key={event.uid} src={iceWallImage} className="field-wall-melt" data-field-wall-melt="" alt="" />
              : event.kind === 'cryobomb' ? <CryobombBlast key={fieldBurstId(event)} />
                : event.kind === 'iceGolem' ? <span key={fieldBurstId(event)} className="field-ice-slam" data-story-summon={event.summon} data-mini-golem={event.mini} data-ice-slam="" aria-hidden="true"><i /><b /><em /></span>
                : event.kind === 'iceGolemDeath' ? <GolemDeath key={fieldBurstId(event)} mini={event.mini} summon={event.summon} hit={hitPops.findLast(hit => hit.uid === event.uid && (hit.impact?.kind === 'enemy' || hit.impact?.kind === 'card'))} />
                  : event.kind === 'iceWard' && event.summon === 'chapelSentinel'
                    ? <span key={fieldBurstId(event)} className="field-wall-melt">
                      <StorySummonFigure id="chapelSentinel" event={'ward:' + fieldBurstId(event)}>
                        <img src={eventSummonImage('chapelSentinel')} width="100%" alt="" />
                      </StorySummonFigure>
                    </span>
                  : event.kind === 'iceBeacon' || event.kind === 'iceWard'
                    ? <img key={fieldBurstId(event)} src={event.summon ? eventSummonImage(event.summon) : event.kind === 'iceBeacon' ? iceBeaconImage : iceWardImage} className="field-wall-melt" alt="" />
                    : <BarrelBlast key={event.uid} uid={event.uid} />)}
            {blasts.map(event => !!event.guardGranted && <span key={fieldBurstId(event) + '-guard'}
              className="field-ward-guard-pop" data-field-ward-guard={event.guardGranted} role="status">
              <Glyph name="shield" className="size-[.9em]" />+{event.guardGranted} Guard
            </span>)}
            {hitPops.map(event => <span key={event.id} className="field-hit-pop" data-field-hit={event.id}
              data-field-hp-hit={event.hpDamage} aria-label={event.hpDamage ? event.hpDamage + ' HP damage' : 'Trigger minus one'}>{event.hpDamage ? '-' + event.hpDamage : <><Glyph name="hourglass" className="size-[.9em]" />-1</>}</span>)}
          </div>
        );
      })}
    </div>
  );
}
