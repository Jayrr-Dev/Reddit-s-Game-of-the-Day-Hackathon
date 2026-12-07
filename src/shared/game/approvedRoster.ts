import type { HeroDef, HeroEffect, HeroMove, HeroWeapon, HeroArchetype, UnitType } from './types.ts';

export { APPROVED_ROSTER_CONQUEST_VERSION } from './approvedRosterVersion.ts';

type AttackOptions = Partial<Pick<Extract<HeroEffect, { kind: 'attack' }>, 'maxRange' | 'isHoming' | 'longshot'>>;
const attack = (type: 'melee' | 'range' | 'magic', amount: number, hits = 1, extras: AttackOptions = {}): HeroEffect =>
  ({ kind: 'attack', type, amount, hits, ...extras });
const move = (name: string, ...effects: HeroEffect[]): HeroMove => ({ name, effects });
const withElement = (element: 'fire' | 'ice' | 'lightning', action: HeroMove): HeroMove => ({ ...action, element });
const signature = (action: HeroMove): HeroMove => ({ ...action, isSignature: true });
const siegeShot = (action: HeroMove): HeroMove => ({ ...signature(action), closeRangeShove: true });
const guard = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'guard', amount, who });
const wrath = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'wrath', amount, who });
const protect = (who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'protect', who });
const cleanse: HeroEffect = { kind: 'cleanse', who: 'allies' };

export const JUDGMENT_HALO_CHARGE = 'Halo Charge';
export const JUDGMENT_SPEAR_OF_HEAVEN = 'Spear of Heaven';

const officer = (maxHp: number, row: HeroDef['row'], moves: HeroMove[]): Partial<HeroDef> =>
  ({ tier: 'officer', maxHp, row, moves, size: 1.5, armor: 0, innateMight: 1, passives: [] });
const elite = (maxHp: number, row: HeroDef['row'], moves: HeroMove[]): Partial<HeroDef> =>
  ({ tier: 'elite', maxHp, row, moves, size: 1.5, armor: 0, innateMight: 1, passives: [] });
const siege = (moves: HeroMove[]): Partial<HeroDef> =>
  ({ ...elite(30, 'back', moves), passives: ['anchored', 'longRange'] });

/** Pure tuneable catalog entries. The approved art is registered separately. */
export type ApprovedRosterId = 'gildedHalberdier' | 'gildedArbalist' | 'ragnaFrostmantle' | 'vesperThreeBells' | 'hildeBrassbeard' | 'orreryKeeperAldric' | 'sunCaptainAzhar' | 'eclipseMarshalDaerys' | 'frostTrebuchet' | 'thornpodBombard' | 'hymnEngine' | 'starfallLens' | 'sunMirror' | 'dragonfireSiphon' | 'judgmentEngine';

