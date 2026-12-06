import type { DevEvent } from '../../../../shared/game/eventLibrary';
import type { EventRarityRoll as RatedRoll } from '../../../../shared/game/eventRarity';

export { EVENT_RARITY_ODDS, rollEventRarity } from '../../../../shared/game/eventRarity';
export type EventRarityRoll = RatedRoll<DevEvent>;
