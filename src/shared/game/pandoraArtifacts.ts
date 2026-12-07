import { borrowedBenefit, borrowedPrice, type BorrowedPower, type BorrowedStat } from './borrowedPowers.ts';
import { pandoraRunCopy, type PandoraRunEffect } from './pandora.ts';

const DAILY_RELICS = {
  magicPercent: ['Prism of Magic', 'prism'],
  meleePercent: ['Whetstone of Force', 'sword'],
  rangePercent: ['Farshot Fletching', 'arrow'],
  afflictionDamagePercent: ['Blight Vessel', 'blight'],
  bleedDamagePercent: ['Crimson Thorn', 'thorn'],
  accuracyPercent: ['Marksman’s Lens', 'eye'],
  shieldFlat: ['Iron Guardplate', 'plate'],
  shieldPercent: ['Aegis Crest', 'shield'],
  healingPercent: ['Mender’s Vial', 'vial'],
  startingEnergy: ['Dawn Spark', 'lightning'],
  cardsPerTurn: ['Tome of Foresight', 'book'],
  maxEnergy: ['Storm Capacitor', 'crystal'],
  retainEnergy: ['Ember Lantern', 'lantern'],
} as const satisfies Record<BorrowedStat, readonly [string, string]>;

const STORY_RELICS = {
  'lasting-vigor': 'heart',
  'half-life': 'hourglass',
  'half-life-double-gold': 'toll',
  'relic-fever': 'crown',
  'gilded-shackles': 'shackles',
  'reckless-opening': 'flare',
} as const satisfies Partial<Record<PandoraRunEffect, string>>;

export type PandoraArtifactIcon =
  | typeof DAILY_RELICS[BorrowedStat][1] | typeof STORY_RELICS[keyof typeof STORY_RELICS]
  | 'heartstone' | 'bloodseed' | 'ward-seal' | 'mend-seal' | 'strike-seal' | 'wild-seal';

export type PandoraArtifact = {
  name: string;
  icon: PandoraArtifactIcon;
  effect: string;
  price?: string;
  rarity?: BorrowedPower['rarity'];
};

/** The Daily box grants this artifact, not a second copy of the underlying power. */
export function dailyPandoraArtifact(power: BorrowedPower | undefined): PandoraArtifact | undefined {
  const benefit = power?.benefit;
  // Pick powers (Destroy, Transform, Add card) never come out of the box.
  if (!power || !benefit || benefit.kind === 'curse' || benefit.kind === 'destroy' || benefit.kind === 'transform' || benefit.kind === 'addCard') return undefined;
  const [name, icon] = benefit.kind === 'stat' ? DAILY_RELICS[benefit.stat]
    : benefit.kind === 'hp' ? benefit.percent ? ['Heartstone', 'heartstone'] as const : ['Bloodseed', 'bloodseed'] as const
    : benefit.kind === 'randomImbue' ? ['Wild Seal', 'wild-seal'] as const
    : benefit.gift.kind === 'effect' && benefit.gift.effect.kind === 'guard' ? ['Seal of Warding', 'ward-seal'] as const
    : benefit.gift.kind === 'effect' && benefit.gift.effect.kind === 'heal' ? ['Seal of Mending', 'mend-seal'] as const
    : ['Seal of Striking', 'strike-seal'] as const;
  const price = borrowedPrice(power);
  return { name, icon, effect: borrowedBenefit(power), rarity: power.rarity, ...(price && { price }) };
}

const isStoryRelic = (id: PandoraRunEffect): id is keyof typeof STORY_RELICS => Object.hasOwn(STORY_RELICS, id);

/** Named Story bonuses remain bound to their saved outcome. Pure drawbacks and World Curses stay curses. */
export function storyPandoraArtifact(effect: PandoraRunEffect | undefined): PandoraArtifact | undefined {
  if (!effect || !isStoryRelic(effect)) return undefined;
  const copy = pandoraRunCopy(effect);
  return { name: copy.title, icon: STORY_RELICS[effect], effect: copy.detail.replace('your next conquest', 'this run') };
}
