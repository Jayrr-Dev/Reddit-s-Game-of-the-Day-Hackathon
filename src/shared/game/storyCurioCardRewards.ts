import { ALL_CARD_IDS, CAMPAIGN_CARD_REGIONS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { pickDistinct, type RngState } from './rng.ts';
import { WOLF_AT_THE_WINDOW_TRAP_IDS } from './eventCommonUtilityCards.ts';
import { isTrap } from './fieldObjects.ts';
import { starterNames, starterPool } from './starters.ts';
import type { CardRarity, CardType } from './types.ts';
import { LOOSE_RIVET_REWARD_CARDS } from './storyCurioLooseRivetRewardCards.ts';

// Quest-only also includes Sin and story quest rewards. Only these existing fixed
// Story Curio prizes are eligible for authored event-only offers. Keep bespoke
// anchors (Gravenote and Matches), Apple quests, and Sin prizes out of both pools.
const CURIO_ONLY_CARDS: ReadonlySet<CardId> = new Set([
  ...WOLF_AT_THE_WINDOW_TRAP_IDS,
  'brambleFamiliar', 'lanternWhelp', 'colossus', 'chapelSentinel', 'cinderHound', 'cinderSutures', 'hoarfrostFlask', 'starhook', 'penumbra',
]);
const STARTER_CARDS: ReadonlySet<CardId> = new Set(starterNames.flatMap(starterPool));

export const isStoryCurioAttackCard = (id: CardId): boolean => {
  const card = getCard(id);
  return card.type !== 'movement' && card.effects.some(effect => effect.kind === 'damage' || effect.kind === 'random' || effect.kind === 'reap');
};

type CardRewardSource =
  | { pool: 'standard'; candidates: readonly CardId[]; regionIndex: number }
  | { pool: 'event'; candidates: readonly CardId[] };

export type StoryCurioCardFilter = CardRewardSource & {
  rarities: readonly CardRarity[];
  types: readonly CardType[];
  /** Use the full run-owned set (current deck, stash, and other owned run cards). */
  ownedCards: readonly CardId[];
  excludeStarter?: boolean;
  requireSingleUseHealing?: true;
  requireTrap?: true;
  requireBlunt?: true;
};

/** Candidates must be authored or come from the caller's version-appropriate pool. */
export function eligibleStoryCurioCardRewards(filter: StoryCurioCardFilter): CardId[] {
  const candidates = new Set(filter.candidates);
  const owned = new Set(filter.ownedCards);
  return ALL_CARD_IDS.filter(id => {
    if (!candidates.has(id) || owned.has(id) || (filter.excludeStarter !== false && STARTER_CARDS.has(id))) return false;
    const card = getCard(id);
    if (card.trainingOnly || card.retired || card.rarity === 'basic' || card.pool === 'unit' ||
        !filter.rarities.includes(card.rarity) || !filter.types.includes(card.type)) return false;
    if (filter.requireBlunt && card.edge !== 'blunt') return false;
    if (filter.requireSingleUseHealing && (card.uses !== 1 ||
        !card.effects.some(effect => effect.kind === 'heal' && effect.amount > 0))) return false;
    if (filter.requireTrap && !card.effects.some(effect => effect.kind === 'place' && isTrap(effect.object))) return false;
    if (filter.pool === 'event') return card.questOnly === true && CURIO_ONLY_CARDS.has(id);
    return isCardInPlay(id) && (CAMPAIGN_CARD_REGIONS[id] ?? 0) <= filter.regionIndex;
  // Sort by stable card ID, independent of catalogue or caller order.
  }).sort();
}

/** With an underfilled pool, return no offer, never relax the filter or consume RNG. */
export function pickStoryCurioCardRewards(
  seed: RngState,
  filter: StoryCurioCardFilter,
  count: number,
): readonly [CardId[], RngState] {
  if (!Number.isSafeInteger(count) || count < 1) return [[], seed];
  const eligible = eligibleStoryCurioCardRewards(filter);
  return eligible.length < count ? [[], seed] : pickDistinct(seed, eligible, count);
}

// Stable authored sampling universes, deliberately separate from older utilityCard choices.
// Future catalogue additions do not join these groups automatically (run replay stability).
const STORY_CURIO_FILTERED_CARD_GROUPS = {
  poisonRare: ['greenChoir', 'streetsOfFangs', 'venomLoom'],
  poisonEpic: ['nightMarketSpill', 'daggerOrchard'],
  epicMovement: ['rimePassage', 'pilgrimsReversal', 'hellroadRush'],
  epicMovementOrGuard: ['glacierSeal', 'rimePassage', 'rampartRend', 'lastBastion', 'ruinShelter', 'pilgrimsReversal', 'hellroadRush'],
  wolfShelterTrap: WOLF_AT_THE_WINDOW_TRAP_IDS,
  looseRivetOrdinaryCommonToRare: LOOSE_RIVET_REWARD_CARDS,
  commonUtility: ['antidote', 'clearMind', 'purge', 'rushPotion'],
  uncommonUtility: ['bloodPact', 'cinderPip', 'cutpursesBreath', 'duskAmpoule', 'frostBead', 'seethe', 'swiftTonic', 'thawingSalve', 'tyrantsStance'],
  commonPotion: ['antidote', 'rushPotion'],
  commonHealingUtility: ['antidote'],
  commonSingleUseHealingUtility: ['antidote'],
  uncommonGuard: ['anvilBrace', 'ashBloom', 'bladeRecoil', 'braceTheHammer', 'coffinStep', 'coldResolve', 'counterweight', 'crowPath', 'darkBulwark', 'fenceOfSpears', 'gutterShield', 'hookAndFade', 'lastStitch', 'mirrorWard', 'nightVigil', 'quickFootwork', 'retreatingGuard', 'rimeBrace', 'ringOfRivets', 'rooksStride', 'sidewind', 'stonewardVow', 'thawingSalve', 'thinCut', 'venomFeint', 'wardensStep'],
  uncommonFrost: ['frostBead', 'iceFlurry'],
  uncommonMovement: ['backtrail', 'coffinStep', 'crowPath', 'graveRoad', 'hookAndFade', 'quickFootwork', 'retreatingGuard', 'rooksStride', 'sidewind'],
  rarePoison: ['greenChoir', 'streetsOfFangs', 'venomLoom'],
  ordinaryRare: ['ascendance', 'ashenCrossing', 'ballistaThread', 'bastionDraught', 'blackbriarNeedle', 'blackwoodSalvo', 'bloodmossTonic', 'breachRelay', 'breakTheCircle', 'broadheadFan', 'candleWard', 'conductorsRod', 'convergence', 'crimsonLedger', 'darkRenewal', 'divergence', 'emberCask', 'furnaceGust', 'furnacePsalm', 'galeTonic', 'glacierLance', 'gravePact', 'gravebladePursuit', 'gravestoneStamp', 'greenChoir', 'guardbreakerStance', 'hammerPursuit', 'hookAndSever', 'horizonPuncture', 'keepTheGate', 'lastFooting', 'lastIncision', 'massDisrupt', 'noondayCrosshair', 'oathUnmade', 'pillarHold', 'rainOfCoals', 'restoreBreath', 'returnOfTheScythe', 'returnToTheWound', 'ridgeburst', 'rimeGlobe', 'saintsplitterShaft', 'siegeBlast', 'siegeChoir', 'skirmishersArc', 'skyAnchor', 'skycoil', 'sootcapCenser', 'starlessAperture', 'steelReprisal', 'stormLantern', 'stormLink', 'streetsOfFangs', 'suturePsalm', 'thornMail', 'threefoldEdict', 'turnTheCorner', 'undyingHatred', 'veilbreakerCut', 'vengeance', 'venomLoom', 'wardbreaker', 'wayfarersReserve', 'wraithLure'],
  rareSupport: ['ascendance', 'ashenCrossing', 'bastionDraught', 'bloodmossTonic', 'breachRelay', 'breakTheCircle', 'candleWard', 'darkRenewal', 'galeTonic', 'gravePact', 'guardbreakerStance', 'keepTheGate', 'lastFooting', 'pillarHold', 'restoreBreath', 'returnToTheWound', 'suturePsalm', 'thornMail', 'turnTheCorner'],
  rareBlunt: ['gravestoneStamp', 'hammerPursuit', 'siegeBlast', 'siegeChoir', 'steelReprisal', 'undyingHatred'],
  rareMelee: ['crimsonLedger', 'gravebladePursuit', 'gravestoneStamp', 'greenChoir', 'hammerPursuit', 'hookAndSever', 'lastIncision', 'returnOfTheScythe', 'siegeBlast', 'siegeChoir', 'steelReprisal', 'streetsOfFangs', 'undyingHatred', 'veilbreakerCut', 'venomLoom', 'wardbreaker'],
  rareGuard: ['ashenCrossing', 'bastionDraught', 'breakTheCircle', 'gravestoneStamp', 'guardbreakerStance', 'keepTheGate', 'pillarHold', 'restoreBreath', 'steelReprisal', 'thornMail', 'threefoldEdict', 'turnTheCorner', 'veilbreakerCut'],
  rareMagic: ['candleWard', 'conductorsRod', 'darkRenewal', 'furnaceGust', 'furnacePsalm', 'glacierLance', 'rainOfCoals', 'restoreBreath', 'skyAnchor', 'skycoil', 'starlessAperture', 'stormLink', 'suturePsalm', 'threefoldEdict'],
  uncommonMagic: ['ashBloom', 'briarRemedy', 'chainStarter', 'cinderwake', 'coalShower', 'copperWake', 'dispel', 'feverbreak', 'fleshBind', 'hearthThief', 'hourglassBolt', 'iceFlurry', 'kickTheBrazier', 'lastStitch', 'mercyDraught', 'nightVigil', 'overcharge', 'rattleflash', 'relayArc', 'scorchline', 'shadowBarrage', 'siphonBolt', 'soulLance', 'starLance', 'stormFront', 'unweave', 'warmAsh'],
  utilityCommonToRare: ['antidote', 'ascendance', 'bastionDraught', 'bloodPact', 'bloodmossTonic', 'cinderPip', 'clearMind', 'cutpursesBreath', 'duskAmpoule', 'emberCask', 'frostBead', 'galeTonic', 'purge', 'rimeGlobe', 'rushPotion', 'seethe', 'sootcapCenser', 'stormLantern', 'swiftTonic', 'thawingSalve', 'tyrantsStance', 'vengeance'],
  utilityUncommonToRare: ['ascendance', 'bastionDraught', 'bloodPact', 'bloodmossTonic', 'cinderPip', 'cutpursesBreath', 'duskAmpoule', 'emberCask', 'frostBead', 'galeTonic', 'rimeGlobe', 'seethe', 'sootcapCenser', 'stormLantern', 'swiftTonic', 'thawingSalve', 'tyrantsStance', 'vengeance'],
  ordinaryEpic: ['arcaneCascade', 'bloodDue', 'bloodTithe', 'bloodwell', 'carrionRain', 'cataclysm', 'chainOfMisfortune', 'crimsonSever', 'crownOfCinders', 'daggerOrchard', 'decimate', 'eightRookVolley', 'fieldRation', 'fulgurHarpoon', 'funeralStar', 'gallowsReversal', 'glacierSeal', 'gravewindBallista', 'hellroadRush', 'kindlyDarkness', 'lastBastion', 'nightMarketSpill', 'pilgrimsReversal', 'rampartRend', 'regenerateFlesh', 'rimePassage', 'ruinShelter', 'runawayAnvil', 'steadyHand', 'sunderSigil', 'thornstepMassacre', 'threefoldSight', 'thunderAssembly', 'thunderheadArrow', 'wardplateRetort', 'warpathEdge', 'widowsQuiver'],
  finiteRareUtility: ['ascendance', 'bastionDraught', 'bloodmossTonic', 'emberCask', 'galeTonic', 'rimeGlobe', 'sootcapCenser', 'stormLantern', 'vengeance'],
  ordinaryUncommonToRare: ['anvilBrace', 'ascendance', 'ashBloom', 'ashenCrossing', 'backtrail', 'ballistaThread', 'bane', 'bastionDraught', 'bellringer', 'blackbriarNeedle', 'blackwoodSalvo', 'bladeRecoil', 'bleedingBookmark', 'bloodPact', 'bloodmossTonic', 'bodkinLine', 'braceTheHammer', 'breachRelay', 'breakTheCircle', 'briarRemedy', 'broadheadFan', 'brokenScabbard', 'bulkSmash', 'candleWard', 'carrionSight', 'chainStarter', 'cinderHook', 'cinderPip', 'cinderwake', 'coalRam', 'coalShower', 'coffinStep', 'coldResolve', 'conductorsRod', 'convergence', 'copperWake', 'counterweight', 'crimsonLedger', 'crowPath', 'cutpursesBreath', 'darkBulwark', 'darkRenewal', 'dispel', 'divergence', 'drain', 'duskAmpoule', 'emberCask', 'fenceOfSpears', 'feverbreak', 'fleshBind', 'forcePull', 'forcePush', 'frostBead', 'furnaceGust', 'furnacePsalm', 'galeTonic', 'gallowsLongbow', 'ghostMarket', 'glacierLance', 'glassEye', 'gravePact', 'graveRoad', 'gravebladePursuit', 'gravestoneStamp', 'graveyardSwing', 'greenChoir', 'groundedBolt', 'guardbreakerStance', 'gutterShield', 'hammerPursuit', 'hearthThief', 'hemorrhage', 'hookAndFade', 'hookAndSever', 'horizonPuncture', 'hourglassBolt', 'iceFlurry', 'impale', 'improvisedShot', 'instinct', 'keepTheGate', 'kickTheBrazier', 'lanternShot', 'lastFooting', 'lastIncision', 'lastStitch', 'longstrideCleave', 'massDisrupt', 'mercyDraught', 'mirrorWard', 'momentumSlice', 'nightVigil', 'noondayCrosshair', 'oathUnmade', 'overcharge', 'pillarHold', 'plague', 'plateArmor', 'quickFootwork', 'rainOfCoals', 'rainOfThorns', 'ramsFollowthrough', 'ratsBanquet', 'rattleflash', 'razorsReturn', 'reap', 'reaversGrip', 'relayArc', 'restoreBreath', 'retreatingGuard', 'returnOfTheScythe', 'returnToTheWound', 'ridgeburst', 'riftHook', 'rimeBrace', 'rimeGlobe', 'ringOfRivets', 'rollingQuiver', 'rookVolley', 'rooksStride', 'ruin', 'sableFletch', 'saintsplitterShaft', 'sap', 'scorchline', 'scramble', 'secondIncision', 'seethe', 'shadowBarrage', 'sharpshooter', 'shieldlash', 'sidewind', 'siegeBlast', 'siegeChoir', 'siegeHook', 'siphonArrow', 'siphonBolt', 'skirmishersArc', 'skyAnchor', 'skycoil', 'slabDriver', 'slipskin', 'sootcapCenser', 'soulLance', 'splitNock', 'staggerFan', 'starLance', 'starlessAperture', 'steelReprisal', 'stonewardVow', 'stormFront', 'stormLantern', 'stormLink', 'stormOfBlades', 'streetsOfFangs', 'suturePsalm', 'swiftTonic', 'thawingSalve', 'thinCut', 'thornMail', 'thornwind', 'threadOfBlood', 'threefoldEdict', 'throatward', 'tombstoneJab', 'turnTheCorner', 'tyrantsStance', 'undyingHatred', 'unweave', 'veilbreakerCut', 'vengeance', 'venomFeint', 'venomLoom', 'venomPockets', 'wardbreaker', 'wardensStep', 'warmAsh', 'watchtowerVolley', 'wayfarersReserve', 'weakeningGaze', 'windReadArrow', 'witherTheRoots', 'wolfswoodReload', 'wraithLure', 'wraithsAdvance'],
} as const satisfies Record<string, readonly CardId[]>;
export type StoryCurioFilteredCardGroup = keyof typeof STORY_CURIO_FILTERED_CARD_GROUPS;

/** Return a frozen, exact group for the existing eligibility and seeded roll pipeline. */
export function storyCurioFilteredCardFilter(group: StoryCurioFilteredCardGroup, regionIndex: number,
  ownedCards: readonly CardId[]): StoryCurioCardFilter {
  const candidates = STORY_CURIO_FILTERED_CARD_GROUPS[group];
  if (group === 'wolfShelterTrap') return { pool: 'event', candidates, ownedCards,
    rarities: ['uncommon'], types: ['utility'], requireTrap: true };
  if (group === 'looseRivetOrdinaryCommonToRare') return { pool: 'standard', candidates, regionIndex, ownedCards,
    rarities: ['common', 'uncommon', 'rare'], types: candidates.map(id => getCard(id).type) };
  if (group === 'rareBlunt') return { pool: 'standard', candidates, regionIndex, ownedCards, rarities: ['rare'], types: ['melee'], requireBlunt: true };
  if (group === 'commonSingleUseHealingUtility') return { pool: 'standard', candidates, regionIndex, ownedCards,
    rarities: ['common'], types: ['utility'], requireSingleUseHealing: true };
  return { pool: 'standard', candidates, regionIndex, ownedCards,
    rarities: candidates.map(id => getCard(id).rarity), types: candidates.map(id => getCard(id).type) };
}
