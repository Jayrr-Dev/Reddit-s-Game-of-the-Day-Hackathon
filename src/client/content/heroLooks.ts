// ===================================================================
// HERO LOOKS
// How each hero is drawn: flat, hard-edged shapes (each face, robe and
// cape split into a lit and a shadowed half) in a muted, earthy palette
// of mauve-grey steel, oxblood, burnt orange, olive and slate, with one
// bright accent each. Heroes are told apart at a glance by what is on
// their head and in their hand, then by armour (mail is a fine dotted
// texture, plate adds pauldrons) and by a ragged cape.
// Data only; HeroFigure turns it into SVG. To add a hero, add a look.
// ===================================================================

import { sizeOf } from '../../shared/game/battlefield';
import { getHero, heroVisualTemplateOf, type HeroId, type LegacyHeroId } from '../../shared/game/heroes';
import type { HeroSize, HeroUnit, MagicElement } from '../../shared/game/types';

// --- TYPES ---
/** What a hero wears on (or instead of) its head. */
export type Headgear =
  | 'kettleHelm'
  | 'braids'
  | 'pointedHood'
  | 'maskedHood'
  | 'mitre'
  | 'featherCap'
  | 'greatHelm'
  | 'wizardHat'
  | 'combHelm'
  | 'leafCirclet'
  | 'veilHalo'
  | 'hornedHelm'
  | 'ponytailTiara'
  | 'sunCrown';

/** What a hero holds (it moves when the hero attacks). */
export type Prop =
  | 'sword'
  | 'kiteShield'
  | 'longbow'
  | 'daggers'
  | 'holyStaff'
  | 'lute'
  | 'greatsword'
  | 'orbStaff'
  | 'halberd'
  | 'crescentStaff'
  | 'warhammer'
  | 'rapier';

/**
 * What covers the arms and neck:
 *   cloth  plain sleeves in the robe colour
 *   mail   a mail coif round the neck and mail sleeves
 *   plate  mail plus steel pauldrons on the shoulders
 */
export type Armor = 'cloth' | 'mail' | 'plate';

/** A lit / shadowed pair of one colour (any CSS colour). */
export type Tone = { lit: string; shade: string };

/**
 * A face's personality, drawn in flat shapes (see HeroFace):
 *   eyes   round (eager), narrow (squinting), sharp (cat-eye, upturned),
 *          droopy (kind, outer corners down), wide (big, with a glint),
 *          hooded (heavy lids, calm)
 *   brow   thin, flat, heavy (thick), arched (peaked), stern (angled in)
 *   mouth  line, smile, smirk (one corner up), frown, small
 */
export type EyeCut =
  'round' | 'narrow' | 'sharp' | 'droopy' | 'wide' | 'hooded';
export type BrowStyle = 'thin' | 'flat' | 'heavy' | 'arched' | 'stern';
export type MouthStyle = 'line' | 'smile' | 'smirk' | 'frown' | 'small';
export type FaceFeatures = { eyes: EyeCut; brow: BrowStyle; mouth: MouthStyle };

/**
 * How a hero feels right now, layered over its features:
 *   calm     its own resting face
 *   fierce   attacking: brows slam down, teeth bared
 *   worried  low on HP: brows up, frowning
 *   wince    just hit: eyes squeezed shut, teeth gritted
 */
export type HeroMood = 'calm' | 'fierce' | 'worried' | 'wince';

export type HeroLook = {
  headgear: Headgear;
  prop: Prop;
  /** Bare face, or a closed helm (metal face with a visor slit). */
  face: 'bare' | 'helm';
  skin: Tone;
  robe: Tone;
  /** Headgear, hair or trim. */
  gear: Tone;
  /** A small bright detail (gem, feather, halo, orb, shield sigil). */
  accent: string;
  armor: Armor;
  /** A ragged-hemmed cape hanging behind, if the hero wears one. */
  cape?: Tone;
  /** True for heavy weapons held in both hands (the off hand joins). */
  isTwoHanded?: true;
  /** Eyes, brows and mouth of a bare face (helms show none). */
  features?: FaceFeatures;
};

