import { CAMPAIGN_CARD_REGIONS, getCard, isCardInPlay, type CardId } from './cards.ts';
import type { CardRarity } from './types.ts';

/** Event-only class. This is not a native displayed card type or a loot pool. */
export function isCurioSkillCard(id: CardId): boolean {
  const card = getCard(id);
  return !card.questOnly && !card.judgement && !card.trainingOnly && !card.retired && card.pool !== 'unit' &&
    (card.type === 'defend' || card.type === 'buff' || card.type === 'movement') &&
    !card.effects.some(effect => effect.kind === 'damage' || effect.kind === 'reap' || effect.kind === 'random');
}

export const CURIO_SKILL_RULE = 'Skills are non-damaging Defend, Buff, or Movement cards.';


// Frozen for v52 signed replays. Common cannot roll Basic starter cards.
const SKILL_GENERATION_V52 = ["adrenaline","anvilBrace","ashenCrossing","backtrail","bane","battleFury","berserker","bloodlust","boneWard","braceTheHammer","breachRelay","breakTheCircle","bulwark","chargeForward","cinderWard","coffinStep","coldResolve","counterweight","crosswindStep","crowPath","crownOfCinders","darkBulwark","darkSurge","deadeye","duststep","emberParry","evasiveStep","fenceOfSpears","foldingGuard","followUp","fortressOfSpite","glacierSeal","gravePact","graveRoad","guardbreakerStance","gutterShield","hammerGrip","hammerWindup","hellroadRush","hingeBrace","hookAndFade","instinct","ironAdvance","ironHide","ivoryBuckler","jump","keepTheGate","lastBastion","lastFooting","mirrorWard","oathOfStone","paceTheBreach","pilgrimsReversal","pillarHold","plateArmor","quickFootwork","retreat","retreatingGuard","returnToTheWound","rimeBrace","rimePassage","ringOfRivets","rooksStride","ruinShelter","saintWard","sharpshooter","shieldCheck","shiftWeight","shortRetreat","shoulderPlate","sidewind","standFirm","steadyAim","stonewardVow","thornMail","thunderBulwark","turnTheCorner","wardensStep"] as const satisfies readonly CardId[];
const RARITY_ORDER: readonly CardRarity[] = ['basic', 'common', 'uncommon', 'rare', 'epic', 'legendary'];

export function curioSkillGenerationPool(rarity: CardRarity, region: number): CardId[] {
  const lower = RARITY_ORDER[RARITY_ORDER.indexOf(rarity) - 1];
  return SKILL_GENERATION_V52.filter(id => {
    const skill = getCard(id);
    return (skill.rarity === rarity || skill.rarity === lower) && isCurioSkillCard(id) &&
      isCardInPlay(id) && (CAMPAIGN_CARD_REGIONS[id] ?? 0) <= region;
  });
}
