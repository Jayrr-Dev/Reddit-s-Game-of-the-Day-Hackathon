import { EVENT_TYPES, type DevEvent } from '../../../../shared/game/eventLibrary.ts';
import { CORRUPTED_KEY_CURIO_ID, FIERY_CORRUPTION_CURIOS } from '../../../../shared/game/storyCurioFieryCorruption.ts';
import { KEMOR_QUEST_GATE } from '../../../../shared/game/storyCurioKemor.ts';

export const CORRUPTED_EVENTS = 'Corrupted Events';
type LibrarySection = DevEvent['type'] | typeof CORRUPTED_EVENTS;
const SECTION_ORDER: readonly LibrarySection[] = EVENT_TYPES.flatMap<LibrarySection>(type =>
  type === 'Triggered' ? [CORRUPTED_EVENTS, type] : [type]);

const corruptedIds = new Set([CORRUPTED_KEY_CURIO_ID, KEMOR_QUEST_GATE, ...FIERY_CORRUPTION_CURIOS.map(event => event.id)]);

/** Developer Tools grouping only. Runtime pool and trigger types never change. */
export const devEventSectionOf = (row: DevEvent): LibrarySection =>
  corruptedIds.has(row.id) ? CORRUPTED_EVENTS : row.type;

export const groupDevEventsBySection = (rows: readonly DevEvent[]) =>
  SECTION_ORDER.map(type => ({ type, group: rows.filter(row => devEventSectionOf(row) === type) }))
    .filter(({ group }) => group.length > 0);
