import type { BorrowedStats, BorrowedStat } from './borrowedPowers.ts';

export const WORLD_CURSE_TYPES = ['Conquest', 'War', 'Famine', 'Death'] as const;
export type WorldCurseType = typeof WORLD_CURSE_TYPES[number];
export type WorldCurseRules = {
  stats?: BorrowedStats; openingEnergy?: number; openingDraw?: number; maxHpPercent?: number;
  battleGoldPercent?: number; cardChoices?: number; regionReroll?: true; firstRerollPenalty?: true;
  bluntPercent?: number; marchPercent?: number; firstAttackPercent?: number; killEnergy?: number;
  knockback?: true; bleed?: true; survive?: true; affliction?: Partial<Record<'burn' | 'poison' | 'hex', number>>;
};
export type WorldCurseFlags = { movedTurn?: number; marchTurn?: number; bleedTurn?: number; attacked?: true | undefined; knockback?: true | undefined; kill?: true | undefined };
export type WorldCurse = {
  id: string; family: WorldCurseType; name: string;
  benefits: readonly string[]; drawbacks: readonly string[]; glyph: string; rules: WorldCurseRules;
};

export const WORLD_CURSES = [
  { id: "curse-of-the-crown", family: "Conquest", name: "Curse of the Crown",
    benefits: ["1 opening Energy","1 opening Draw","20% victory Gold"], drawbacks: ["25% healing in battle"],
    glyph: "M5 14 3 7l6 4 3-6 3 6 6-4-2 7zM6 18h12M12 2v2", rules: {"openingEnergy":1,"openingDraw":1,"battleGoldPercent":20,"stats":{"healingPercent":-25}} },
  { id: "the-endless-march", family: "Conquest", name: "The Endless March",
    benefits: ["25% damage on the first attack after moving each turn","1 opening Draw","10% Melee damage"], drawbacks: ["2 Guard gained per card"],
    glyph: "m4 7 5 4-5 4m6-8 5 4-5 4m6-8 5 4-5 4M3 19h18", rules: {"openingDraw":1,"marchPercent":25,"stats":{"meleePercent":10,"shieldFlat":-2}} },
  { id: "blood-tithe", family: "Conquest", name: "Blood Tithe",
    benefits: ["30% victory Gold","1 card reward choice","1 card reward reroll per region"], drawbacks: ["20% max HP"],
    glyph: "M3 15h18l-3 5H6zm9-13c-2 4-5 6-5 9a5 5 0 0 0 10 0c0-3-3-5-5-9z", rules: {"battleGoldPercent":30,"cardChoices":1,"regionReroll":true,"maxHpPercent":-20} },
  { id: "siegebound-hex", family: "Conquest", name: "Siegebound Hex",
    benefits: ["20% Blunt damage","1 Knockback on the first hit that already knocks back each battle","1 opening Energy"], drawbacks: ["35% Magic damage"],
    glyph: "M4 20V6h4v4h3V6h3v4h3V6h3v14zm5 0v-5h6v5m-2-7-2-1 2-2", rules: {"bluntPercent":20,"knockback":true,"openingEnergy":1,"stats":{"magicPercent":-35}} },
  { id: "the-spurred-curse", family: "Conquest", name: "The Spurred Curse",
    benefits: ["20% damage on the first attack after moving each turn","1 opening Energy","10% Ranged damage"], drawbacks: ["25% Guard gained"],
    glyph: "M3 17h10l5-5-5-5H3m5 3 5 2-5 2m11-9 2 2-2 2", rules: {"marchPercent":20,"openingEnergy":1,"stats":{"rangePercent":10,"shieldPercent":-25}} },
  { id: "the-gilded-blight", family: "Conquest", name: "The Gilded Blight",
    benefits: ["25% victory Gold","1 card reward choice","15% Magic damage"], drawbacks: ["25% max HP"],
    glyph: "M4 9h16v11H4zm2 0 2-5h8l2 5m-6 3 2 2-2 2-2-2z", rules: {"battleGoldPercent":25,"cardChoices":1,"maxHpPercent":-25,"stats":{"magicPercent":15}} },
  { id: "the-iron-omen", family: "Conquest", name: "The Iron Omen",
    benefits: ["25% Guard gained","1 opening Draw","15% Blunt damage"], drawbacks: ["25% healing in battle"],
    glyph: "M12 3l8 4v6c0 4-4 7-8 9-4-2-8-5-8-9V7zm0 4v10m-4-6h8", rules: {"openingDraw":1,"bluntPercent":15,"stats":{"shieldPercent":25,"healingPercent":-25}} },
  { id: "the-black-diadem", family: "Conquest", name: "The Black Diadem",
    benefits: ["20% Magic damage","20% Affliction damage","1 opening Energy"], drawbacks: ["30% Melee damage"],
    glyph: "M3 8l4 3 5-8 5 8 4-3-3 11H6zm9 5-2 2 2 2 2-2z", rules: {"openingEnergy":1,"stats":{"magicPercent":20,"afflictionDamagePercent":20,"meleePercent":-30}} },
  { id: "sanguine-frenzy", family: "War", name: "Sanguine Frenzy",
    benefits: ["25% Melee damage","1 opening Energy"], drawbacks: ["25% Guard gained","20% healing in battle"],
    glyph: "M12 3c-1 4-7 8-7 12a7 7 0 1 0 14 0c0-4-5-8-7-12zm-5 13 3-3 2 3 3-4 2 2", rules: {"openingEnergy":1,"stats":{"meleePercent":25,"shieldPercent":-25,"healingPercent":-20}} },
  { id: "the-marksmans-vex", family: "War", name: "The Marksman’s Vex",
    benefits: ["20% Ranged damage","15 percentage points of Accuracy"], drawbacks: ["20% Melee damage","1 opening Draw"],
    glyph: "M4 7q15 5 10 15M4 7l10 15M5 18 19 4m-6 1 6-1-1 6", rules: {"openingDraw":-1,"stats":{"rangePercent":20,"accuracyPercent":15,"meleePercent":-20}} },
  { id: "scorched-earth", family: "War", name: "Scorched Earth",
    benefits: ["25% Burn damage","15% Magic damage"], drawbacks: ["20% max HP","20% Guard gained"],
    glyph: "M3 19h18M5 22h14M12 3c1 5-5 6-5 10a5 5 0 0 0 10 0c0-3-2-4-2-6l-2 4z", rules: {"affliction":{"burn":25},"maxHpPercent":-20,"stats":{"magicPercent":15,"shieldPercent":-20}} },
  { id: "bloodmark", family: "War", name: "Bloodmark",
    benefits: ["2 Bleed on the first attack that applies it each turn","15% Melee damage"], drawbacks: ["20% Ranged damage","25% healing in battle"],
    glyph: "m4 13 8-9m-4 14 9-11m-5 14 8-10", rules: {"bleed":true,"stats":{"meleePercent":15,"rangePercent":-20,"healingPercent":-25}} },
  { id: "the-hexbrands-vex", family: "War", name: "The Hexbrand's Vex",
    benefits: ["35% Hex damage","1 opening Draw"], drawbacks: ["20% Guard gained","20% Ranged damage"],
    glyph: "M12 2l9 5v10l-9 5-9-5V7zm-4 6 8 8m0-8-8 8", rules: {"openingDraw":1,"affliction":{"hex":35},"stats":{"shieldPercent":-20,"rangePercent":-20}} },
  { id: "the-shattered-bolt", family: "War", name: "The Shattered Bolt",
    benefits: ["30% Ranged damage","15 percentage points of Accuracy"], drawbacks: ["1 opening Energy","20% healing in battle"],
    glyph: "M3 19 10 12l1 4 10-13m-7 1 7-1-1 7", rules: {"openingEnergy":-1,"stats":{"rangePercent":30,"accuracyPercent":15,"healingPercent":-20}} },
  { id: "the-ashen-jinx", family: "War", name: "The Ashen Jinx",
    benefits: ["30% Burn damage","1 opening Energy"], drawbacks: ["15% max HP","20% Melee damage"],
    glyph: "M12 3c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-5 4-8v6zM3 22h18", rules: {"openingEnergy":1,"maxHpPercent":-15,"affliction":{"burn":30},"stats":{"meleePercent":-20}} },
  { id: "the-red-reckoning", family: "War", name: "The Red Reckoning",
    benefits: ["30% Bleed damage","15% Melee damage"], drawbacks: ["1 opening Draw","20% Guard gained"],
    glyph: "M12 3c-3 5-7 9-7 13a7 7 0 0 0 14 0c0-4-4-8-7-13zm-3 13h6", rules: {"openingDraw":-1,"stats":{"bleedDamagePercent":30,"meleePercent":15,"shieldPercent":-20}} },
  { id: "the-gnawing-curse", family: "Famine", name: "The Gnawing Curse",
    benefits: ["40% healing in battle"], drawbacks: ["25% victory Gold","15% max HP"],
    glyph: "M4 8q8 4 16 0l-3 9H7zM9 21h6m0-17-3 2-2-3", rules: {"battleGoldPercent":-25,"maxHpPercent":-15,"stats":{"healingPercent":40}} },
  { id: "the-hoarders-hex", family: "Famine", name: "The Hoarder’s Hex",
    benefits: ["2 Energy Reserve"], drawbacks: ["1 opening Energy","1 opening Draw"],
    glyph: "M6 10h12l3 4v6H3v-6zm3 0V5h6v5m-3 4v4", rules: {"openingEnergy":-1,"openingDraw":-1,"stats":{"retainEnergy":2}} },
  { id: "the-stonebread-curse", family: "Famine", name: "The Stonebread Curse",
    benefits: ["40% Guard gained"], drawbacks: ["20% healing in battle","15% Melee damage"],
    glyph: "M3 15q0-6 5-9h7q5 1 6 8v5H3zm6-8 3 5m3-5 2 5", rules: {"stats":{"shieldPercent":40,"healingPercent":-20,"meleePercent":-15}} },
  { id: "the-paupers-jinx", family: "Famine", name: "The Pauper’s Jinx",
    benefits: ["1 card reward choice"], drawbacks: ["30% victory Gold","1 reroll on the first Spoils of War reward"],
    glyph: "M8 4h8l-2 5 7 7-2 4H5l-2-4 7-7zm6 8-4 3 4 2", rules: {"firstRerollPenalty":true,"cardChoices":1,"battleGoldPercent":-30} },
  { id: "the-empty-bastion", family: "Famine", name: "The Empty Bastion",
    benefits: ["50% Guard gained"], drawbacks: ["1 opening Draw","25% victory Gold"],
    glyph: "M4 7h16v5c0 4-4 7-8 9-4-2-8-5-8-9zm4 4h8m-8 4h8", rules: {"openingDraw":-1,"battleGoldPercent":-25,"stats":{"shieldPercent":50}} },
  { id: "the-parched-vex", family: "Famine", name: "The Parched Vex",
    benefits: ["1 opening Energy"], drawbacks: ["25% healing in battle","15% max HP"],
    glyph: "M7 4h10l-2 5 3 4v6H6v-6l3-4zm2 9 4 2-2 3", rules: {"openingEnergy":1,"maxHpPercent":-15,"stats":{"healingPercent":-25}} },
  { id: "the-hollow-tithe", family: "Famine", name: "The Hollow Tithe",
    benefits: ["35% victory Gold"], drawbacks: ["20% Guard gained","20% healing in battle"],
    glyph: "M4 7h16v12H4zm3-3h10m-7 7-2 2 4 3 4-3-2-2", rules: {"battleGoldPercent":35,"stats":{"shieldPercent":-20,"healingPercent":-20}} },
  { id: "the-threadbare-curse", family: "Famine", name: "The Threadbare Curse",
    benefits: ["1 Draw each turn"], drawbacks: ["1 Energy Reserve","20% Melee damage"],
    glyph: "M6 5h9l3 3v11H6zm3 5h6m-6 4h6M3 8v13h12", rules: {"stats":{"cardsPerTurn":1,"retainEnergy":-1,"meleePercent":-20}} },
  { id: "grave-hunger", family: "Death", name: "Grave Hunger",
    benefits: ["2 Energy on your first kill each battle"], drawbacks: ["20% max HP","20% healing in battle","20% Guard gained"],
    glyph: "M6 20V8l6-5 6 5v12M3 20h18m-13-8 4 5 4-5", rules: {"killEnergy":2,"maxHpPercent":-20,"stats":{"healingPercent":-20,"shieldPercent":-20}} },
  { id: "the-rotting-curse", family: "Death", name: "The Rotting Curse",
    benefits: ["50% Affliction damage"], drawbacks: ["1 opening Draw","20% Melee damage","15% max HP"],
    glyph: "M5 11a7 7 0 1 1 14 0l-3 4v4H8v-4zm3 0h2m4 0h2m-4 1-1 2m4 2-1 3", rules: {"openingDraw":-1,"maxHpPercent":-15,"stats":{"afflictionDamagePercent":50,"meleePercent":-20}} },
  { id: "the-unburied", family: "Death", name: "The Unburied",
    benefits: ["Your first lethal hit each battle leaves you at 1 HP"], drawbacks: ["15% max HP","30% healing in battle","20% Guard gained"],
    glyph: "m8 3-4 6 2 10 6 3 6-3 2-10-4-6zM12 5l-1 7 2 2-1 7M5 7l13-3", rules: {"survive":true,"maxHpPercent":-15,"stats":{"healingPercent":-30,"shieldPercent":-20}} },
  { id: "the-last-breath-hex", family: "Death", name: "The Last-Breath Hex",
    benefits: ["50% damage on your first attack each battle"], drawbacks: ["1 opening Energy","20% healing in battle","15% max HP"],
    glyph: "M8 20h8m-4 0v-7m-3 0h6m-1-2c-3-1-4-3-1-7 0 3 3 4 2 6m-9 2H3m18-2h-3", rules: {"firstAttackPercent":50,"openingEnergy":-1,"maxHpPercent":-15,"stats":{"healingPercent":-20}} },
  { id: "the-venom-shroud", family: "Death", name: "The Venom Shroud",
    benefits: ["60% Poison damage"], drawbacks: ["20% max HP","1 opening Energy","25% healing in battle"],
    glyph: "M9 3h6m-5 0v6l-5 7v4h14v-4l-5-7V3M8 15h8m-4 2h2", rules: {"maxHpPercent":-20,"openingEnergy":-1,"affliction":{"poison":60},"stats":{"healingPercent":-25}} },
  { id: "the-gravebell-curse", family: "Death", name: "The Gravebell Curse",
    benefits: ["2 opening Draw"], drawbacks: ["20% max HP","30% victory Gold","25% Guard gained"],
    glyph: "M12 2v3m-6 12h12l-2-4V9a4 4 0 0 0-8 0v4zm4 3q2 3 4 0", rules: {"openingDraw":2,"maxHpPercent":-20,"battleGoldPercent":-30,"stats":{"shieldPercent":-25}} },
  { id: "the-pale-vex", family: "Death", name: "The Pale Vex",
    benefits: ["50% Magic damage"], drawbacks: ["20% max HP","1 opening Draw","25% Ranged damage"],
    glyph: "M12 2 9 9 2 12l7 3 3 7 3-7 7-3-7-3z", rules: {"maxHpPercent":-20,"openingDraw":-1,"stats":{"magicPercent":50,"rangePercent":-25}} },
  { id: "the-bonehammer-curse", family: "Death", name: "The Bonehammer Curse",
    benefits: ["60% Blunt damage"], drawbacks: ["20% max HP","25% Guard gained","30% healing in battle"],
    glyph: "M4 4h10v6H4zm7 6 7 8-3 3-7-8m10-6 3-3", rules: {"bluntPercent":60,"maxHpPercent":-20,"stats":{"shieldPercent":-25,"healingPercent":-30}} },
] as const satisfies readonly WorldCurse[];

