// --- RUN CURSES ---
// One read-only list of every drawback a Story run carries right now, for the
// Profile tab's Curses box. It only reads run state; the rules that apply each
// curse live with their own systems (World Curses, Hell gifts, Curio modifiers).
import { HELL_RELICS_CONQUEST_VERSION } from './conquestAreas.ts';
import { LEGENDARY_TOLL_MAX_HP_PERCENT, type LegendaryGiftToll } from './hellArtifacts.ts';
import { hellCurseRule, type HellCurseId } from './hellArtifactRelics.ts';
import { PANDORA_RUN_COPY, type PandoraRunEffect } from './pandora.ts';
import { acceptedLegendaryToll, type RunState } from './run.ts';
import { storyCurioFor } from './storyCurios.ts';
import { storyCurioStatText, type StoryCurioTimedModifier } from './storyCurioTimedModifiers.ts';
import { worldCurseFor, type WorldCurseId } from './worldCurses.ts';

// --- TYPES ---
/** Which seal the client draws beside the curse. */
export type RunCurseSeal = { kind: 'world'; id: WorldCurseId } | { kind: 'sin'; id: HellCurseId } | { kind: 'toll' };
export type RunCurseView = {
  key: string;
  name: string;
  /** Where the curse came from, e.g. "Pandora's Box". */
  source: string;
  /** Effect lines; a drawback starts with − (a benefit with + or plain text). */
  effects: readonly string[];
  /** How long it lasts: "This run", "2 more fights", "Until you leave this region". */
  duration: string;
  seal: RunCurseSeal;
};
type RunCurseState = RunState;

const THIS_RUN = 'This run';
/** Pandora effects that only help, so they are not curses. */
const PANDORA_BLESSINGS: ReadonlySet<PandoraRunEffect> = new Set(['lasting-vigor']);
/** Run-long tolls not already listed as a timed modifier (the weak tolls are) or paid once (damage). */
const STANDING_TOLL_TEXT: Partial<Record<LegendaryGiftToll, string>> = {
  draw: '−1 Draw per turn',
  maxEnergy: '−1 max Energy',
  reserveEnergy: '−1 Energy Reserve capacity',
  maxHp: '−' + LEGENDARY_TOLL_MAX_HP_PERCENT + '% max HP',
};

// --- WORLD CURSES ---
/** A World Curse (Pandora, the Match Girl, the Black Note or a Curio such as Envy's trade) as a view. */
function worldCurseView(id: string, source: string): RunCurseView | undefined {
  const curse = worldCurseFor(id);
  if (!curse) return undefined;
  return {
    key: source + ':' + id, name: curse.name, source: source + ' · ' + curse.family, duration: THIS_RUN,
    effects: [...curse.benefits.map(text => '+' + text), ...curse.drawbacks.map(text => '−' + text)],
    seal: { kind: 'world', id: curse.id as WorldCurseId },
  };
}

/** Pandora's run effect: a World Curse, or one of the older named effects. */
function pandoraCurse(effect: PandoraRunEffect | undefined): RunCurseView | undefined {
  if (!effect || PANDORA_BLESSINGS.has(effect)) return undefined;
  const world = worldCurseView(effect, "Pandora's Box");
  if (world) return world;
  const copy = PANDORA_RUN_COPY[effect as keyof typeof PANDORA_RUN_COPY];
  return { key: 'pandora:' + effect, name: copy.title, source: "Pandora's Box", duration: THIS_RUN,
    effects: [copy.detail.replace('your next conquest', 'this run')], seal: { kind: 'toll' } };
}

// --- SIN GIFTS ---
/** Hell gift Curses (a true tradeoff per Sin) carried in the run's artifacts. */
function sinCurses(state: RunCurseState): RunCurseView[] {
  if ((state.conquestVersion ?? 0) < HELL_RELICS_CONQUEST_VERSION) return [];
  return (state.artifacts ?? []).flatMap(id => {
    const rule = hellCurseRule(id);
    if (!rule) return [];
    // Curse ids start with the host Sin ('pride-champion'), so the host's name comes from the id.
    const host = id.split('-')[0]!;
    return [{ key: 'sin:' + id, name: rule.name, source: host[0]!.toUpperCase() + host.slice(1) + "'s gift", duration: THIS_RUN,
      effects: rule.detail.split('. ').map(line => line.replace(/\.$/, '').replace(/^-/, '−')),
      seal: { kind: 'sin', id: id as HellCurseId } }];
  });
}

/** The standing toll a Legendary card gift costs (the timed weak tolls come from the modifier list). */
function legendaryToll(state: RunCurseState): RunCurseView | undefined {
  const toll = acceptedLegendaryToll(state);
  const text = toll && STANDING_TOLL_TEXT[toll];
  return text ? { key: 'toll:' + toll, name: 'Legendary toll', source: 'Legendary card gift', duration: THIS_RUN, effects: [text], seal: { kind: 'toll' } } : undefined;
}

// --- TIMED DRAWBACKS ---
/** "This run", "1 more fight", "Until you leave this region". */
function modifierDuration(modifier: StoryCurioTimedModifier, completedFights: number): string {
  if (modifier.region !== undefined) return 'Until you leave this region';
  if (modifier.expiresAtCompletedFights === null) return THIS_RUN;
  const left = modifier.expiresAtCompletedFights - completedFights;
  return left + (left === 1 ? ' more fight' : ' more fights');
}

/** Negative timed modifiers: Legendary weak tolls and Curio drawbacks. */
function timedDrawbacks(state: RunCurseState): RunCurseView[] {
  const ledger = state.storyCurioModifiers;
  if (!ledger) return [];
  return ledger.active.flatMap(modifier => {
    if (!('percent' in modifier) || modifier.percent >= 0) return [];
    const isToll = modifier.sourceId === 'legendary-toll';
    const curio = isToll ? undefined : storyCurioFor(modifier.sourceId);
    return [{
      key: 'timed:' + modifier.sourceId + ':' + modifier.stat,
      name: isToll ? 'Legendary toll' : curio?.title ?? 'Lingering drawback',
      source: isToll ? 'Legendary card gift' : 'Curio',
      duration: modifierDuration(modifier, ledger.completedFights),
      effects: [storyCurioStatText(modifier.stat, modifier.percent)],
      seal: { kind: 'toll' } as const,
    }];
  });
}

// --- PUBLIC ---
/** Every curse and drawback active on this run, oldest source first. */
export function activeRunCurses(state: RunCurseState): RunCurseView[] {
  const world = [
    pandoraCurse(state.pandoraEffect),
    state.matchGirlCurse && worldCurseView(state.matchGirlCurse, 'The Match Girl'),
    state.blackNoteCurse && worldCurseView(state.blackNoteCurse, 'The Black Note'),
    ...(state.storyCurioCurses ?? []).map(id => worldCurseView(id, 'Curio')),
  ];
  return [...world, ...sinCurses(state), legendaryToll(state), ...timedDrawbacks(state)]
    .filter((curse): curse is RunCurseView => !!curse);
}