// --- PALETTE ---
// Muted and slightly desaturated so the one accent per hero pops.
const tone = (lit: string, shade: string): Tone => ({ lit, shade });
const SKIN_FAIR = tone('#e6c7ab', '#c9a587');
const SKIN_WARM = tone('#d09e7c', '#b07f60');
const SKIN_DEEP = tone('#9a6a4e', '#7a523b');
/** Mauve-grey steel, as in old painted armour. */
const STEEL = tone('#b4abb4', '#8b818c');
const GOLD = tone('#d2a64c', '#a9822f');
const OXBLOOD = tone('#86302c', '#652320');
const BURNT_ORANGE = tone('#b85d2e', '#924822');
const OLIVE = tone('#666b43', '#4e5233');
const SLATE = tone('#5b6b7d', '#455262');
const PARCHMENT = tone('#d9cdb3', '#b7a98c');

/** Pauldron steel, shared by every plate-armoured hero. */
export const ARMOR_STEEL = STEEL;
/** Mail texture: a ring colour dotted over a base, lit and shadowed. */
export const MAIL = {
  lit: { base: '#a69da7', ring: '#7d7380' },
  shade: { base: '#7b717e', ring: '#5c535f' },
} as const;

// --- CREATURES ---
/**
 * Heroes that are not people (no headgear, prop or armour) and get a
 * drawing of their own instead of the shared humanoid figure.
 */
export const CREATURE_IDS = [
  'greed',
  'envy',
  'sloth',
  'pride',
  'lust',
  'gluttony',
  'apollyonSeraph',
  'grandangelApollyon',
  'grandangelSariel',
  'lightLordMori',
  'mageBorneAzula',
  'grandangelCherubiel',
  'fulgurDragonknight',
  'zadkielOfDominations',
  'grandangelCerviel',
  'cervielSword',
  'cervielBow',
  'grandangelCambiel',
  'grandangelGeonosis',
  'grandangelRaziel',
  'archangelZeruel',
  'zeruelRedSun',
  'zeruelBlueSun',
  'mageBorneAstra',
  'holyDragon',
  'angelAssassin',
  'twinAxeKnight',
  'archangelUriel',
  'archangelMikhael',
  'angelArcher',
  'grandGriffon',
  'ballista',
  'ivoryWerewolf',
  'wolfCentaur',
  'angelMage',
  'wingedArcher',
  'tempestWyrm',
  'gate',
  'blockage',
  'wall',
] as const satisfies readonly HeroId[];
export type CreatureId = (typeof CREATURE_IDS)[number];
/** Every hero drawn by the shared humanoid figure. */
export type HumanoidId = Exclude<LegacyHeroId, CreatureId | 'punchingDummy' | 'colossus' | 'kemor'>;

/** True for a boss: drawn as big as the whole field, whatever its slot. */
export const isBoss = (unit: Pick<HeroUnit, 'heroId'>): boolean =>
  getHero(unit.heroId).tier === 'boss';

/**
 * The size a hero is drawn at: its own, except a boss, which is drawn
 * (and gets a plate) as big as a champion even on a single slot.
 */
export const drawSizeOf = (unit: Pick<HeroUnit, 'heroId'>): HeroSize =>
  isBoss(unit) || unit.heroId === 'apollyonSeraph' ? 3 : sizeOf(unit);

/**
 * A hero's ground shadow: its half-width as a share of the drawing's
 * width, and how dark it is on the ground. Lifted off the ground (any
 * reason: Aloft, an entrance, a spell's rise) it shrinks to
 * `liftedScale` of its size and `liftedFade` of its darkness at a full
 * flight's height (index.css, UNIT LIFT). Humanoids share one;
 * creatures differ (the angel hovers, so its shadow is small and faint;
 * the griffon's stays clear so its landing spot reads).
 */
