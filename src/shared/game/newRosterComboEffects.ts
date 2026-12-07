import { JUDGMENT_SPEAR_OF_HEAVEN } from './approvedRoster.ts';
import { afterActionLeft, burnTick } from './combatant.ts';
import type { CombatState, Combatant, HeroUnit } from './types.ts';

export const AZHAR_MIRAGE_CHANCE = 0.5;
export const TREBUCHET_SHATTER_THRESHOLD = 5;
export const TREBUCHET_SHATTER_FACTOR = 1.5;
export const BOMBARD_ROOTED_HEAL = 3;

export const rosterVillainLine = (state: Pick<CombatState, 'travelRows'>): number =>
  Math.max(0, Math.min(2, -(state.travelRows ?? 0)));

export const rosterAllyAlive = (heroes: readonly HeroUnit[], id: HeroUnit['heroId']): boolean =>
  heroes.some(unit => unit.heroId === id && unit.hp > 0 && !unit.inReserve);

export const aldricDamageFactor = (state: Pick<CombatState, 'travelRows'>, aldric: HeroUnit): number =>
  aldric.rosterMarkedLine !== undefined && aldric.rosterMarkedLine !== rosterVillainLine(state) ? 0.5 : 1;

export const totalityBonus = (actor: HeroUnit, player: Combatant): number =>
  actor.heroId === 'eclipseMarshalDaerys' && player.statuses.frost > 0 && player.statuses.burn > 0
    ? player.statuses.frost + player.statuses.burn : 0;

export const isGlared = (state: Pick<CombatState, 'turn' | 'rosterGlareTurn'>): boolean =>
  state.rosterGlareTurn !== undefined && state.rosterGlareTurn === state.turn;

/** Siphon's stacks still damage the villain; only those stacks avoid the next decay. */
export function tickRosterBurn(player: Combatant, siphonStacks = 0): Combatant {
  const ticked = burnTick(player);
  if (siphonStacks <= 0 || player.hp <= 0 || player.statuses.burn <= 0) return ticked;
  const kept = Math.min(player.statuses.burn, siphonStacks);
  const other = player.statuses.burn - kept;
  return { ...ticked, statuses: { ...ticked.statuses, burn: kept + afterActionLeft(other) } };
}


/** Explain the unique rider on its relevant intent without misleading static damage values. */
const MOVE_TRAITS: Partial<Record<HeroUnit['heroId'], Readonly<Record<string, string>>>> = {
  ragnaFrostmantle: { 'Rime Cleave': 'Winter Holds: Your Frost does not thaw while the Chief lives.' },
  vesperThreeBells: { 'First Bell': 'Final Toll: When the Cleric falls, she guards, protects, heals and cleanses survivors, and dispels one of your buffs.' },
  hildeBrassbeard: { 'Mark the Range': 'Spotter: Allied guns ignore Out of Range while the Gunner lives.' },
  orreryKeeperAldric: { Conjunction: 'Fixed Stars: Move to another line after Align the Stars to halve this hit. Being Aloft will not evade it.' },
  sunCaptainAzhar: { 'Noon Charge': 'Heat Haze: The first hit aimed at the Captain each turn has a 50% chance to miss.' },
  eclipseMarshalDaerys: {
    'Sun Edge': 'Totality: If you have Burn and Frost, the next landed hit consumes both and adds their combined stacks as damage.',
    'Moon Edge': 'Totality: If you have Burn and Frost, the next landed hit consumes both and adds their combined stacks as damage.',
  },
  frostTrebuchet: { 'Glacier Stone': 'Shatter: Deals 50% more damage if you already have Frost 5 or more.' },
  thornpodBombard: { Regrow: 'Rooted: Heals 3 HP at the start of its turn.' },
  hymnEngine: { 'Hymn Blast': 'Resonance: Hits through Cloak.' },
  starfallLens: { Starbeam: 'Fixed Sight: Ignores Out of Range.' },
  sunMirror: { 'Solar Lance': 'Glare: A landed hit prevents new Cloak on your next turn.' },
  dragonfireSiphon: { Dragonbreath: 'Scorched Ground: Burn from this attack does not decay on the next tick.' },
  judgmentEngine: { [JUDGMENT_SPEAR_OF_HEAVEN]: 'Divine Aim: Cannot miss or be dodged.' },
};

export const newRosterTraitNote = (unit: HeroUnit, moveName: string): string | undefined =>
  MOVE_TRAITS[unit.heroId]?.[moveName];