export const APPROVED_ROSTER_VARIANTS = {
  gildedHalberdier: ['Gilded Halberdier', 'squire', 'fighter', 'sharp', 'human', elite(42, 'front', [
    signature(move('Hook and Haul', attack('melee', 6), { kind: 'pullPlayer', lines: 1 })),
    signature(move('Halberd Sweep', attack('melee', 4, 2), { kind: 'bleed', amount: 1 })),
    move('Set the Line', guard(8)),
  ])],
  gildedArbalist: ['Gilded Arbalist', 'archer', 'sniper', 'crossbow', 'human', elite(38, 'back', [
    signature(move('Heavy Bolt', attack('range', 8), { kind: 'weaken', amount: 1 })),
    move('Winch Back'), move('Pavise Wall', guard(10)),
  ])],
  ragnaFrostmantle: ['Chief', 'holt', 'tank', 'sharp', 'human', { ...officer(80, 'front', [
    move('Shield Wall', guard(8, 'allies')),
    signature(move('Rime Cleave', attack('melee', 8, 2), { kind: 'frost', amount: 3 })),
    move('Horn of the March', wrath(2, 'allies')),
  ]), passives: ['winterHolds'] }],
  vesperThreeBells: ['Cleric', 'maren', 'support', 'spell', 'human', officer(65, 'back', [
    move('First Bell', guard(6, 'allies'), protect('allies')),
    signature(move('Second Bell', attack('magic', 8), { kind: 'dispel', amount: 1 })),
    signature(move('Third Bell', { kind: 'heal', amount: 6, who: 'allies' }, cleanse)),
  ])],
  hildeBrassbeard: ['Gunner', 'brannoc', 'ranged', 'gun', 'demiHuman', officer(60, 'back', [
    move('Call the Battery', { kind: 'summon', heroId: 'dwarfCannon', count: 1, onceAt: { row: 'back', col: 0 } }),
    signature(withElement('fire', move('Powder Keg', attack('range', 3), { kind: 'burn', amount: 2 }, { kind: 'knockBack', lines: 1 }))),
    move('Mark the Range', { kind: 'might', amount: 4, who: 'allies' }), move('Reload'),
  ])],
  orreryKeeperAldric: ['Seer', 'valen', 'mage', 'spell', 'human', officer(65, 'back', [
    move('Align the Stars', guard(10), wrath(2)),
    signature(withElement('lightning', move('Conjunction', attack('magic', 18), { kind: 'shock', amount: 3 }))),
    move('Starlit Ward', protect('allies'), guard(5, 'allies')),
  ])],
  sunCaptainAzhar: ['Captain', 'holt', 'fighter', 'sharp', 'human', officer(75, 'front', [
    signature(withElement('fire', move('Noon Charge', { kind: 'advanceSelf', lines: 1 }, attack('melee', 10), { kind: 'burn', amount: 2 }))),
    move('Sun Shield', guard(8)), move('Sunguard Rally', wrath(2, 'allies'), guard(4, 'allies')),
  ])],
  eclipseMarshalDaerys: ['Marshal', 'twinAxeKnight', 'fighter', 'sharp', 'human', officer(80, 'front', [
    signature(move('Sun Edge', attack('melee', 9), { kind: 'burn', amount: 2 })),
    signature(move('Moon Edge', attack('melee', 9), { kind: 'frost', amount: 2 })),
    signature(move('Total Eclipse', protect('allies'), guard(8, 'allies'))),
  ])],
  frostTrebuchet: ['Frost Trebuchet', 'ballista', 'ranged', 'blunt', 'human', siege([
    siegeShot(move('Glacier Stone', attack('range', 10, 1, { maxRange: 3 }), { kind: 'frost', amount: 4 }, { kind: 'knockBack', lines: 1 })),
    move('Winch'),
  ])],
  thornpodBombard: ['Thornpod Bombard', 'ballista', 'ranged', 'none', 'beast', siege([
    siegeShot(move('Thornpod Volley', attack('range', 3, 3, { maxRange: 3 }), { kind: 'bleed', amount: 1 })),
    move('Regrow', guard(8)),
  ])],
  hymnEngine: ['Hymn Engine', 'ballista', 'mage', 'spell', 'human', siege([
    siegeShot(move('Hymn Blast', attack('magic', 8), { kind: 'dispel', amount: 1 })),
    move('Chorus Ward', guard(5, 'allies')),
  ])],
  starfallLens: ['Starfall Lens', 'ballista', 'mage', 'spell', 'human', siege([
    move('Focus'),
    siegeShot(withElement('lightning', move('Starbeam', attack('magic', 20, 1, { longshot: true }), { kind: 'shock', amount: 3 }))),
  ])],
  sunMirror: ['Sun Mirror', 'ballista', 'mage', 'spell', 'human', siege([
    move('Gather Light'),
    siegeShot(withElement('fire', move('Solar Lance', attack('magic', 12), { kind: 'burn', amount: 4 }, { kind: 'weaken', amount: 1 }))),
  ])],
  dragonfireSiphon: ['Dragonfire Siphon', 'ballista', 'ranged', 'none', 'dragon', siege([
    siegeShot(withElement('fire', move('Dragonbreath', attack('range', 4, 3, { maxRange: 3 }), { kind: 'burn', amount: 1 }))),
    move('Stoke the Bellows'),
  ])],
  judgmentEngine: ['Judgment Engine', 'ballista', 'mage', 'spell', 'angel', siege([
    move(JUDGMENT_HALO_CHARGE, guard(10)),
    siegeShot(move(JUDGMENT_SPEAR_OF_HEAVEN, attack('magic', 14, 1, { isHoming: true }))),
  ])],
} as const satisfies Readonly<Record<ApprovedRosterId, readonly [
  string, string, HeroArchetype, HeroWeapon, UnitType, Partial<HeroDef>,
]>>;


