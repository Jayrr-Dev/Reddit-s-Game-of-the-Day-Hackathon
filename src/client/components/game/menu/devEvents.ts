import { EVENT_LIBRARY, type DevEvent } from '../../../../shared/game/eventLibrary';
import { EVENT_REVIEW_DRAFTS } from './eventReviewDrafts';

export { EVENT_TYPES, EVENT_RARITIES, EVENT_TYPE_COPY, type DevEvent } from '../../../../shared/game/eventLibrary';

export const isEventDraft = (id: string): boolean =>
  id.startsWith('regional-draft-') || id.startsWith('global-draft-');

export const DEV_EVENTS: readonly DevEvent[] = [
  ...EVENT_LIBRARY.map((event): DevEvent => event.id === 'sin-wrath' ? {
    ...event, title: 'Previous Lord of Wrath', character: 'Previous Lord of Wrath', rarity: 'Legendary', type: 'Triggered',
    location: 'World Summit', trigger: 'Turn in Ashes to Ashes after completing Red Trail.',
    description: 'Complete his quest line to receive an invitation to The Seventh Seal.',
  } : event),
  ...EVENT_REVIEW_DRAFTS,
  { id: 'global-draft-greeds-gaming-hall', title: 'Greed’s Gaming Hall', type: 'Global', rarity: 'Epic',
    character: 'Greed the Gold Glutton', art: 'sin-greed',
    description: 'Choose one of Greed’s four games and spend a sample token to play.',
    choices: [{ label: 'Enter the gaming hall', detail: 'Choose one table for this visit.' }] },
];
