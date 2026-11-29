/** Gates of Heaven: one delayed hazard and its deterministic volley. */
export const HEAVEN_GATES_NAME = 'Gates of Heaven';
export const HEAVEN_GATES_COUNT = 50;
export const HEAVEN_GATES_DELAY = 3;
export const HEAVEN_GATES_MIN_DAMAGE = 1;
export const HEAVEN_GATES_MAX_DAMAGE = 3;
export const HEAVEN_GATES_ELEMENT = 'fire';
export const HEAVEN_GATES_BURN_PER_HIT = 1;
export const HEAVEN_GATE_FLIGHT_MS = 340;
const GATE_BEAT_MS = 58;
const GATE_BURST_SIZE = 5;
const GATE_BREATH_MS = 36;

/** Short volleys have a small breath between groups without skipping any seal. */
export const heavenGateLaunchMs = (index: number) =>
  index * GATE_BEAT_MS + Math.floor(index / GATE_BURST_SIZE) * GATE_BREATH_MS;
export const heavenGateImpactMs = (index: number) => HEAVEN_GATE_FLIGHT_MS + heavenGateLaunchMs(index);
export const heavenGateAccented = (index: number) => index % GATE_BURST_SIZE === 0;

export type HeavenGates = { actorUid: number; firesOnTurn: number; seed: number };
/** Index -1 launches the VFX; nonnegative indices are the individual impact beats. */
export type HeavenVolley = { seed: number; index: number };
