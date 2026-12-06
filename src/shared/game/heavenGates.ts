/** Gates of Heaven: one delayed hazard and its deterministic volley. */
export const HEAVEN_GATES_NAME = 'Gates of Heaven';
export const HEAVEN_GATES_SIGIL_COUNT = 50;
export const HEAVEN_GATES_PROJECTILE_COUNT = 50;
export const HEAVEN_GATES_DELAY = 3;
export const HEAVEN_GATES_MIN_DAMAGE = 1;
export const HEAVEN_GATES_MAX_DAMAGE = 3;
export const HEAVEN_GATES_ELEMENT = 'fire';
export const HEAVEN_GATES_BURN_PER_HIT = 1;
export const HEAVEN_GATE_FLIGHT_MS = 340;
// A 340ms flight at 120ms spacing keeps at most three bolts in the air.
const GATE_BEAT_MS = 120;
const GATE_BURST_SIZE = 5;
const GATE_BREATH_MS = 40;

/** Short volleys have a short pause between firing groups. */
export const heavenGateLaunchMs = (index: number) =>
  index * GATE_BEAT_MS + Math.floor(index / GATE_BURST_SIZE) * GATE_BREATH_MS;
export const heavenGateImpactMs = (index: number) => HEAVEN_GATE_FLIGHT_MS + heavenGateLaunchMs(index);
export const heavenGateAccented = (index: number) => index % GATE_BURST_SIZE === 0;

// --- GATE OF THE APOSTLES ---
export const APOSTLES_GATE_NAME = 'Gate of the Apostles';
export const APOSTLES_GATE_VOLLEYS = 4;
export const APOSTLES_SPEARS_PER_VOLLEY = 3;
export const APOSTLES_GATE_COUNT = APOSTLES_GATE_VOLLEYS * APOSTLES_SPEARS_PER_VOLLEY;
export const APOSTLES_SPEAR_DAMAGE = 7;
const APOSTLES_FLIGHT_MS = 430;
const APOSTLES_BEAT_MS = 150;

export type ApostlesGate = { actorUid: number; remaining: number; seed: number };

export type HeavenGates = { actorUid: number; firesOnTurn: number; seed: number };
/** Index -1 launches the VFX. Seal offset identifies an Apostle volley in the 12-seal layout. */
export type HeavenVolley = { seed: number; index: number; sealOffset?: number };

export const gateFlightMs = (apostles: boolean) => apostles ? APOSTLES_FLIGHT_MS : HEAVEN_GATE_FLIGHT_MS;
export const gateLaunchMs = (index: number, apostles: boolean) =>
  apostles ? index * APOSTLES_BEAT_MS : heavenGateLaunchMs(index);
export const gateImpactMs = (index: number, apostles: boolean) => gateFlightMs(apostles) + gateLaunchMs(index, apostles);