export type GroundShadow = {
  halfWidthShare: number;
  opacity: number;
  liftedScale: number;
  liftedFade: number;
};
/** How a shadow responds to lift unless a creature says otherwise. */
const LIFT_RESPONSE = { liftedScale: 0.4, liftedFade: 0.45 } as const;
const HUMANOID_SHADOW: GroundShadow = {
  halfWidthShare: 0.44,
  opacity: 0.45,
  ...LIFT_RESPONSE,
};
const CREATURE_SHADOW: Record<CreatureId, GroundShadow> = {
  apollyonSeraph: { halfWidthShare: 0.32, opacity: 0.38, ...LIFT_RESPONSE },
  grandangelApollyon: { halfWidthShare: 0.32, opacity: 0.38, ...LIFT_RESPONSE },
  grandangelSariel: { halfWidthShare: 0.22, opacity: 0.24, ...LIFT_RESPONSE },
  lightLordMori: { halfWidthShare: 0.23, opacity: 0.3, ...LIFT_RESPONSE },
  greed: { halfWidthShare: 0.29, opacity: 0.33, ...LIFT_RESPONSE },
  sloth: { halfWidthShare: 0.58, opacity: 0.56, ...LIFT_RESPONSE },
  pride: { halfWidthShare: 0.24, opacity: 0.32, ...LIFT_RESPONSE },
  lust: { halfWidthShare: 0.2, opacity: 0.32, ...LIFT_RESPONSE },
  gluttony: { halfWidthShare: 0.42, opacity: 0.32, ...LIFT_RESPONSE },
  envy: { halfWidthShare: 0.37, opacity: 0.27, ...LIFT_RESPONSE },
  mageBorneAzula: { halfWidthShare: 0.27, opacity: 0.32, ...LIFT_RESPONSE },
  grandangelCherubiel: { halfWidthShare: 0.25, opacity: 0.3, ...LIFT_RESPONSE },
  fulgurDragonknight: { halfWidthShare: 0.34, opacity: 0.36, ...LIFT_RESPONSE },
  zadkielOfDominations: { halfWidthShare: 0.28, opacity: 0.3, ...LIFT_RESPONSE },
  grandangelCerviel: { halfWidthShare: 0.24, opacity: 0.28, ...LIFT_RESPONSE },
  cervielSword: { halfWidthShare: 0.22, opacity: 0.26, ...LIFT_RESPONSE },
  cervielBow: { halfWidthShare: 0.22, opacity: 0.26, ...LIFT_RESPONSE },
  grandangelCambiel: { halfWidthShare: 0.27, opacity: 0.31, ...LIFT_RESPONSE },
  grandangelGeonosis: { halfWidthShare: 0.26, opacity: 0.3, ...LIFT_RESPONSE },
  grandangelRaziel: { halfWidthShare: 0.19, opacity: 0.25, ...LIFT_RESPONSE },
  archangelZeruel: { halfWidthShare: 0.28, opacity: 0.32, ...LIFT_RESPONSE },
  zeruelRedSun: { halfWidthShare: 0.23, opacity: 0.19, ...LIFT_RESPONSE },
  zeruelBlueSun: { halfWidthShare: 0.23, opacity: 0.19, ...LIFT_RESPONSE },
  mageBorneAstra: { halfWidthShare: 0.25, opacity: 0.3, ...LIFT_RESPONSE },
  ivoryWerewolf: { halfWidthShare: 0.34, opacity: 0.45, ...LIFT_RESPONSE },
  wolfCentaur: { halfWidthShare: 0.46, opacity: 0.45, ...LIFT_RESPONSE },
  angelMage: { halfWidthShare: 0.31, opacity: 0.29, ...LIFT_RESPONSE },
  wingedArcher: { halfWidthShare: 0.31, opacity: 0.29, ...LIFT_RESPONSE },
  holyDragon: { halfWidthShare: 0.39, opacity: 0.45, ...LIFT_RESPONSE },
  angelArcher: { halfWidthShare: 0.2, opacity: 0.3, ...LIFT_RESPONSE },
  grandGriffon: {
    halfWidthShare: 0.28,
    opacity: 0.45,
    liftedScale: 0.6,
    liftedFade: 0.85,
  },
  ballista: { halfWidthShare: 0.55, opacity: 0.45, ...LIFT_RESPONSE },
  gate: { halfWidthShare: 0.5, opacity: 0.5, ...LIFT_RESPONSE },
  blockage: { halfWidthShare: 0.52, opacity: 0.5, ...LIFT_RESPONSE },
  wall: { halfWidthShare: 0.5, opacity: 0.5, ...LIFT_RESPONSE },
  tempestWyrm: { halfWidthShare: 0.46, opacity: 0.5, ...LIFT_RESPONSE },
  angelAssassin: { halfWidthShare: 0.22, opacity: 0.24, ...LIFT_RESPONSE },
  twinAxeKnight: { halfWidthShare: 0.39, opacity: 0.46, ...LIFT_RESPONSE },
  archangelUriel: { halfWidthShare: 0.26, opacity: 0.33, ...LIFT_RESPONSE },
  archangelMikhael: { halfWidthShare: 0.26, opacity: 0.56, ...LIFT_RESPONSE },
};

