import { DECK_WAGER_CURIO_AUDIO } from './storyCurioDeckWagerAudio';
import { TIMED_CURIO_REWARD_AUDIO } from './storyCurioTimedRewardAudio';
import type { StoryCurio } from '../../shared/game/storyCurios';
import { isCorruptedStoryCurio } from '../../shared/game/storyCorruptionEvents';
import { playSound, type Sound } from './gameAudio';
import { useLocalAreaAudio } from './mapAudio';

const DEFAULT_SCENES: Record<StoryCurio['art'], string> = {
  snow: 'Snowfield', forest: 'Deep Forest', highlands: 'Volcanic Pass', roadside: 'Wayside Road',
  starfall: 'Starfall Plateau', summit: 'Mountain Pass', cathedral: 'Cathedral Nave',
  ruins: 'Ancient Ruins', dunes: 'Dune Sea', bridge: 'River Bridge',
};
const EVENT_SCENES: Partial<Record<string, string>> = {
  'curio-the-card-altar': 'Ancient Ruins', 'curio-court-of-empty-chairs': 'Cathedral Nave',
  'curio-a-petition-without-witnesses': 'Cathedral Nave', 'curio-the-blank-docket': 'Mountain Pass',
  'curio-the-blank-docket-service-stair': 'Cathedral Nave',
  'curio-trade-a-few-words': 'Marsh', 'curio-a-deck-for-the-defendant': 'Cathedral Nave',
  'curio-a-porters-last-pack': 'Mountain Pass',
  'plan-gilded-lowlands-the-debt-beneath-the-toll': 'River Bridge',
  'plan-gilded-lowlands-the-granary-under-the-river': 'Old Aqueduct',
  'curio-the-granary-under-the-river-bridge': 'River Bridge',
  'curio-the-star-heaven-miscounted-exposure': 'Starfall Plateau',
  'curio-root-that-drinks-names-cistern': 'Marsh',
  'rare-dominion-escarpment-the-one-honest-lever': 'Mines',
  'rare-dominion-escarpment-the-cold-slag-lottery': 'Dwarf Forge Hall',
  'rare-glacier-march-fish-under-glass': 'Frozen Lake',
  'rare-world-summit-the-censer-without-a-chain': 'Cathedral Nave',
  'curio-wet-mortar-verdict': 'Cathedral Nave', 'curio-the-unfiled-footprint': 'Cathedral Nave',
  'rare-glacier-march-cargo-without-waking': 'Frozen Lake',
  'epic-glacier-march-the-thaw-below': 'Frozen Lake',
  'rare-dawnfire-basin-the-pilgrims-receipt': 'Dune Sea',
  'rare-twin-eclipse-range-the-stair-is-optional': 'Mountain Pass',
  'rare-global-the-toll-of-names': 'River Bridge',
  'uncommon-gilded-lowlands-a-rent-for-the-rain': 'Old Aqueduct',
  'uncommon-gilded-lowlands-one-dry-sleeve': 'Marsh',
  'uncommon-glacier-march-the-empty-yoke': 'Snowfield',
  'curio-the-stone-brake': 'Mines', 'curio-bread-for-tomorrow': 'Old Aqueduct',
  'curio-the-water-vein': 'Oasis', 'curio-the-porters-rest': 'Mountain Pass',
  'curio-alms-below-the-gate': 'Cathedral Nave', 'curio-rain-at-the-petition-door': 'Monastery',
  'curio-the-still-kiln': 'Dwarf Forge Hall', 'curio-the-folded-fleece': 'Starfall Plateau',
  'curio-the-lock-tenders-supper': 'Old Aqueduct', 'curio-the-mittens-are-fighting': 'Snowfield',
  'curio-the-eels-trial': 'Marsh', 'uncommon-threefold-reach-the-third-witness': 'Cathedral Nave',
  'uncommon-threefold-reach-a-bench-for-the-unnamed': 'Monastery',
  'uncommon-astral-highlands-wool-on-the-north-wind': 'Starfall Plateau',
  'uncommon-gilded-lowlands-a-dry-square-of-earth': 'Marsh',
  'uncommon-gilded-lowlands-the-unmoored-toll': 'Old Aqueduct',
  'uncommon-gilded-lowlands-the-barge-oven': 'Old Aqueduct',
  'uncommon-gilded-lowlands-sedge-under-glass': 'Marsh',
};
const ACTION_CUES: Partial<Record<string, readonly (Sound | undefined)[]>> = {
  'kemor-fiery-corruption': ['burnTickA'], 'kemor-the-underseal': ['cervielSeal'],
  'curio-the-card-altar': ['burnTickA', 'remove'],
  'curio-a-petition-without-witnesses': ['remove', 'guardSet'], 'curio-the-blank-docket-service-stair': ['remove'],
  'plan-dominion-escarpment-faultline-crown': ['cervielSeal', 'wellCoin', 'bluntImpact'],
  'plan-dawnfire-basin-the-pyre-that-refused-dawn': ['magicFire', 'remove', 'fireCrashA'],
  'plan-astral-highlands-the-star-heaven-miscounted': ['cervielCrack'],
  'curio-the-star-heaven-miscounted-exposure': ['cervielSeal', 'remove'],
  'plan-veiled-wilds-the-grove-of-the-broken-halo': ['cleansePowerUp', 'cervielCrack'],
  'plan-world-summit-the-last-unmarked-door': ['cervielSeal', 'cleansePowerUp'],
  'plan-twin-eclipse-range-bridge-between-shadows': ['cloakVanish', 'pushSlide', 'remove'],
  'plan-global-the-black-auction': ['wellCoin', 'cervielSeal', 'remove'],
  'curio-trade-a-few-words': [undefined, 'remove'], 'curio-a-deck-for-the-defendant': ['remove'],
  'plan-astral-highlands-under-the-falling-star': ['meteorExplosion', 'magicArcaneHit', 'remove'],
  'plan-gilded-lowlands-the-debt-beneath-the-toll': ['wellCoin', 'cervielSeal', 'remove'],
  'plan-gilded-lowlands-the-granary-under-the-river': ['pushSlide'],
  'curio-the-granary-under-the-river-bridge': ['bucketSplash', 'pushSlide'],
  'plan-veiled-wilds-the-root-that-drinks-names': ['pushSlide'],
  'curio-root-that-drinks-names-cistern': ['remove', 'bucketSplash'],
  'plan-dawnfire-basin-the-cistern-has-two-mouths': ['pushSlide'],
  'curio-the-cistern-has-two-mouths-sluice': ['bucketSplash', 'bluntImpact'],
  'rare-dominion-escarpment-the-one-honest-lever': ['forgeHammer', undefined],
  'rare-glacier-march-fish-under-glass': ['bucketSplash', undefined],
  'plan-world-summit-the-seventh-breath': ['cervielSeal'],
  'plan-glacier-march-the-winter-storehouse': ['frostShatter', 'magicIce'],
  'curio-the-winter-storehouse-thawed': ['bucketSplash'],
  'curio-the-winter-storehouse-unstable': ['frostShatter'],
  'curio-the-seventh-breath-skywalk': ['cleansePowerUp', 'buffMajor'],
  'curio-a-porters-last-pack': ['remove'],
  'curio-wet-mortar-verdict': ['remove'], 'curio-the-unfiled-footprint': ['remove'],
  'uncommon-gilded-lowlands-a-rent-for-the-rain': [undefined, 'remove'],
  'uncommon-gilded-lowlands-one-dry-sleeve': [undefined, 'remove'],
  'uncommon-glacier-march-the-empty-yoke': [undefined, 'burnTickA'],
  'curio-the-stone-brake': ['forgeHammer', undefined],
  'curio-bread-for-tomorrow': [undefined, 'cervielCrack'],
  'curio-the-water-vein': ['bucketSplash', undefined],
  'curio-rain-at-the-petition-door': [undefined, 'bucketSplash'],
  'curio-alms-below-the-gate': ['wellCoin', undefined],
};

/** Scene-fit exploration score and bed use the existing independent volume sliders. */
export function useStoryCurioAudio(event: StoryCurio | undefined) {
  const map = event ? EVENT_SCENES[event.id] ?? DECK_WAGER_CURIO_AUDIO[event.id]?.map ?? TIMED_CURIO_REWARD_AUDIO[event.id] ?? DEFAULT_SCENES[event.art] : 'Wayside Road';
  const score = event && isCorruptedStoryCurio(event.id) ? 'Fiery Corruption' : map;
  useLocalAreaAudio(map, event !== undefined, score);
}

/** Use existing recorded cues for distinct actions rather than generic impact on every click. */
export function playStoryCurioActionCue(id: string, choice: number) {
  const cue = ACTION_CUES[id]?.[choice] ?? DECK_WAGER_CURIO_AUDIO[id]?.cues[choice];
  if (cue) playSound(cue, 1, .42);
}
