import { CAPACITY_QUESTS, capacityQuestObjective } from '../../../../shared/game/capacityQuests';
import { EVENT_LIBRARY, type DevEvent } from '../../../../shared/game/eventLibrary';
import { SHRINE_EXPLORE_FLAVOR } from '../../../../shared/game/shrineBlessing';
import { WRATH_MEETING_REQUIREMENT } from '../../../../shared/game/sinQuests';
import { EVENT_REVIEW_DRAFTS } from './eventReviewDrafts';
import { MIND_STONE_CHOICES, MIND_STONE_INTRO, MIND_STONE_TITLE } from '../../../../shared/game/mindStone';
import { PURGATORY_ARENA_TITLE } from '../../../../shared/game/conquestAreas';

export { EVENT_TYPES, EVENT_RARITIES, EVENT_TYPE_COPY, type DevEvent } from '../../../../shared/game/eventLibrary';

export const isEventDraft = (id: string): boolean =>
  id.startsWith('regional-draft-') || id.startsWith('global-draft-');

export const LIVE_DEV_EVENTS: readonly DevEvent[] = [
  ...EVENT_LIBRARY.map((event): DevEvent => event.id === 'sin-wrath' ? {
    ...event, title: 'Previous Lord of Wrath', character: 'Previous Lord of Wrath', rarity: 'Legendary', type: 'Triggered',
    location: 'World Summit', trigger: 'Turn in Red Trail, then use its key at the World Summit.',
    description: WRATH_MEETING_REQUIREMENT + ' Red Trail grants the key. Defeat the Previous Lord of Wrath to earn Wraith Ender.',
  } : event),
  ...CAPACITY_QUESTS.map((quest): DevEvent => ({
    id: 'quest-' + quest.item.id, title: quest.title, type: 'Quest Events', art: quest.host.art,
    rarity: quest.item.tier === 1 ? 'Uncommon' : quest.item.tier === 2 ? 'Rare' : 'Epic',
    location: 'Inns and chapels', character: quest.host.name, description: quest.lines.join(' '),
    trigger: quest.requires ? 'After clearing ' + quest.requires + ' region bosses.' : 'Available from the first region.',
    choices: [{ label: 'Accept quest', detail: capacityQuestObjective(quest.item) },
      { label: 'Claim ' + quest.item.name, detail: quest.item.description }],
  })),
  { id: 'chapel-blessing', title: 'Chapel Blessing', type: 'Triggered', rarity: 'Common', art: 'shrine', location: 'Chapels and shrines',
    description: 'One lamp still burns. Behind it, the passage disappears into shadow.', choices: [
      { label: 'Explore', detail: SHRINE_EXPLORE_FLAVOR },
      { label: 'Take the blessing', detail: 'Deal 25% more damage in the next two fights.' },
    ] },
  { id: 'fall-back-to-hell', title: 'Fall Back to Hell', type: 'Triggered', rarity: 'Common', art: 'hell',
    trigger: 'Lose a Story battle. Card recovery unlocks after facing a region boss in that run.', location: 'Hell',
    description: 'Wraith falls back into Hell. Choose at most one of up to five eligible cards from the fallen run. The choices cannot be rerolled.',
    choices: [{ label: 'Keep one card', detail: 'Save it to the Hell Coffin.' }, { label: 'Skip', detail: 'Leave the cards behind.' }] },
  { id: 'mind-stone', title: MIND_STONE_TITLE, type: 'Area', rarity: 'Legendary', art: 'grave', location: PURGATORY_ARENA_TITLE,
    description: MIND_STONE_INTRO, choices: MIND_STONE_CHOICES.map(({label, flavor}) => ({ label, detail: flavor })) },
  { id: 'wishing-well', title: 'Wishing Well', type: 'Area', rarity: 'Common', art: 'shrine',
    location: 'Towns', description: 'Toss a coin into the town well and see what the water returns.',
    choices: [{ label: 'Make a wish', detail: 'One offering per town.' }, { label: 'Leave', detail: 'Keep your gold.' }] },
];

export const UNRELEASED_DEV_EVENTS: readonly DevEvent[] = [
  ...EVENT_REVIEW_DRAFTS,
  { id: 'global-draft-greeds-gaming-hall', title: 'Grumble’s Gamble', type: 'Global', rarity: 'Epic',
    character: 'Grumble', art: 'sin-greed',
    description: 'Choose one of Grumble’s four machines. Three start free; the 3×3 has a buy-in. Paid spins rise 50%.',
    choices: [{ label: 'Enter the gaming hall', detail: 'Choose one machine for this visit.' }] },
];