/** The ground shadow a hero casts. */
export const groundShadowOf = (id: HeroId): GroundShadow => {
  const template = heroVisualTemplateOf(id);
  return isCreature(template) ? CREATURE_SHADOW[template] : HUMANOID_SHADOW;
};

/**
 * How a boss fills a wide (desktop) field. By default a boss is as tall
 * as its slot allows, which on a wide field leaves it small in the
 * middle. A staged boss grows instead:
 *   reach    how tall it may grow, as a share of its slot's height
 *   forward  the share of that growth that goes down, toward the
 *            player, rather than up under its name plate (it steps
 *            closer, its feet behind your hand)
 *   span     how wide its drawing may be, as a share of its slot's
 *            width (default: STAGED_BOSS_SPAN in HeroOnField). Above 1
 *            lets a boss whose slot is narrow keep its usual size on a
 *            phone while it grows on a wide field.
 * On a narrow (phone) field the field's width stops the growth, so it
 * looks the same there.
 */
export type BossStage = { reach: number; forward: number; span?: number };
const BOSS_STAGES: Partial<Record<HeroId, BossStage>> = {
  // Vael's wings should run out toward the frame, with the thunderhead
  // rolling in behind your hand.
  tempestWyrm: { reach: 1.8, forward: 0.9 },
};
/** Stages that apply only once a boss is in its second phase. */
const SECOND_PHASE_STAGES: Partial<Record<HeroId, BossStage>> = {
  // Mikhael's spear form hovers in the Midline, whose short slot left
  // him half the size of his sword form. Let him grow to about the same
  // size, almost all of it downward so his plate stays clear of the gate's
  // banner.
  // The span keeps a phone at its current size (the wings already reach
  // the screen's edges there).
  archangelMikhael: { reach: 2, forward: 0.9, span: 1.4 },
};

/** How a boss fills a wide field, if it (in its current phase) has a stage of its own. */
export const bossStageOf = (unit: Pick<HeroUnit, 'heroId' | 'phase'>): BossStage | undefined =>
  (unit.phase === 2 ? SECOND_PHASE_STAGES[unit.heroId] : undefined) ?? BOSS_STAGES[unit.heroId];

/** True for a hero with a drawing of its own (see CREATURE_IDS). */
export const isCreature = (id: HeroId): id is CreatureId =>
  (CREATURE_IDS as readonly HeroId[]).includes(id);

