/** Gates of Heaven: one delayed hazard and its deterministic volley. */
export const HEAVEN_GATES_NAME = 'Gates of Heaven';
export const HEAVEN_GATES_COUNT = 50;
export const HEAVEN_GATES_DELAY = 3;
export const HEAVEN_GATES_MIN_DAMAGE = 1;
export const HEAVEN_GATES_MAX_DAMAGE = 3;
export const HEAVEN_GATES_ELEMENT = 'fire';
export const HEAVEN_GATES_BURN_PER_HIT = 1;
export const HEAVEN_GATE_FLIGHT_MS = 340;
export const HEAVEN_GATE_STAGGER_MS = 30;

export type HeavenGates = { actorUid: number; firesOnTurn: number; seed: number };
/** Index -1 launches the VFX; nonnegative indices are the individual impact beats. */
export type HeavenVolley = { seed: number; index: number };
