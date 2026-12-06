import { EVENT_TYPES, type DevEvent } from '../../../../shared/game/eventLibrary.ts';
import { isCorruptedStoryCurio } from '../../../../shared/game/storyCorruptionEvents.ts';

export const CORRUPTED_EVENTS = 'Corrupted Events';
type LibrarySection = DevEvent['type'] | typeof CORRUPTED_EVENTS;
const SECTION_ORDER: readonly LibrarySection[] = EVENT_TYPES.flatMap<LibrarySection>(type =>
  type === 'Triggered' ? [CORRUPTED_EVENTS, type] : [type]);

/** Developer Tools grouping only. Runtime pool and trigger types never change. */
export const devEventSectionOf = (row: DevEvent): LibrarySection =>
  isCorruptedStoryCurio(row.id) ? CORRUPTED_EVENTS : row.type;

export const groupDevEventsBySection = (rows: readonly DevEvent[]) =>
  SECTION_ORDER.map(type => ({ type, group: rows.filter(row => devEventSectionOf(row) === type) }))
    .filter(({ group }) => group.length > 0);