/** The humanoid look of a hero, or null for a creature. */
export const humanoidLookOf = (id: HeroId): HeroLook | null => {
  const template = heroVisualTemplateOf(id);
  return template === 'kemor' || template === 'punchingDummy' || template === 'colossus' || isCreature(template) ? null : HERO_LOOKS[template];
};

// --- CATALOG (HUMANOIDS) ---
export const HERO_LOOKS: Record<HumanoidId, HeroLook> = {
  angelknightYulael: {
    headgear: 'combHelm', prop: 'greatsword', face: 'helm', skin: SKIN_FAIR,
    robe: tone('#e4dfdb', '#716c91'), gear: tone('#647891', '#23283f'),
    accent: '#decaa5', armor: 'plate', cape: tone('#a4aecd', '#4d5276'), isTwoHanded: true,
  },
  winterfallStag: {
    headgear: 'hornedHelm', prop: 'warhammer', face: 'helm', skin: SKIN_WARM,
    robe: tone('#8a4a2d', '#3d2a2c'), gear: tone('#a98a78', '#483939'),
    accent: '#ca7d4c', armor: 'plate', cape: tone('#653622', '#321e26'), isTwoHanded: true,
  },
  // IVORY HOST
  swordPrelate: {
    headgear: 'mitre', prop: 'sword', face: 'bare',
    skin: SKIN_WARM, robe: tone('#786487', '#55425e'), gear: PARCHMENT,
    accent: '#d2a64c', armor: 'mail', cape: tone('#55425e', '#37293f'),
    features: { eyes: 'narrow', brow: 'stern', mouth: 'frown' },
  },
  hornedSentinel: {
    headgear: 'hornedHelm', prop: 'warhammer', face: 'helm',
    skin: tone('#826c96', '#5c456d'), robe: tone('#5e4a69', '#382940'),
    gear: PARCHMENT, accent: '#d2a64c', armor: 'plate',
    cape: tone('#766185', '#4a3954'), isTwoHanded: true,
  },
  stormLancer: {
    headgear: 'combHelm', prop: 'halberd', face: 'helm',
    skin: tone('#715b7d', '#47344e'), robe: tone('#826c96', '#5c456d'),
    gear: GOLD, accent: '#e2be61', armor: 'plate', isTwoHanded: true,
  },
  sevenEyedOracle: {
    headgear: 'veilHalo', prop: 'orbStaff', face: 'bare',
    skin: PARCHMENT, robe: tone('#836996', '#5e4868'), gear: PARCHMENT,
    accent: '#e2be61', armor: 'cloth', cape: tone('#5e4868', '#392b44'),
    features: { eyes: 'hooded', brow: 'arched', mouth: 'small' },
  },
  holyKing: {
    headgear: 'sunCrown', prop: 'greatsword', face: 'bare',
    skin: SKIN_FAIR, robe: PARCHMENT, gear: GOLD, accent: '#fff0b0',
    armor: 'plate', cape: tone('#826c96', '#50395f'), isTwoHanded: true,
    features: { eyes: 'narrow', brow: 'stern', mouth: 'line' },
  },

  // GRUNTS
  squire: {
    headgear: 'kettleHelm',
    prop: 'sword',
    face: 'bare',
    skin: SKIN_FAIR,
    robe: SLATE,
    gear: STEEL,
    accent: '#d1a04e',
    armor: 'mail',
    features: { eyes: 'narrow', brow: 'stern', mouth: 'line' },
  },
  shieldmaiden: {
    headgear: 'braids',
    prop: 'kiteShield',
    face: 'bare',
    skin: SKIN_FAIR,
    robe: OLIVE,
    gear: tone('#c98f4a', '#a3703a'),
    accent: '#d9b25a',
    armor: 'mail',
    cape: OXBLOOD,
    features: { eyes: 'sharp', brow: 'heavy', mouth: 'line' },
  },
  archer: {
    headgear: 'pointedHood',
    prop: 'longbow',
    face: 'bare',
    skin: SKIN_WARM,
    robe: tone('#52603b', '#3e492d'),
    gear: OLIVE,
    accent: '#c19a62',
    armor: 'cloth',
    features: { eyes: 'narrow', brow: 'stern', mouth: 'line' },
  },
  rogue: {
    headgear: 'maskedHood',
    prop: 'daggers',
    face: 'bare',
    skin: SKIN_DEEP,
    robe: tone('#433d46', '#2f2b32'),
    gear: tone('#2f2b33', '#211e24'),
    accent: '#8fc4b6',
    armor: 'cloth',
    cape: tone('#3a3036', '#282126'),
    features: { eyes: 'sharp', brow: 'stern', mouth: 'line' },
  },
  priest: {
    headgear: 'mitre',
    prop: 'holyStaff',
    face: 'bare',
    skin: SKIN_FAIR,
    robe: PARCHMENT,
    gear: PARCHMENT,
    accent: '#d1a04e',
    armor: 'cloth',
    features: { eyes: 'hooded', brow: 'flat', mouth: 'small' },
  },
  bard: {
    headgear: 'featherCap',
    prop: 'lute',
    face: 'bare',
    skin: SKIN_WARM,
    robe: tone('#8c3f5c', '#6e2f47'),
    gear: tone('#5a3466', '#45274e'),
    accent: '#e3bd5e',
    armor: 'cloth',
    cape: BURNT_ORANGE,
    features: { eyes: 'hooded', brow: 'heavy', mouth: 'line' },
  },

  // ELITES
  paladin: {
    headgear: 'greatHelm',
    prop: 'greatsword',
    face: 'helm',
    skin: STEEL,
    robe: PARCHMENT,
    gear: STEEL,
    accent: '#c0392f',
    armor: 'plate',
    cape: OXBLOOD,
    isTwoHanded: true,
  },
  archmage: {
    headgear: 'wizardHat',
    prop: 'orbStaff',
    face: 'bare',
    skin: SKIN_FAIR,
    robe: tone('#4c3c78', '#3a2d5d'),
    gear: tone('#3f3266', '#2f254d'),
    accent: '#8fd6ec',
    armor: 'cloth',
    features: { eyes: 'hooded', brow: 'heavy', mouth: 'line' },
  },

  // CHAMPIONS
  holt: {
    headgear: 'combHelm',
    prop: 'halberd',
    face: 'bare',
    skin: SKIN_WARM,
    robe: BURNT_ORANGE,
    gear: STEEL,
    accent: '#d1a04e',
    armor: 'plate',
    isTwoHanded: true,
    features: { eyes: 'narrow', brow: 'heavy', mouth: 'frown' },
  },
  lysa: {
    headgear: 'leafCirclet',
    prop: 'longbow',
    face: 'bare',
    skin: SKIN_FAIR,
    robe: tone('#3f5f47', '#2f4836'),
    gear: tone('#b0532f', '#8a3f22'),
    accent: '#a6cc70',
    armor: 'cloth',
    cape: OLIVE,
    features: { eyes: 'sharp', brow: 'thin', mouth: 'smirk' },
  },
  maren: {
    headgear: 'veilHalo',
    prop: 'crescentStaff',
    face: 'bare',
    skin: SKIN_DEEP,
    robe: tone('#e6dfd0', '#c4bba8'),
    gear: tone('#f2eee6', '#d2cbbd'),
    accent: '#e5c25c',
    armor: 'cloth',
    cape: tone('#7d6d8f', '#5f526e'),
    features: { eyes: 'hooded', brow: 'arched', mouth: 'small' },
  },
  brannoc: {
    headgear: 'hornedHelm',
    prop: 'warhammer',
    face: 'helm',
    skin: STEEL,
    robe: tone('#4f4a55', '#3b3740'),
    gear: PARCHMENT,
    accent: '#c0392f',
    armor: 'plate',
    cape: OXBLOOD,
    isTwoHanded: true,
  },
  seris: {
    headgear: 'ponytailTiara',
    prop: 'rapier',
    face: 'bare',
    skin: SKIN_FAIR,
    robe: OXBLOOD,
    gear: tone('#1f1a22', '#121014'),
    accent: '#ddb04e',
    armor: 'mail',
    cape: tone('#2a2329', '#1b161a'),
    features: { eyes: 'sharp', brow: 'arched', mouth: 'smirk' },
  },
  valen: {
    headgear: 'sunCrown',
    prop: 'greatsword',
    face: 'bare',
    skin: SKIN_WARM,
    robe: tone('#e4d6a8', '#c2b383'),
    gear: GOLD,
    accent: '#fff0b0',
    armor: 'plate',
    cape: BURNT_ORANGE,
    isTwoHanded: true,
    features: { eyes: 'round', brow: 'stern', mouth: 'line' },
  },
};

