import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { CardId } from './cards.ts';
import type { ChainDefinition } from './storyCurioChains.ts';

const ENTRY = 'plan-global-the-price-of-going-back';
const TOLL = 'curio-price-of-going-back-mirror-toll';
const shared = { title: 'The Price of Going Back', rarity: 'Legendary', art: 'roadside', artLighting: 'dusk', since, outsideFinale: true } as const;

export const PRICE_OF_GOING_BACK_CHAIN: ChainDefinition = {
  id: ENTRY,
  entry: {
    duskOnly: true, ordinaryOnly: true,
    event: { ...shared, id: ENTRY, description: 'The road behind you is shorter in the mirror.',
      choices: [{ label: 'Carry the Mirror Shard', detail: '', outcome: 'The shard catches a strip of road that is no longer behind you.', effect: { kind: 'none' } }] },
    choices: { 0: { kind: 'pending', stageId: TOLL } },
  },
  followUps: [{
    ordinaryOnly: true,
    event: { ...shared, id: TOLL, description: 'The silver frame is waiting in the middle of the road.',
      choices: [
        { label: 'Keep Only Your Strongest', detail: '', outcome: 'Five reflections stay upright. The rest are gone before the glass touches the road.', effect: { kind: 'keepFive' } },
        { label: "Break the Mirror's Frame", detail: '', outcome: 'The frame breaks first. The pieces settle into shapes you do not recognize.', destroyCopies: { count: 3, eligibility: 'epicPlus' }, effect: { kind: 'mirrorRebirth' } },
      ],
    },
    choices: { 0: { kind: 'end' }, 1: { kind: 'end' } },
  }],
};

// Standard playable v52 Epic/Legendary snapshot; future additions cannot reroll old mirrors.
export const MIRROR_REBIRTH_POOL = [
  'arcaneCascade', 'berserker', 'blackHour', 'bloodDue', 'bloodTithe', 'bloodwell', 'carrionRain', 'cataclysm',
  'chainOfMisfortune', 'chaosBarrage', 'crimsonSever', 'crosswindStep', 'crownEtching', 'crownOfCinders',
  'cycloneCleave', 'daggerOrchard', 'decimate', 'doom', 'eightRookVolley', 'emberRune', 'fieldRation',
  'fulgurHarpoon', 'funeralStar', 'gallowsReversal', 'glacierSeal', 'gravewindBallista', 'hellroadRush',
  'ironAdvance', 'kindlyDarkness', 'lastBastion', 'lifeThread', 'mendingWax', 'nightMarketSpill',
  'nightshadeDance', 'oathOfStone', 'pilgrimStep', 'pilgrimsReversal', 'processionOfKnives', 'rampartRend',
  'redRefrain', 'regenerateFlesh', 'rimePassage', 'ruinShelter', 'runawayAnvil', 'saintWard', 'starheartElixir',
  'steadyHand', 'stormBrand', 'stormPiercer', 'sunderSigil', 'sunderingBlow', 'sunspike', 'thornstepMassacre',
  'threefoldSight', 'thunderAssembly', 'thunderBulwark', 'thunderheadArrow', 'wardScript', 'wardplateRetort',
  'warpathEdge', 'whiteout', 'widowsQuiver', 'winterTithe', 'winterbindArrow', 'wraithFlamelance',
] as const satisfies readonly CardId[];
