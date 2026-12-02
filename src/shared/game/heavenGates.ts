/** Gates of Heaven: one delayed hazard and its deterministic volley. */
export const HEAVEN_GATES_NAME = 'Gates of Heaven';
export const HEAVEN_GATES_SIGIL_COUNT = 50;
export const HEAVEN_GATES_PROJECTILE_COUNT = 20;
export const HEAVEN_GATES_DELAY = 3;
export const HEAVEN_GATES_MIN_DAMAGE = 3;
export const HEAVEN_GATES_MAX_DAMAGE = 7;
export const HEAVEN_GATES_ELEMENT = 'fire';
export const HEAVEN_GATES_MIN_BURN = 2;
export const HEAVEN_GATES_MAX_BURN = 3;
export const heavenGateBurn = (index: number) => index % 2 === 0 ? HEAVEN_GATES_MIN_BURN : HEAVEN_GATES_MAX_BURN;
export const HEAVEN_GATE_FLIGHT_MS = 340;
const GATE_BEAT_MS = 58;
const GATE_BURST_SIZE = 5;
const GATE_BREATH_MS = 36;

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
