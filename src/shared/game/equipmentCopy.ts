import { equipmentItem } from './equipmentCatalog.ts';

export type EquipmentRule = { text: string; modifier?: true; drawback?: true };
export function equipmentRuleTone(line: EquipmentRule): 'condition' | 'drawback' | 'benefit' {
  if (line.modifier) return 'condition';
  if (line.drawback) return 'drawback';
  if (/^(?:Pay|Lose|Breaks|Maximum|Destroy)\b|^(?:Energy )?Cost \+\d/i.test(line.text)) return 'drawback';
  if (/^(?:Wait|Cost|Energy Cost)\s*[-−]\d/i.test(line.text)) return 'benefit';
  return /\s[-−]\d/.test(line.text) ? 'drawback' : 'benefit';
}
const readLine = (text: string, modifier?: true): EquipmentRule => ({ text, ...(modifier && { modifier }) });
const rules = (...lines: string[]) => lines.map(text => readLine(text.startsWith('>') ? text.slice(1) : text, text.startsWith('>') ? true : undefined));

const special: Readonly<Record<string, readonly EquipmentRule[]>> = {
  chargeDamage: rules('Damage +3', '>First Charge card each turn; first hit'),
  rushDamage: rules('Damage +3', '>First Rush card each turn; first hit'),
  crosswind: rules('Piercing +1', '>Next Projectile after Backstep, once per turn'),
  gravehook: rules('Pull +1', '>Hexed target, once per turn'),
  draw: rules('Draw +1', '>First Draw card each turn'),
  energy: rules('Energy +1', '>First Energy card each turn'),
  wait: rules('Wait −1', '>First Wait spell each turn; minimum 1'),
  lasting: rules('Lasting +1', '>First Lasting card each battle'),
  hit: rules('Hit +1', '>First card with Hit 2+ each turn'),
  target: rules('Target +1', '>First card with Target 2+ each turn'),
  repeatDamage: rules('Damage +3', '>First manual Repeat each turn; first hit'),
  uses: rules('Consume +1', '>First card in your deck with Consume 2+, this battle'),
  trigger: rules('Trigger +1', '>First summon each turn'),
  trap: rules('Trap +1', '>First trap each turn'),
  sightline: rules('Piercing +1, Accuracy +10%', '>First Piercing Projectile each turn'),
  scatterbell: rules('Target +1, Knockback +1', '>First multi-target Projectile each turn; existing Knockback only', 'Damage −15%', '>Same card'),
  penitentHook: rules('Pull 1', '>After a Sharp Charge, once per turn; surviving primary target'),
  rimebreaker: rules('Frost Shatter +25%', '>First Blunt Knockback each turn', 'Damage −20%', '>Same card'),
  almsblade: rules('Energy 1', '>First Melee card costing 0–1 with Target 2+ each turn', 'Damage −15%', '>Same card'),
  redRequiem: rules('Return 1', '>First Bleed card each turn; only without Return', 'Bleed −1', '>Same card; minimum 1'),
  glacierGlass: rules('Double Frost', '>When Wait spells release naturally', 'Breaks after 2 boosts'),
  crookedLitany: rules('Displacement +1', '>Hex before Pull or Push on the same card; once per turn'),
  bulwark: rules('Damage +4', '>First attack with Guard each turn; first hit', 'Guard −2', '>Same card; minimum 0'),
  pilgrim: rules('Damage +4', '>After Backstep: next Rush’s first landed hit. Once per turn.'),
  frostSacristan: rules('Frost +2', '>First Frost summon each turn', 'Frost Shatter +20%', 'Trigger −1', '>Affected summons; minimum 1'),
  stormRosary: rules('Shock 2', '>Adjacent enemy after applying Shock, once per turn', 'Damage −15%', '>Same card'),
  mercySeat: rules('Protection +2', '>First Heal card each turn', 'Healing −20%', '>Same card'),
  restHealPercent: rules('Resting restores an extra 10% of max HP.'),
  cardOfferBonus: rules('Card choices +1', '>Still take only one'),
  rewardRerolls: rules('Card reward rerolls +1', '>At Spoils of War when rerolls are available'),
  thirdDraw: rules('Draw 1', '>After your third card play each turn'),
  echoFirst: rules('Echo 1', '>First eligible card play each turn, free', 'Energy Gain −1', '>Start of turn'),
  bloodToll: rules('Draw 1, Energy 1', '>After your third card play each turn', 'Pay 1 HP', '>Every manual card play'),
  guardCarry: rules('Keep up to 12 Guard', '>Between turns; Backstep clears it'),
  waitReward: rules('Energy 1, Draw 1', '>First natural Wait release each turn', 'Draw −1', '>Turn 1'),
  lastBreath: rules('Survive at 1 HP, Draw 2', '>On lethal damage', 'Breaks after saving you'),
  detonate: rules('Detonate 1', '>Resolve an eligible summon’s final Trigger, once per turn', 'Trigger −1', '>Your summons; minimum 1'),
};

const amuletStats: Readonly<Record<string, string>> = {
  maxHp: 'Max HP', shieldPercent: 'Guard', meleeFlat: 'Melee Damage', meleePercent: 'Melee Damage',
  rangeFlat: 'Ranged Damage', rangePercent: 'Ranged Damage', accuracyPercent: 'Accuracy',
  magicFlat: 'Magic Damage', magicPercent: 'Magic Damage', afflictionFlat: 'Affliction Stacks',
  afflictionDamagePercent: 'Affliction Damage', shieldFlat: 'Guard', openingEnergy: 'Opening Energy',
  retainEnergy: 'Reserve Energy', maxEnergy: 'Max Energy', healingPercent: 'Healing Received',
  sharpPercent: 'Sharp Damage', bluntPercent: 'Blunt Damage', dodgePercent: 'Dodge',
  openingDraw: 'Opening Draw', cardsPerTurn: 'Draw per Turn', startingEnergy: 'Energy per Turn',
};

export function equipmentRuleLines(id: string): readonly EquipmentRule[] | undefined {
  const item = equipmentItem(id);
  if (!item) return undefined;
  if ('boss' in item) return [...rules(item.effect, '>' + item.condition), ...(item.drawback ? [{ text: item.drawback, drawback: true as const }] : [])];
  if (!item.implemented) return rules('Design pending. Not in loot.');
  if (!('modifier' in item) || !item.modifier) return item.bullets.map(text => readLine(text));
  const { kind, value } = item.modifier;
  if (kind === 'choir') return rules('Burn +3, Lasting +' + value, '>First Burn-only spell each turn; existing Lasting only', 'Energy Cost +1', '>Same spell');
  if (special[kind]) return special[kind];
  if (item.slot === 'amulet') {
    const label = amuletStats[kind];
    return label ? rules(label + ' +' + value + (kind.endsWith('Percent') ? '%' : '')) : item.bullets.map(text => readLine(text));
  }
  if (['melee','sharp','blunt','projectile','magic'].includes(kind)) {
    return rules(item.family + ' Damage +' + value);
  }
  return rules(item.family + ' +' + value);
}

export const equipmentRuleSummary = (id: string) => equipmentRuleLines(id)?.map(line => line.text).join(' · ');