/** How a hero's attack animates (the type of move it is making). */
export type HeroActionStyle = 'melee' | 'range' | 'magic' | 'support';

export type WolfAttack = 'rend' | 'pounce' | 'staff';

/** Both Training and combat use the same pose strip for an existing move. */
export function wolfAttackOf(heroId: string | undefined, move: string | undefined): WolfAttack | undefined {
  if (heroId === 'ivoryWerewolf') {
    if (move === 'Rend') return 'rend';
    if (move === 'Savage Bite') return 'pounce';
  }
  if (heroId === 'wolfCentaur' && move === 'Staff Strike') return 'staff';
  return undefined;
}

/**
 * The ways a melee weapon can be swung, so close-up attacks vary:
 *   slash  a wide sideways sweep
 *   chop   raised high behind, brought hard down
 *   stab   levelled, pulled back, then thrust forward
 *   upcut    from low, swept up and across
 *   forward       raised over the shoulder, then cut diagonally down
 *                 toward the camera (the villain), top right to bottom
 *                 left: the hero lunges in, the blade grows as it comes
 *                 closer, and a streak marks the cut
 *   forwardRight  the same cut mirrored: top left to bottom right
 */
export type MeleeSwing =
  'slash' | 'chop' | 'stab' | 'upcut' | 'forward' | 'forwardRight';