export type WorldCurseId = typeof WORLD_CURSES[number]['id'];
const byId = new Map<string, WorldCurse>(WORLD_CURSES.map(curse => [curse.id, curse]));
export const worldCurseFor = (id: unknown) => typeof id === 'string' ? byId.get(id) : undefined;
export const worldCurseRules = (id: unknown): WorldCurseRules | undefined => worldCurseFor(id)?.rules;

export const WORLD_CURSE_WEIGHTS = { Conquest: 10, War: 20, Famine: 35, Death: 35 } as const;
export function worldCurseAt(familyTicket: number, curseSlot: number): WorldCurseId {
  for (const family of WORLD_CURSE_TYPES) {
    const weight = WORLD_CURSE_WEIGHTS[family];
    if (familyTicket < weight) {
      const entries = WORLD_CURSES.filter(curse => curse.family === family);
      return entries[curseSlot % entries.length]!.id;
    }
    familyTicket -= weight;
  }
  throw new RangeError('No World Curse for ticket');
}

export function mergeWorldCurseStats(base: BorrowedStats | undefined, effect: unknown): BorrowedStats | undefined {
  const stats = worldCurseRules(effect)?.stats;
  if (!stats) return base;
  const merged = { ...base };
  for (const key of Object.keys(stats) as BorrowedStat[]) merged[key] = (merged[key] ?? 0) + (stats[key] ?? 0);
  return merged;
}

/** Independently earned curses apply alongside the original Pandora curse. */
export function combineWorldCurseRules(...ids: unknown[]): WorldCurseRules | undefined {
  return [...new Set(ids)].map(worldCurseRules).reduce(mergeWorldCurseRules, undefined);
}

function mergeWorldCurseRules(a: WorldCurseRules | undefined, b: WorldCurseRules | undefined): WorldCurseRules | undefined {
  if (!a || !b) return a ?? b;
  const merged: WorldCurseRules = { ...a, ...b };
  const numeric = ['openingEnergy', 'openingDraw', 'maxHpPercent', 'battleGoldPercent', 'cardChoices', 'bluntPercent',
    'marchPercent', 'firstAttackPercent', 'killEnergy'] as const;
  for (const key of numeric) if (a[key] !== undefined && b[key] !== undefined) merged[key] = a[key] + b[key];
  const afflictions = ['burn', 'poison', 'hex'] as const;
  if (a.affliction && b.affliction) {
    merged.affliction = { ...a.affliction, ...b.affliction };
    for (const key of afflictions) if (a.affliction[key] !== undefined && b.affliction[key] !== undefined)
      merged.affliction[key] = a.affliction[key] + b.affliction[key];
  }
  return merged;
}
