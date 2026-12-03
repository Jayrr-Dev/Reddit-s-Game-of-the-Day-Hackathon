import { STORY_CURIO_GROUP_1 } from './storyCuriosData1.ts';
import { STORY_CURIO_GROUP_2 } from './storyCuriosData2.ts';
import { STORY_CURIO_GROUP_3 } from './storyCuriosData3.ts';
import { STORY_CURIO_GROUP_4 } from './storyCuriosData4.ts';
import { STORY_CURIO_GROUP_5 } from './storyCuriosData5.ts';
import type { CardId } from './cards.ts';
import type { EventRarity } from './eventRarity.ts';
import type { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';

type CurioArt = 'snow' | 'forest' | 'highlands' | 'roadside' | 'starfall' | 'summit' | 'cathedral' | 'ruins' | 'dunes';
export type CurioCost = { kind: 'gold' | 'hp'; amount: number };
export type StoryCurioChoice = { label: string; detail: string; effect: { kind: 'card'; card: CardId } | { kind: 'heal' | 'gold' | 'bless'; amount: number }; outcome: string; cost?: CurioCost };
export type StoryCurio = { id: string; title: string; rarity: EventRarity; art: CurioArt; description: string; region?: typeof CAMPAIGN_REGION_NAMES[number]; choices: readonly [StoryCurioChoice, StoryCurioChoice] };
const rows = new Map<string, StoryCurio>();

/** Known stakes are public; outcomes appear after commitment. */
export function storyCurioChoiceDetail(choice: StoryCurioChoice) {
  const cost = choice.cost;
  return [choice.detail, cost ? 'Spend ' + cost.amount + (cost.kind === 'gold' ? ' Gold.' : '% of max HP.') : ''].filter(Boolean).join(' ');
}

/** Round HP costs consistently for preview and Story. */
export const storyCurioHpCost = (maxHp: number, amount: number) => Math.max(1, Math.ceil(maxHp * amount / 100));

export const STORY_CURIOS: readonly StoryCurio[] = [...STORY_CURIO_GROUP_1, ...STORY_CURIO_GROUP_2, ...STORY_CURIO_GROUP_3, ...STORY_CURIO_GROUP_4, ...STORY_CURIO_GROUP_5];
for (const entry of STORY_CURIOS) rows.set(entry.id, entry);
/** Look up an encounter by stable ID. */
export const storyCurioFor = (id: string) => rows.get(id);
