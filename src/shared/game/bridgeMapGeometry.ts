// --- CROSSING DISPLAY GEOMETRY ---
import type { AreaMapNode } from './areaMap.ts';

// The encounter occupies the deck; the shared far-bank approach precedes the fork.
const CROSSING = { center: 50, deckEncounter: 70, secondEncounter: 83, skirmish: 35, destination: 14, commonRoom: 18 } as const;

/** Projects existing IDs onto the bridge and solid far bank without changing route rules. */
export function bridgeMapNodes(nodes: readonly AreaMapNode[]): AreaMapNode[] {
  const battles = nodes.filter(node => node.kind === 'battle');
  const common = nodes.filter(node => node.kind !== 'battle' && node.fork === undefined);
  return nodes.map(node => {
    if (node.kind === 'battle') return { ...node, x: CROSSING.center,
      y: battles.length === 1 ? CROSSING.deckEncounter : node.battle === 0 ? CROSSING.secondEncounter : CROSSING.deckEncounter - 13 };
    if (node.fork !== undefined) return { ...node, y: node.kind === 'skirmish' ? CROSSING.skirmish : CROSSING.destination };
    return { ...node, x: common.length === 1 ? CROSSING.center : 20 + common.indexOf(node) * 60 / (common.length - 1), y: CROSSING.commonRoom };
  });
}