type RosterEntry = { act: number; setup: readonly string[]; payoff: readonly string[]; siege?: true };
/** Exact move labels used by the combat/animation router. Acts are one-indexed. */
export const APPROVED_ROSTER_MOVES = {
  gildedHalberdier: { act: 1, setup: ['Set the Line'], payoff: ['Hook and Haul', 'Halberd Sweep'] },
  gildedArbalist: { act: 1, setup: ['Winch Back', 'Pavise Wall'], payoff: ['Heavy Bolt'] },
  ragnaFrostmantle: { act: 2, setup: ['Shield Wall', 'Horn of the March'], payoff: ['Rime Cleave'] },
  vesperThreeBells: { act: 4, setup: ['First Bell'], payoff: ['Second Bell', 'Third Bell'] },
  hildeBrassbeard: { act: 5, setup: ['Call the Battery', 'Mark the Range'], payoff: ['Powder Keg'] },
  orreryKeeperAldric: { act: 6, setup: ['Align the Stars', 'Starlit Ward'], payoff: ['Conjunction'] },
  sunCaptainAzhar: { act: 7, setup: ['Sun Shield', 'Sunguard Rally'], payoff: ['Noon Charge'] },
  eclipseMarshalDaerys: { act: 8, setup: [], payoff: ['Sun Edge', 'Moon Edge', 'Total Eclipse'] },
  frostTrebuchet: { act: 2, setup: ['Winch'], payoff: ['Glacier Stone', 'Repel'], siege: true },
  thornpodBombard: { act: 3, setup: ['Regrow'], payoff: ['Thornpod Volley', 'Repel'], siege: true },
  hymnEngine: { act: 4, setup: ['Chorus Ward'], payoff: ['Hymn Blast', 'Repel'], siege: true },
  starfallLens: { act: 6, setup: ['Focus'], payoff: ['Starbeam', 'Repel'], siege: true },
  sunMirror: { act: 7, setup: ['Gather Light'], payoff: ['Solar Lance', 'Repel'], siege: true },
  dragonfireSiphon: { act: 8, setup: ['Stoke the Bellows'], payoff: ['Dragonbreath', 'Repel'], siege: true },
  judgmentEngine: { act: 9, setup: [JUDGMENT_HALO_CHARGE], payoff: [JUDGMENT_SPEAR_OF_HEAVEN, 'Repel'], siege: true },
} as const satisfies Record<ApprovedRosterId, RosterEntry>;
export function isApprovedRosterReload(id: string, name: string): boolean {
  return (id === 'gildedArbalist' && name === 'Winch Back') ||
    (id === 'hildeBrassbeard' && name === 'Reload') ||
    (id === 'frostTrebuchet' && name === 'Winch') ||
    (id === 'dragonfireSiphon' && name === 'Stoke the Bellows');
}
export function approvedRosterWindup(id: string, name: string): string | undefined {
  if (id === 'judgmentEngine' && name === JUDGMENT_HALO_CHARGE) return 'Wind-up (1 of 2): Spear of Heaven next turn.';
  if (id === 'starfallLens' && name === 'Focus') return 'Focuses the lens. Starbeam next turn.';
  if (id === 'sunMirror' && name === 'Gather Light') return 'Gathers sunlight. Solar Lance next turn.';
  if (id === 'orreryKeeperAldric' && name === 'Align the Stars') return 'Aligns the stars. Conjunction next turn.';
  return undefined;
}

export const isApprovedRosterId = (id: string): id is ApprovedRosterId => Object.hasOwn(APPROVED_ROSTER_MOVES, id);

export const APPROVED_OFFICERS_BY_REGION = [
  undefined, 'ragnaFrostmantle', undefined, 'vesperThreeBells', 'hildeBrassbeard',
  'orreryKeeperAldric', 'sunCaptainAzhar', 'eclipseMarshalDaerys', undefined,
] as const satisfies readonly (ApprovedRosterId | undefined)[];

export const APPROVED_SIEGE_BY_REGION = [
  'ballista', 'frostTrebuchet', 'thornpodBombard', 'hymnEngine', 'dwarfCannon',
  'starfallLens', 'sunMirror', 'dragonfireSiphon', 'judgmentEngine',
] as const satisfies readonly (ApprovedRosterId | 'ballista' | 'dwarfCannon')[];
