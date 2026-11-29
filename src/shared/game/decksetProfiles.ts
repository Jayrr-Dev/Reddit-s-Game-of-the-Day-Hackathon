import { getCard, isCardInPlay, type CardId } from './cards.ts';
import { isUniqueCard } from './unique.ts';

type Recipe = readonly (readonly [CardId, number])[];

/** Battle builds are deliberate lists, not a dump of the catalog. */
const PROFILES = {
  archerSet: {
    legends: ['sunspike', 'winterbindArrow', 'fulgurHarpoon'],
    synergy: ['swiftTonic', 'foldingGuard', 'coldResolve', 'hookAndFade', 'skyAnchor', 'unweave', 'cinderWard', 'clearMind', 'thawingSalve'],
    recipe: [['arrowShot',2],['barbedVolley',2],['spiteBolt',2],['groundedBolt',1],['sharpshooter',1],['siphonArrow',2],['swiftTonic',1],['coldResolve',2],['cinderWard',1],['clearMind',1],['unweave',1],['skyAnchor',1],['sunspike',1],['winterbindArrow',1],['fulgurHarpoon',1]],
  },
  meleeSet: {
    legends: ['cycloneCleave', 'decimate', 'sunderingBlow'],
    synergy: ['foldingGuard','coldResolve','hookAndFade','thawingSalve','skyAnchor','unweave','swiftTonic','clearMind'],
    recipe: [['quickJab',2],['flurry',2],['wardbreaker',2],['impale',1],['bulkSmash',1],['drain',2],['coldResolve',2],['foldingGuard',1],['hookAndFade',1],['skyAnchor',1],['swiftTonic',1],['cinderWard',1],['cycloneCleave',1],['decimate',1],['sunderingBlow',1]],
  },
  magicSet: {
    legends: ['cataclysm', 'crownOfCinders', 'glacierSeal'],
    synergy: ['foldingGuard','coldResolve','clearMind','thawingSalve','hookAndFade','swiftTonic','groundedBolt','cinderWard'],
    recipe: [['starLance',2],['wardingBolt',2],['starLance',1],['siphonBolt',3],['cinderWard',1],['coldResolve',1],['groundedBolt',1],['swiftTonic',1],['skyAnchor',1],['groundedBolt',1],['unweave',1],['cinderWard',1],['coldResolve',1],['cataclysm',1],['crownOfCinders',1],['glacierSeal',1]],
  },
  cursedSet: {
    legends: ['doom', 'winterTithe', 'stormBrand'],
    synergy: ['foldingGuard','coldResolve','clearMind','thawingSalve','hookAndFade','swiftTonic','groundedBolt','unweave','skyAnchor'],
    recipe: [['mourningCurse',2],['whisperHex',2],['reap',1],['beckon',1],['weakeningGaze',1],['witherTheRoots',2],['convergence',1],['massDisrupt',1],['coldResolve',2],['cinderWard',1],['unweave',1],['siphonBolt',1],['groundedBolt',1],['doom',1],['winterTithe',1],['stormBrand',1]],
  },
  guardSet: {
    legends: ['thunderBulwark', 'saintWard', 'oathOfStone'],
    synergy: ['spikedGuard','wardingBolt','sneer','retreatingShot','hookAndFade','swiftTonic','purge','wardRune','clearMind','darkRenewal','skyAnchor','siphonBolt','wardbreaker','healingPotion'],
    recipe: [['foldingGuard',2],['coldResolve',2],['bulwark',1],['standFirm',1],['spikedGuard',1],['retreatingShot',1],['wardbreaker',2],['drain',2],['starLance',2],['cinderWard',1],['skyAnchor',1],['swiftTonic',1],['thunderBulwark',1],['saintWard',1],['oathOfStone',1]],
  },
  movementSet: {
    legends: ['pilgrimStep', 'ironAdvance', 'crosswindStep'],
    synergy: ['repulse','spikedGuard','retreatingShot','bulkSmash','beckon','ruin','convergence','divergence','skyAnchor','wardbreaker','siegeHook','forcePull','forcePush','coldResolve','clearMind','swiftTonic','thawingSalve','foldingGuard'],
    recipe: [['chargeForward',1],['jump',1],['hookAndFade',2],['quickFootwork',1],['evasiveStep',1],['retreatingShot',2],['wardbreaker',2],['coldResolve',2],['starLance',1],['siegeHook',1],['skyAnchor',1],['drain',2],['pilgrimStep',1],['ironAdvance',1],['crosswindStep',1]],
  },
  imbueSet: {
    legends: ['lifeThread', 'crownEtching', 'wardScript'],
    synergy: ['arrowShot','arcaneBolt','backhand','foldingGuard','twinDaggers','quickJab','spiteBolt','flurry','coldResolve','swiftTonic','groundedBolt','unweave','starLance','wardbreaker','skyAnchor','cinderWard'],
    recipe: [['holdFast',1],['keenEdge',1],['wardRune',1],['purifyingRune',1],['wardbreaker',2],['flurry',2],['quickJab',2],['starLance',2],['drain',1],['coldResolve',2],['skyAnchor',1],['groundedBolt',1],['lifeThread',1],['crownEtching',1],['wardScript',1]],
  },
  otherSet: {
    legends: ['berserker', 'steadyHand', 'fieldRation'],
    synergy: ['foldingGuard','coldResolve','mend','darkRenewal','thawingSalve','hookAndFade','unweave','darkSurge','battleFury','weakeningGaze','wardingBolt','quickJab','starLance','cinderWard','skyAnchor','standFirm','groundedBolt'],
    recipe: [['quickJab',2],['wardbreaker',2],['drain',2],['starLance',1],['siphonBolt',1],['coldResolve',2],['cinderWard',1],['swiftTonic',1],['clearMind',1],['unweave',1],['hookAndFade',1],['skyAnchor',1],['groundedBolt',1],['berserker',1],['steadyHand',1],['fieldRation',1]],
  },
  fireSet: {
    legends: ['cataclysm', 'crownOfCinders', 'sunspike'],
    synergy: ['cinderWard','coldResolve','foldingGuard','darkSurge','swiftTonic','groundedBolt','unweave','skyAnchor','witherTheRoots','hookAndFade','siphonBolt','seethe'],
    recipe: [['emberArrow',2],['hexfire',2],['chaosBolt',2],['sear',1],['emberRune',1],['foldingGuard',1],['coldResolve',2],['cinderWard',1],['unweave',1],['witherTheRoots',1],['groundedBolt',1],['skyAnchor',1],['siphonBolt',1],['cataclysm',1],['crownOfCinders',1],['sunspike',1]],
  },
  frostSet: {
    legends: ['winterbindArrow', 'glacierSeal', 'winterTithe'],
    synergy: ['coldResolve','clearMind','foldingGuard','thawingSalve','groundedBolt','hookAndFade','witherTheRoots','unweave','skyAnchor','swiftTonic','standFirm','cinderWard','siegeHook'],
    recipe: [['frostBolt',2],['rimeArrow',2],['starLance',2],['whiteout',1],['coldResolve',2],['foldingGuard',1],['cinderWard',1],['hookAndFade',1],['unweave',1],['groundedBolt',1],['skyAnchor',1],['siphonBolt',2],['winterbindArrow',1],['glacierSeal',1],['winterTithe',1]],
  },
  lightningSet: {
    legends: ['fulgurHarpoon', 'stormBrand', 'thunderBulwark'],
    synergy: ['coldResolve','foldingGuard','groundedBolt','hookAndFade','witherTheRoots','unweave','skyAnchor','swiftTonic','cinderWard','darkSurge'],
    recipe: [['stormArrow',2],['forkedBolt',2],['wardingBolt',2],['overcharge',1],['serratedSlash',1],['coldResolve',2],['siphonBolt',2],['unweave',1],['groundedBolt',1],['skyAnchor',1],['witherTheRoots',1],['cinderWard',1],['fulgurHarpoon',1],['stormBrand',1],['thunderBulwark',1]],
  },
  healingSet: {
    legends: ['saintWard', 'pilgrimStep', 'lifeThread'],
    synergy: ['coldResolve','foldingGuard','thawingSalve','clearMind','purge','cinderWard','swiftTonic','unweave','skyAnchor','wardbreaker','groundedBolt'],
    recipe: [['siphonArrow',2],['drain',2],['siphonBolt',2],['wardbreaker',1],['darkRenewal',1],['starLance',1],['wardbreaker',2],['coldResolve',2],['cinderWard',1],['groundedBolt',1],['skyAnchor',1],['starLance',1],['saintWard',1],['pilgrimStep',1],['lifeThread',1]],
  },
} as const satisfies Record<string, { legends: readonly CardId[]; synergy: readonly CardId[]; recipe: Recipe }>;

export type FeaturedDecksetId = keyof typeof PROFILES;
export const isFeaturedDeckset = (id: string): id is FeaturedDecksetId => Object.hasOwn(PROFILES, id);

export function decksetBattleDeck(id: FeaturedDecksetId): CardId[] {
  return PROFILES[id].recipe.flatMap(([card, copies]) =>
    isCardInPlay(card) ? Array<CardId>(isUniqueCard(card) ? 1 : copies).fill(card) : []);
}

/** An elemental set may share a finisher with a core set. Expanded lists contain real cards, never proxy copies. */
export function decksetIncludes(id: FeaturedDecksetId, card: CardId, natural: boolean) {
  const profile = PROFILES[id];
  if (getCard(card).rarity === 'legendary') return (profile.legends as readonly CardId[]).includes(card);
  return natural || (profile.synergy as readonly CardId[]).includes(card) || profile.recipe.some(([id]) => id === card);
}
