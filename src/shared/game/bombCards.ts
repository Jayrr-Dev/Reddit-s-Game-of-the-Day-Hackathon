import type { CardDef, CardEffect } from './types.ts';

export const PLACED_BOMBS = {
  emberCask: { name: 'Ember Cask', triggerHits: 3, onDeath: { kind: 'damage', amount: 13, target: 'line' }, element: 'fire', status: 'burn', stacks: 4 },
  rimeGlobe: { name: 'Rime Globe', triggerHits: 2, onDeath: { kind: 'damage', amount: 8, target: 'adjacent' }, element: 'ice', status: 'frost', stacks: 8 },
  stormLantern: { name: 'Storm Lantern', triggerHits: 3, onDeath: { kind: 'damage', amount: 0, target: 'adjacent' }, element: 'lightning', status: 'shock', stacks: 6 },
  sootcapCenser: { name: 'Sootcap Censer', triggerHits: 2, onDeath: { kind: 'damage', amount: 0, target: 'adjacent' }, status: 'weaken', stacks: 4 },
} as const;
export type PlacedBombId = keyof typeof PLACED_BOMBS;

export function placedBombOf(id: string, legacyStormLantern = false) {
  if (id === 'stormLantern' && legacyStormLantern) return { ...PLACED_BOMBS.stormLantern, stacks: 3 };
  return id === 'emberCask' || id === 'rimeGlobe' || id === 'stormLantern' || id === 'sootcapCenser' ? PLACED_BOMBS[id] : undefined;
}

const utility = (name: string, cost: number, rarity: CardDef['rarity'], effects: readonly CardEffect[]): CardDef => ({
  name, type: 'utility', pool: 'player', cost, rarity, effects, keywords: ['exhaust'], uses: 3, fixedUses: true, reach: false, targets: 1,
});
const planted = (id: PlacedBombId, cost: number, rarity: CardDef['rarity']) =>
  utility(PLACED_BOMBS[id].name, cost, rarity, [{ kind: 'place', object: id, count: 1 }]);
const mini = (name: string, amount: number, effect: CardEffect) =>
  utility(name, 1, 'uncommon', [{ kind: 'damage', amount, hits: 1, target: 'one' }, effect]);

/** Planted bombs count down to a blast; mini bombs choose a single enemy. */
export const BOMB_CARDS = {
  emberCask: planted('emberCask', 2, 'rare'),
  rimeGlobe: planted('rimeGlobe', 2, 'rare'),
  stormLantern: planted('stormLantern', 2, 'rare'),
  sootcapCenser: planted('sootcapCenser', 1, 'rare'),
  cinderPip: mini('Cinder Pip', 7, { kind: 'burn', amount: 2, target: 'one' }),
  frostBead: mini('Rime Charge', 3, { kind: 'frost', amount: 12, target: 'one' }),
  duskAmpoule: mini('Dusk Ampoule', 4, { kind: 'weaken', amount: 3, target: 'one' }),
} as const;
