// ===================================================================
// ENEMY POWER CURVE (npm run power:curve)
// Prints the locked 9-act enemy power curve from docs/BALANCING.md.
// Power is relative to a full-health Act 1 hero (1.0 = 90 power points,
// the same scale as `npm run power`).
//
// Why this shape: Slay the Spire's measured per-act growth, with the
// growth part cut by 20% so our acts climb a little gentler:
//   factor = (StS factor - 1) x 0.8 + 1
// After Act 3, each role keeps growing at its StS geometric mean.
// ===================================================================

// --- CURVE SETTINGS ---
const ACT_COUNT = 9;
const GROWTH_KEPT = 0.8;
const HERO_POWER_POINTS = 90;

/** Slay the Spire's measured per-act growth (Act 1 to 2, Act 2 to 3). */
const STS_GROWTH = {
  normal: [2.7, 3.1],
  elite: [1.9, 2.9],
  boss: [1.9, 2.3],
} as const;

type GrowthRole = keyof typeof STS_GROWTH;
const GROWTH_ROLES: readonly GrowthRole[] = ['normal', 'elite', 'boss'];
type Tier = { name: string; act1Power: number; role: GrowthRole };

/** Our five tiers, their Act 1 bands and the StS role whose growth they follow. */
const TIERS: readonly Tier[] = [
  { name: 'Grunt', act1Power: 0.08, role: 'normal' },
  { name: 'Elite', act1Power: 0.23, role: 'normal' },
  { name: 'Officer', act1Power: 0.5, role: 'elite' },
  { name: 'City Hero', act1Power: 1.0, role: 'boss' },
  { name: 'Region Boss', act1Power: 2.0, role: 'boss' },
];

// --- GROWTH MATH ---
/** Keeps only GROWTH_KEPT of the growth above x1. */
const cutGrowth = (stsFactor: number): number =>
  (stsFactor - 1) * GROWTH_KEPT + 1;

/** The StS factor for the step into act `toAct` (2..9); past Act 3 it is the geometric mean. */
const stsFactorInto = (role: GrowthRole, toAct: number): number => {
  const [first, second] = STS_GROWTH[role];
  if (toAct === 2) return first;
  if (toAct === 3) return second;
  return Math.sqrt(first * second);
};

/** Power for each act 1..ACT_COUNT, built by compounding the cut factors. */
const curveOf = (tier: Tier): number[] =>
  Array.from({ length: ACT_COUNT - 1 }, (_, i) => i + 2).reduce(
    (powers, toAct) => [
      ...powers,
      (powers.at(-1) ?? 0) * cutGrowth(stsFactorInto(tier.role, toAct)),
    ],
    [tier.act1Power]
  );

// --- OUTPUT ---
/** Two significant figures under 10, whole numbers above. */
const shortPower = (power: number): string =>
  power >= 10
    ? Math.round(power).toLocaleString('en-US')
    : String(Number(power.toPrecision(2)));

/** Whole power points with thousands separators. */
const points = (power: number): string =>
  Math.round(power * HERO_POWER_POINTS).toLocaleString('en-US');

/** One Markdown table: a row per tier, a column per act. */
const table = (title: string, cell: (power: number) => string): string => {
  const acts = Array.from({ length: ACT_COUNT }, (_, i) => `Act ${i + 1}`);
  const header = `| ${title} | ${acts.join(' | ')} |`;
  const rule = `| --- | ${acts.map(() => '---:').join(' | ')} |`;
  const rows = TIERS.map(
    (tier) => `| ${tier.name} | ${curveOf(tier).map(cell).join(' | ')} |`
  );
  return [header, rule, ...rows].join('\n');
};

/** The cut factor per step, for the doc's growth table. */
const factorTable = (): string => {
  const steps = Array.from(
    { length: ACT_COUNT - 1 },
    (_, i) => `${i + 1}→${i + 2}`
  );
  const rows = GROWTH_ROLES.map(
    (role) =>
      `| ${role} | ${steps.map((_, i) => `×${cutGrowth(stsFactorInto(role, i + 2)).toFixed(2)}`).join(' | ')} |`
  );
  return [
    `| StS role | ${steps.join(' | ')} |`,
    `| --- | ${steps.map(() => '---:').join(' | ')} |`,
    ...rows,
  ].join('\n');
};

console.log(factorTable());
console.log();
console.log(table('Tier (× hero)', shortPower));
console.log();
console.log(table('Tier (power points)', points));
