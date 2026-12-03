import { CAPACITY_QUESTS } from '../../../../shared/game/capacityQuests';
import { EVENT_LIBRARY, type DevEvent } from '../../../../shared/game/eventLibrary';
import { WRATH_MEETING_REQUIREMENT } from '../../../../shared/game/sinQuests';
import { EVENT_REVIEW_DRAFTS } from './eventReviewDrafts';

export { EVENT_TYPES, EVENT_RARITIES, EVENT_TYPE_COPY, type DevEvent } from '../../../../shared/game/eventLibrary';

export const isEventDraft = (id: string): boolean =>
  id.startsWith('regional-draft-') || id.startsWith('global-draft-');

export const DEV_EVENTS: readonly DevEvent[] = [
  ...EVENT_LIBRARY.map((event): DevEvent => event.id === 'sin-wrath' ? {
    ...event, title: 'Previous Lord of Wrath', character: 'Previous Lord of Wrath', rarity: 'Legendary', type: 'Triggered',
    location: 'World Summit', trigger: 'Turn in Red Trail, then use its key at the World Summit.',
    description: WRATH_MEETING_REQUIREMENT + ' Red Trail grants the key. Defeat the Previous Lord of Wrath to earn Wraith Ender.',
  } : event),
  ...EVENT_REVIEW_DRAFTS,
  ...CAPACITY_QUESTS.map((quest): DevEvent => ({
    id: 'quest-' + quest.item.id, title: quest.title, type: 'Quest Events', art: 'shrine',
    rarity: quest.item.tier === 1 ? 'Uncommon' : quest.item.tier === 2 ? 'Rare' : 'Epic',
    location: 'Inns and chapels', description: quest.line,
    trigger: quest.requires ? 'After clearing ' + quest.requires + ' region bosses.' : 'Available from the first region.',
    choices: [{ label: 'Accept quest', detail: 'Win a battle, then return to an inn or chapel.' },
      { label: 'Claim ' + quest.item.name, detail: quest.item.description }],
  })),
  { id: 'chapel-blessing', title: 'Chapel Blessing', type: 'Triggered', rarity: 'Common', art: 'shrine', location: 'Chapels and shrines',
    description: 'At a shrine, explore or take a blessing.', choices: [
      { label: 'Explore', detail: 'Discover a quest or regular event.' },
      { label: 'Take the blessing', detail: 'Deal 25% more damage in the next two fights.' },
    ] },
  { id: 'fall-back-to-hell', title: 'Fall Back to Hell', type: 'Triggered', rarity: 'Common', art: 'hell',
    trigger: 'Lose a Story battle. Card recovery unlocks after facing a region boss in that run.', location: 'Hell',
    description: 'Wraith falls back into Hell. Choose at most one of up to five eligible cards from the fallen run. The choices cannot be rerolled.',
    choices: [{ label: 'Keep one card', detail: 'Save it to the Album.' }, { label: 'Skip', detail: 'Leave the cards behind.' }] },
  { id: 'global-draft-greeds-gaming-hall', title: 'Greed’s Gaming Hall', type: 'Global', rarity: 'Epic',
    character: 'Greed the Gold Glutton', art: 'sin-greed',
    description: 'Choose one of Greed’s four games and spend a sample token to play.',
    choices: [{ label: 'Enter the gaming hall', detail: 'Choose one table for this visit.' }] },
];