export const MELEE_SWINGS: readonly MeleeSwing[] = [
  'forward',
  'forwardRight',
  'slash',
  'chop',
  'stab',
  'upcut',
];

/**
 * A move playing on a hero: its style, for melee which swing, and
 * whether it is the hero's signature move (its own special animation).
 */
export type HeroAction = {
  heroId?: HeroId;
  attackHits?: number;
  playbackBeat?: number;
  style: HeroActionStyle;
  swing: MeleeSwing;
  isSignature: boolean;
  /** Present for a live signature: true during windup, false on release. */
  isCharging?: boolean;
  /** Kuromori is moving on Shrine Charge’s approach beat, before impact. */
  colossusCharging?: boolean;
  /** Actual move applies Guard or another beneficial effect on release. */
  isBuffing?: boolean;
  /** A two-handed swipe: the claws cross (Crossed Talon). */
  isTwoHanded: boolean;
  moveName?: string;
  /** Mounted Judgment advances before the strike, if it has room. */
  mammothCharge?: boolean;
  element?: MagicElement;
  isHealing?: boolean;
  isSummoning?: boolean;
  isDebuffing?: boolean;
  rioCharge?: import('../lib/rioTwinMotion').RioCharge;
  rioThundercry?: import('./rioThundercryMotion').RioThundercryPhase;
  tyrellPlayback?: number;
  tyrellFootworkSide?: import('./tyrellMotion').TyrellFootworkSide;
  cervielVolleyKey?: number;
  skyChargeBeat?: -1 | 0 | 1 | 2;
  bowlingRollBeat?: 'tuck' | 'roll' | 'impact';
  khanAttackPhase?: 'cleave' | 'charge' | 'slam' | 'signature-preview';
  wolfAttack?: WolfAttack;
};
