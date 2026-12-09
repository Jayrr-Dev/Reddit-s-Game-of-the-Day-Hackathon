// --- CHARACTER SHEET ---
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BELT_SLOTS } from '../../../shared/constants/game';
import type { BagLayout } from '../../../shared/game/bagLayout';
import { equipmentBeltOf } from '../../../shared/game/inventory';
import { playSound } from '../../lib/gameAudio';
import { useNewItems } from '../../hooks/useNewItems';
import { useEquipSounds } from '../../hooks/useEquipSounds';
import {
  buildStats,
  characterBonuses,
  ringSlotAccepts,
  ringSlotUnlocked,
  TRAITS,
  TRAIT_LABELS,
  traitPointsAvailable,
  TRAIT_CAP,
  xpToNextLevel,
  type CharacterState,
  type EquipmentSlot,
  type TraitId,
} from '../../../shared/game/character';
import { Glyph, type GlyphName } from '../ui/Glyph';
import { IconButton } from '../ui/IconButton';
import { ItemInfoPopover } from '../ui/ItemInfoPopover';
import { Tooltip } from '../ui/Tooltip';
import { skillPointsLeft, type SkillPick } from '../../../shared/game/skills';
import { SkillTree } from './SkillTree';
import { TraitSpiral } from './TraitSpiral';
import { TutorialSpotlight } from './combat/TutorialSpotlight';
import { JewelryIcon } from './jewelry';
import { JewelryInfo } from './JewelryInfo';
import { ModalDialog } from '../ui/ModalDialog';
import { itemBonusSummary, itemInk } from './jewelryCopy';
import { EquipmentRules } from './EquipmentRules';
import { equipmentRuleLines } from '../../../shared/game/equipmentCopy';
import { RespecDialog, type RespecItem } from './RespecDialog';
import { RespecButton } from './RespecButton';
import { traitRowProgress, traitStatProgress } from './traitStatProgress';
import vigorSplash from '../../assets/ui/traits-vigor-portrait.webp';
import strengthSplash from '../../assets/ui/traits-strength-portrait.webp';
import dexteritySplash from '../../assets/ui/traits-dexterity-portrait.webp';
import intelligenceSplash from '../../assets/ui/traits-intelligence-portrait.webp';
import scornSplash from '../../assets/ui/traits-malevolence-portrait.webp';
import enduranceSplash from '../../assets/ui/traits-endurance-portrait.webp';
import './characterSheet.css';

// --- TYPES AND PRESENTATION ---
export type SheetVitals = { hp: number; maxHp: number; guard?: number; energy?: number; maxEnergy?: number };
type SheetProps = {
  legacySkirmisher?: boolean | undefined;
  initialPage?: 'deck' | 'profile' | 'traits' | undefined;
  levelGuide?: "spend" | "close" | undefined;
  onSkill: (pick: SkillPick, rankUp?: boolean) => void;
  character: CharacterState;
  vitals?: SheetVitals | undefined;
  onSetTraitNode: (trait: TraitId, node: number, owned: boolean) => void;
  /** When given, the trait canvas shows Save traits, which locks spent nodes in. */
  onSaveTraits?: (() => void) | undefined;
  onRespec?: (() => void) | undefined;
  onEquip: (slot: EquipmentSlot, id: string | null, ringIndex?: number) => void;
  onClose: () => void;
  /** When given, a Profile tab comes first and the sheet opens on it. */
  profile?: ReactNode;
  /** When given, a dedicated Deck tab follows Profile. */
  deck?: ReactNode;
  /** When given with a profile, an Inventory tab follows the Profile tab. */
  inventory?: ReactNode;
  equipmentBelt?: BagLayout['belt'] | undefined;
  album?: ReactNode;
  /** When given, Respec asks first and shows the item it spends. */
  respecItem?: RespecItem | undefined;
  skillRespec?: Parameters<typeof SkillTree>[0]['skillRespec'];
  allowFreeSkillRefund?: boolean | undefined;
};
type SheetPage = 'profile' | 'deck' | 'inventory' | 'traits' | 'equipment' | 'skills';
/** Optional panes are shown only when the sheet receives their content. */
const SHEET_TABS: ReadonlyArray<{ page: SheetPage; label: string }> = [
  { page: 'deck', label: 'Deck' },
  { page: 'profile', label: 'Profile' },
  { page: 'skills', label: 'Skill tree' },
  { page: 'traits', label: 'Traits' },
  { page: 'equipment', label: 'Equipment' },
  { page: 'inventory', label: 'Coffin' },
];
type Stat = keyof ReturnType<typeof characterBonuses>;
const TRAIT_ICONS: Record<TraitId, GlyphName> = {
  vigor: 'heart',
  strength: 'fist',
  dexterity: 'bow',
  intelligence: 'swirl',
  scorn: 'skull',
  endurance: 'bolt',
};
const STATS: ReadonlyArray<{ key: Stat; label: string; percent?: boolean }> = [
  { key: 'maxHp', label: 'Max HP' },
  { key: 'shieldPercent', label: 'Shield bonus', percent: true },
  { key: 'healingPercent', label: 'Healing bonus', percent: true },
  { key: 'shieldFlat', label: 'Flat shield' },
  { key: 'meleePercent', label: 'Melee Damage', percent: true },
  { key: 'meleeFlat', label: 'Flat Melee Damage' },
  { key: 'bluntFlat', label: 'Flat blunt damage' },
  { key: 'bluntPercent', label: 'Blunt damage', percent: true },
  { key: 'sharpFlat', label: 'Flat sharp damage' },
  { key: 'sharpPercent', label: 'Sharp damage', percent: true },
  { key: 'rangePercent', label: 'Ranged bonus', percent: true },
  { key: 'rangeFlat', label: 'Flat ranged damage' },
  { key: 'arrowFlat', label: 'Flat arrow damage' },
  { key: 'arrowPercent', label: 'Arrow damage', percent: true },
  { key: 'boltFlat', label: 'Flat bolt damage' },
  { key: 'boltPercent', label: 'Bolt damage', percent: true },
  { key: 'accuracyPercent', label: 'Accuracy bonus', percent: true },
  { key: 'magicPercent', label: 'Magic bonus', percent: true },
  { key: 'magicFlat', label: 'Flat magic damage' },
  { key: 'elementalPercent', label: 'Elemental damage', percent: true },
  { key: 'elementalStackBonus', label: 'Elemental stacks' },
  { key: 'afflictionDamagePercent', label: 'Affliction damage', percent: true },
  { key: 'afflictionFlat', label: 'Affliction stacks' },
  { key: 'statusFlat', label: 'Status stacks' },
  { key: 'statusDamagePercent', label: 'Status damage', percent: true },
  { key: 'curseFlat', label: 'Curse stacks' },
  { key: 'curseDamagePercent', label: 'Hex damage', percent: true },
  { key: 'cursePotencyPercent', label: 'Curse potency', percent: true },
  { key: 'startingEnergy', label: 'Starting energy' },
  { key: 'retainEnergy', label: 'Retained energy' },
  { key: 'cardsPerTurn', label: 'Cards per turn' },
  { key: 'handSize', label: 'Max hand size' },
  { key: 'maxEnergy', label: 'Max energy' },
];

const TRAIT_SPLASH: Record<TraitId, string> = {
  vigor: vigorSplash, strength: strengthSplash, dexterity: dexteritySplash,
  intelligence: intelligenceSplash, scorn: scornSplash, endurance: enduranceSplash,
};

function StatMeter({ value, max, label }: { value: number; max: number; label: string }) {
  const earned = Math.max(0, Math.min(value, max));
  return (
    <span className="cs-stat-meter">
      <span className="cs-stat-track" role="meter" aria-label={label}
        aria-valuemin={0} aria-valuemax={max} aria-valuenow={earned} title={label}>
        <span style={{ width: (earned / max) * 100 + '%' }} />
      </span>
    </span>
  );
}

function PlayerStats({ character, vitals, onRespec, respecItem, trait }: Pick<SheetProps, 'character' | 'vitals' | 'onRespec' | 'respecItem'> & { trait: TraitId }) {
  const stats = buildStats(character);
  const progress = useMemo(() => traitStatProgress(character, trait), [character, trait]);
  const [isAskingRespec, setIsAskingRespec] = useState(false);
  /** Refunds every trait point with the paper sound. */
  const respec = () => { playSound('respec', 1, .72); onRespec?.(); };
  const flatAndPercent = (flat: number, percent: number) => '+' + flat + ' / +' + percent + '%';
  const groups = ['Blunt', 'Sharp', 'Arrow', 'Bolt', 'Accuracy', 'Magic', 'Elemental', 'Curses', 'Status Effects', 'HP', 'Guard', 'Healing', 'Energy', 'Cards'] as const;
  const rows: { keys: readonly Stat[]; label: string; description: string; ink: string; icon: GlyphName; value: string; group: typeof groups[number] }[] = [
    { keys: ['maxHp'], group: 'HP', label: 'Max HP bonus', description: vitals ? 'Your current health and its maximum. At 0 HP the run ends.' : 'The most health you can have. At 0 HP the run ends.', icon: 'heart', ink: 'hp', value: vitals ? vitals.hp + ' / ' + vitals.maxHp : String(stats.maxHp) },
    { keys: ['healingPercent'], group: 'Healing', label: 'Healing bonus', description: 'Extra healing from every heal.', icon: 'heartbeat', ink: 'heal', value: '+' + stats.healingPercent + '%' },
    { keys: ['shieldFlat', 'shieldPercent'], group: 'Guard', label: 'Shield bonus', description: 'Extra **Guard** from shield cards: a flat amount, then a percent.', icon: 'shield', ink: 'guard', value: flatAndPercent(stats.shieldFlat, stats.shieldPercent) },
    { keys: ['meleeFlat', 'meleePercent', 'bluntFlat', 'bluntPercent'], group: 'Blunt', label: 'Blunt Damage', description: 'Boosts only Blunt melee hits from hammers, clubs and similar strikes.', icon: 'battleAxe', ink: 'melee', value: flatAndPercent(stats.meleeFlat + stats.bluntFlat, stats.meleePercent + stats.bluntPercent) },
    { keys: ['meleeFlat', 'meleePercent', 'sharpFlat', 'sharpPercent'], group: 'Sharp', label: 'Sharp Damage', description: 'Boosts only Sharp melee hits from blades and similar strikes.', icon: 'sword', ink: 'melee', value: flatAndPercent(stats.meleeFlat + stats.sharpFlat, stats.meleePercent + stats.sharpPercent) },
    { keys: ['rangeFlat', 'rangePercent', 'arrowFlat', 'arrowPercent'], group: 'Arrow', label: 'Arrow damage', description: 'Boosts arrow attacks.', icon: 'bow', ink: 'range', value: flatAndPercent(stats.rangeFlat + stats.arrowFlat, stats.rangePercent + stats.arrowPercent) },
    { keys: ['rangeFlat', 'rangePercent', 'boltFlat', 'boltPercent'], group: 'Bolt', label: 'Bolt damage', description: 'Boosts bolt attacks, including crossbows, muskets and cannons.', icon: 'crossbow', ink: 'range', value: flatAndPercent(stats.rangeFlat + stats.boltFlat, stats.rangePercent + stats.boltPercent) },
    { keys: ['magicFlat', 'magicPercent'], group: 'Magic', label: 'Magic damage', description: 'Boosts non-elemental Magic hits.', icon: 'swirl', ink: 'magic', value: stats.magicFlat ? flatAndPercent(stats.magicFlat, stats.magicPercent) : '+' + stats.magicPercent + '%' },
    { keys: ['elementalPercent'], group: 'Elemental', label: 'Elemental damage', description: 'Boosts direct Fire, Ice, and Lightning hits.', icon: 'bolt', ink: 'magic', value: '+' + stats.elementalPercent + '%' },
    { keys: ['elementalStackBonus'], group: 'Elemental', label: 'Elemental stacks', description: 'Adds stacks whenever you apply Burn, Frost, or Shock.', icon: 'elementalStacks', ink: 'magic', value: '+' + stats.elementalStackBonus },
    { keys: ['accuracyPercent'], group: 'Accuracy', label: 'Accuracy', description: 'Raises the chance each shot lands.', icon: 'targetReticle', ink: 'range', value: '+' + stats.accuracyPercent + '%' },
    { keys: ['afflictionFlat', 'statusFlat'], group: 'Status Effects', label: 'Status stacks', description: character.specificArms && character.arcaneCharge ? 'Adds stacks to non-elemental statuses like Poison and Bleed.' : 'Adds stacks to Burn, Frost, Shock, Poison and Bleed.', icon: 'statusStacks', ink: 'status', value: '+' + (stats.afflictionFlat + stats.statusFlat) },
    { keys: ['afflictionDamagePercent', 'statusDamagePercent'], group: 'Status Effects', label: 'Status damage', description: 'Makes Bleed, Poison, and other damaging statuses deal more damage. Does not add stacks.', icon: 'statusEffect', ink: 'status', value: '+' + (stats.afflictionDamagePercent + stats.statusDamagePercent) + '%' },
    { keys: ['afflictionFlat', 'curseFlat'], group: 'Curses', label: 'Curse stacks', description: 'Adds stacks to supported Curses.', icon: 'curseStacks', ink: 'magic', value: '+' + (stats.afflictionFlat + stats.curseFlat) },
    { keys: ['afflictionDamagePercent', 'curseDamagePercent'], group: 'Curses', label: 'Hex damage', description: 'Increases damage when Hex triggers.', icon: 'swirl', ink: 'magic', value: '+' + (stats.afflictionDamagePercent + stats.curseDamagePercent) + '%' },
    { keys: ['cursePotencyPercent'], group: 'Curses', label: 'Curse potency', description: 'Increases the potency of supported Curses.', icon: 'cursePotency', ink: 'magic', value: '+' + stats.cursePotencyPercent + '%' },
    { keys: ['maxEnergy'], group: 'Energy', label: vitals?.energy === undefined ? 'Max energy' : 'Energy', description: 'The most energy you can hold to play cards.', icon: 'flask', ink: 'energy', value: vitals?.energy === undefined ? String(stats.maxEnergy) : vitals.energy + ' / ' + (vitals.maxEnergy ?? stats.maxEnergy) },
    { keys: ['cardsPerTurn'], group: 'Cards', label: 'Cards per turn', description: 'Cards you draw at the start of each turn.', icon: 'cards', ink: 'draw', value: String(stats.cardsPerTurn) },
    { keys: ['handSize'], group: 'Cards', label: 'Hand size bonus', description: 'Extra room in your hand, not extra card draws.', icon: 'cards', ink: 'draw', value: '+' + stats.handSize },
    { keys: ['startingEnergy'], group: 'Energy', label: 'Starting energy', description: 'Energy you get at the start of each turn.', icon: 'bolt', ink: 'energy', value: String(stats.startingEnergy) },
    { keys: ['retainEnergy'], group: 'Energy', label: 'Retained energy', description: 'Unspent energy you can carry into your next turn.', icon: 'hourglass', ink: 'energy', value: String(stats.retainEnergy) },
  ];
  const visibleRows = rows.filter(({ keys }) => keys.some(key => progress.has(key)));
  const renderStatRows = (sectionRows: typeof rows) => <dl>{sectionRows
              .flatMap(({ keys, label, description, ink, icon, value }) => {
                const amounts = traitRowProgress(progress, keys);
                return amounts.map(({ earned, max, unit }) => {
                  const metric = amounts.length > 1 ? label + (unit ? ' (%)' : ' (flat)') : label;
                  const metricIcon = !unit && keys.includes('bluntFlat') ? 'traitHammer' : !unit && keys.includes('sharpFlat') ? 'traitDagger' : icon;
                  const format = (amount: number) => '+' + amount + unit;
                  return (
                    <div className="stat-ink" data-stat={ink} data-reward={keys.length === 1 ? keys[0] : undefined} key={metric}>
                      <span className="cs-stat-row-icon" data-icon={metricIcon} aria-hidden="true"><Glyph name={metricIcon} /></span>
                      <dt><Tooltip content={{ title: metric, description }}><span>{metric}</span></Tooltip></dt>
                      <dd title={'Current total: ' + value}>{format(earned)} / {format(max)}</dd>
                      <StatMeter value={earned} max={max}
                        label={metric + ' from ' + TRAIT_LABELS[trait] + ': ' + format(earned) + ' of ' + format(max)} />
                    </div>
                  );
                });
              })}</dl>;
  return (
    <section className="cs-player-stats cs-player-stats--splash" aria-label={TRAIT_LABELS[trait] + ' stats'}
      style={{ '--trait-splash': 'url(' + TRAIT_SPLASH[trait] + ')' } as CSSProperties}>
      <div className="cs-player-stats-head">
        <h3>{TRAIT_LABELS[trait]} stats</h3>
        {/* RESPEC: refunds every trait point; sits beside the stats it resets. */}
        {onRespec && <RespecButton item={respecItem} onClick={() => respecItem ? setIsAskingRespec(true) : respec()}
          isDisabled={!TRAITS.some(id => character.traits[id] > 0)} />}
        {isAskingRespec && respecItem && <RespecDialog item={respecItem}
          onCancel={() => setIsAskingRespec(false)}
          onConfirm={() => { setIsAskingRespec(false); respec(); }} />}
      </div>
      <div key={trait} className="cs-player-stats-list" role="region" aria-label="Stat values" tabIndex={0}>
        <div className="cs-stat-groups">{groups.filter(group => visibleRows.some(row => row.group === group)).map(group =>
          <section className="cs-stat-group" key={group} data-group={group.toLowerCase().replace(' ', '-')} aria-label={group}>
            <h4>{group}</h4>
            {renderStatRows(visibleRows.filter(row => row.group === group))}
          </section>,
        )}</div>
      </div>
    </section>
  );
}

/** Choose a trait, then select how far to train or refund it. */
const Traits = ({
  character,
  vitals,
  onSetTraitNode,
  onSaveTraits,
  onRespec,
  respecItem,
  trait,
  onSelectTrait,
}: Pick<SheetProps, 'character' | 'vitals' | 'onSetTraitNode' | 'onSaveTraits' | 'onRespec' | 'respecItem'> & {
  trait: TraitId;
  onSelectTrait: (trait: TraitId) => void;
}) => {
  return (
    <>
      <div className="cs-trait-grid" aria-label="Choose a trait">
        {TRAITS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={trait === id}
            aria-label={`${TRAIT_LABELS[id]}, ${character.traits[id]} of ${TRAIT_CAP} nodes`}
            onClick={() => onSelectTrait(id)}
          >
            <Glyph name={TRAIT_ICONS[id]} />
            <span className="cs-name">{TRAIT_LABELS[id]}</span>
            <strong>{character.traits[id]}</strong>
          </button>
        ))}
      </div>
      <div className="cs-rank-panel">
        <TraitSpiral key={trait} character={character} trait={trait} stats={STATS}
          onSetNode={(node, owned) => onSetTraitNode(trait, node, owned)} onSaveTraits={onSaveTraits} />
      </div>
      <PlayerStats character={character} vitals={vitals} trait={trait} onRespec={onRespec} respecItem={respecItem} />
    </>
  );
};


/** Describes the campaign milestone or post-run drop for a locked ring slot. */
const ringRequirement = (character: CharacterState, index: number) => {
  const number = index + 1;
  return `Defeat ${number} story region ${number === 1 ? 'champion' : 'champions'} (${character.ringProgress.bossWins}/${number}).`;
};


/** Keeps worn jewelry and unworn inventory in separate compartments. */
const Equipment = ({
  character,
  onEquip,
  equipmentBelt,
}: Pick<SheetProps, 'character' | 'onEquip' | 'equipmentBelt'>) => {
  const [selected, setSelected] = useState<number | 'amulet'>(0);
  const [inspected, setInspected] = useState<string>();
  const [beltHelp, setBeltHelp] = useState<HTMLElement>();
  const inspectedItem = character.inventory.find(item => item.id === inspected);
  const dismissInfo = () => setInspected(undefined);
  const { rings, amulet } = character.equipment;
  useEquipSounds(character.equipment);
  const nearestRingSlot = (id: string) => {
    const origin = typeof selected === 'number' ? selected : 0;
    const eligible = rings.map((_, index) => index)
      .filter(index => ringSlotAccepts(character, index, id))
      .sort((a, b) => Math.abs(a - origin) - Math.abs(b - origin));
    return eligible.find(index => !rings[index]) ?? eligible[0];
  };
  const slot = selected === 'amulet' ? 'amulet' : 'ring';
  const ringIndex = typeof selected === 'number' ? selected : undefined;
  const locked =
    ringIndex !== undefined && !ringSlotUnlocked(character, ringIndex);
  const unlockedCount = rings.filter((_, index) =>
    ringSlotUnlocked(character, index)
  ).length;
    const starterOnly = locked && ringIndex === 0;
  const selectedId = typeof selected === 'number' ? rings[selected] : amulet;
  const selectedItem = character.inventory.find(
    (item) => item.id === selectedId
  );
  const target =
    typeof selected === 'number' ? `Ring slot ${selected + 1}` : 'Amulet slot';
  const unworn = equipmentBeltOf(character, equipmentBelt);
  return (
    <div className="cs-equipment">
      <section className="cs-paper cs-loadout-case" aria-label="Equipment slots">
        <h3>Equipped <span className="cs-inventory-count">{rings.filter(Boolean).length + Number(!!amulet)} worn</span></h3>
        <div className="cs-compartment">
          <div className="cs-caption">
            <span>Rings</span>
            <span>
              {unlockedCount}/
              {rings.length} unlocked
            </span>
          </div>
          <div className="cs-rings">
            {rings.map((id, index) => {
              const unlocked = ringSlotUnlocked(character, index);
              const name =
                character.inventory.find((item) => item.id === id)?.name ??
                'Empty';
                const reserved = !unlocked && index === 0;
                const label = `Ring slot ${index + 1}, ${reserved ? name + ', Iron Ring only' : unlocked ? name : 'Locked'}`;
              return (
                <button
                  key={index}
                  type="button"
                  title={label}
                  aria-label={label}
                  className="cs-slot"
                  data-occupied={Boolean(id)}
                  data-locked={!unlocked && !reserved}
                  data-reserved={reserved}
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                >
                  {unlocked || reserved ? (
                    <JewelryIcon slot="ring" id={id} />
                  ) : (
                    <Glyph name="padlock" className="cs-lock" />
                  )}
                  <span>{index + 1}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="cs-slot cs-amulet"
            data-occupied={Boolean(amulet)}
            aria-label="Select amulet slot"
            aria-pressed={selected === 'amulet'}
            onClick={() => setSelected('amulet')}
          >
            <JewelryIcon slot="amulet" id={amulet} />
            <span>Amulet</span>
            <small>
              {character.inventory.find((item) => item.id === amulet)?.name ??
                'Empty'}
            </small>
          </button>
          <div className="cs-selected" aria-live="polite">
            <span>
              <b>{target}</b>
              <small>
                {selectedItem ? selectedItem.name : locked && ringIndex !== undefined
                  ? (starterOnly ? 'Empty' : ringRequirement(character, ringIndex))
                  : 'Empty'}
              </small>
              {starterOnly && <small>Defeat the first region boss to equip other rings here.</small>}
            </span>
            {selectedItem && <div className="cs-equipment-actions">
              <button type="button" className="cs-item-info" aria-haspopup="dialog" aria-expanded={inspected === selectedItem.id} aria-label={`About ${selectedItem.name}`}
                title={`About ${selectedItem.name}`} onClick={() => setInspected(selectedItem.id)}>i</button>
              <button
                type="button"
                data-own-sound
                aria-label={'Unequip ' + selectedItem.name}
                onClick={() => onEquip(slot, null, ringIndex)}
              >
                Unequip
              </button>
            </div>}
          </div>
        </div>
      </section>
      <section className="cs-paper cs-inventory cs-loadout-case" aria-label="Equipment Belt">
        <h3>
          Equipment Belt
          <span className="cs-belt-heading-actions">
            <span className="cs-inventory-count">{unworn.length}/{BELT_SLOTS}</span>
            <button type="button" className="cs-item-info" aria-label="About Equipment Belt"
              aria-haspopup="dialog" aria-expanded={!!beltHelp}
              onClick={event => setBeltHelp(beltHelp ? undefined : event.currentTarget)}>i</button>
          </span>
        </h3>
        {beltHelp && <ItemInfoPopover title="About Equipment Belt" anchor={beltHelp} onDismiss={() => setBeltHelp(undefined)}>
          <p className="item-info-popover-copy equipment-belt-help">Move jewelry from the Backpack to the belt, then choose Equip.</p>
        </ItemInfoPopover>}
        <div className="cs-compartment">
          {unworn.length > 0 && <div className="cs-inventory-list" tabIndex={0} role="region" aria-label="Belt equipment">
          {unworn.map((item) => {
            const destination = item.slot === 'ring' ? nearestRingSlot(item.id) : undefined;
            const broken = character.equipment.broken?.includes(item.id);
            const unavailable = broken || (item.slot === 'ring' && destination === undefined);
            const slotName = destination === undefined ? 'amulet slot' : `ring slot ${destination + 1}`;
            return (
            <div className="cs-bag-item" key={item.id}>
              <div className="cs-bag-header">
                <div className="cs-inspect-bag">
                  <JewelryIcon slot={item.slot} id={item.id} />
                  <span><b>{item.name}</b></span>
                </div>
                <div className="cs-equipment-actions">
                  <button type="button" className="cs-item-info" aria-haspopup="dialog" title={`About ${item.name}`}
                    aria-label={`About ${item.name}`} aria-expanded={inspected === item.id}
                    onClick={() => setInspected(item.id)}>i</button>
                  <button
                    type="button"
                    disabled={unavailable}
                    data-own-sound
                    aria-label={broken ? `${item.name} is broken for this run` : unavailable ? `No unlocked slot for ${item.name}` : `Equip ${item.name} in ${slotName}`}
                    onClick={() => {
                      setSelected(destination ?? 'amulet');
                      onEquip(item.slot, item.id, destination);
                    }}
                  >
                    Equip
                  </button>
                </div>
              </div>
              <div className="cs-bag-effects">
                {/* Catalog jewelry uses the same rule lines as its Effects panel; starters keep the one-line bonus. */}
                {equipmentRuleLines(item.id) ? <EquipmentRules id={item.id} className="cs-inline-rules" /> :
                <small><span className="cs-inline-bonus stat-ink" data-stat={itemInk(item.id)}>{itemInk(item.id) && <Glyph name={itemInk(item.id) === 'draw' ? 'cards' : 'bolt'} />}{itemBonusSummary(item.id, character.equipment)}</span></small>}
              </div>
            </div>
          );})}
          </div>}
        </div>
      </section>
      {inspectedItem && <ModalDialog key={inspectedItem.id} title={inspectedItem.name} onDismiss={dismissInfo} showClose>
        <div className="inv-item-inspection"><JewelryInfo id={inspectedItem.id} name={inspectedItem.name} slot={inspectedItem.slot} equipment={character.equipment} /></div>
      </ModalDialog>}
    </div>
  );
};
/** A small count beside a tab name; hidden at zero. */
const TabCount = ({ badge }: { badge: { count: number; label: string } | undefined }) =>
  badge && badge.count > 0 ? (
    <span className="cs-tab-points" aria-label={`${badge.count} ${badge.label}`}>{badge.count}</span>
  ) : null;

/** Opens the character sheet as a focus-trapped dialog within the game viewport. */
export const CharacterSheet = ({
  onSkill,
  levelGuide,
  character,
  vitals,
  onSetTraitNode,
  onSaveTraits,
  onRespec,
  onEquip,
  onClose,
  initialPage,
  legacySkirmisher,
  profile,
  deck,
  inventory,
  equipmentBelt,
  album,
  respecItem,
  skillRespec,
  allowFreeSkillRefund,
}: SheetProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState<SheetPage>(initialPage === 'traits' ? 'traits' : initialPage === 'profile' && profile ? 'profile' : deck ? 'deck' : profile ? 'profile' : 'traits');
  const [trait, setTrait] = useState<TraitId>('vigor');
  const needed = xpToNextLevel(character.level, character.legacyProgression, character.scaledExperience);
  const { newCount, markSeen } = useNewItems(character.inventory.map((item) => item.id));
  /** Counts beside the tab names: unspent points, and new items on Equipment. */
  const tabCounts: Partial<Record<SheetPage, { count: number; label: string }>> = {
    traits: { count: traitPointsAvailable(character), label: 'points to spend' },
    skills: { count: skillPointsLeft(character), label: 'points to spend' },
    ...(newCount > 0 && { equipment: { count: newCount, label: newCount === 1 ? 'new item' : 'new items' } }),
  };
  useLayoutEffect(() => {
    const node = dialog.current;
    const frame = node?.closest('.dueling-table, #root') ?? node?.parentElement;
    if (!node || !frame) return;
    // Native modal dialogs enter the top layer. Keep its scrim inside the game.
    const fitFrame = () => {
      const bounds = frame.getBoundingClientRect();
      const left = Math.max(0, bounds.left);
      const top = Math.max(0, bounds.top);
      node.style.left = left + 'px';
      node.style.top = top + 'px';
      node.style.width = Math.max(0, Math.min(bounds.right, window.innerWidth) - left) + 'px';
      node.style.height = Math.max(0, Math.min(bounds.bottom, window.innerHeight) - top) + 'px';
    };
    fitFrame();
    node.showModal();
    node.querySelector<HTMLButtonElement>('.cs-back')?.focus();
    const observer = new ResizeObserver(fitFrame);
    observer.observe(frame);
    window.addEventListener('resize', fitFrame);
    window.addEventListener('scroll', fitFrame, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fitFrame);
      window.removeEventListener('scroll', fitFrame, true);
      node.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="character-boundary"
      aria-label="Character"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="character-sheet">
      <header className="cs-topline">
      <IconButton icon="back" label="Back" className="cs-back" onClick={onClose} />
      <h2>Character</h2>
      <div className="cs-level">
        <strong>Level {character.level}</strong>
        {needed > 0 ? (
          <>
            <span>
              {character.xp} / {needed} XP
            </span>
            <progress
              max={needed}
              value={character.xp}
              aria-label="Experience toward next level"
            />
          </>
        ) : (
          <span>Max level</span>
        )}
      </div>
      {page === 'traits' && (
        <div className="cs-trait-summary">
          <h3><span className="cs-name">{TRAIT_LABELS[trait]}</span> {character.traits[trait]}/{TRAIT_CAP}</h3>
        </div>
      )}
      <button type="button" className="cs-close" aria-label="Close Character sheet" onClick={onClose}>
        <svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="m3 3 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      </header>
      <div className="cs-pages" aria-label="Character views">
        {SHEET_TABS.filter(({ page: tab }) => (tab === 'profile' ? profile : tab === 'deck' ? deck : tab === 'inventory' ? album : true)).map(({ page: tab, label }) => (
          <button
            key={tab}
            type="button"
            data-tab={tab}
            aria-pressed={page === tab}
            onClick={() => {
              if (tab === 'traits' && page !== 'traits') setTrait('vigor');
              if (tab === 'equipment') markSeen();
              setPage(tab);
            }}
          >
            {label}
            <TabCount badge={tabCounts[tab]} />
          </button>
        ))}
      </div>
      <div className="cs-body" key={page} data-page={page}>
        {page === 'profile' ? (
          <div className="cs-profile">{profile}</div>
        ) : page === 'deck' ? (
          <div className="cs-profile">{deck}</div>
        ) : page === 'inventory' ? (
          <div className="cs-collection">{album}</div>
        ) : page === 'traits' ? (
          <Traits
            character={character}
            vitals={vitals}
            trait={trait}
            onRespec={onRespec}
            respecItem={respecItem}
            onSelectTrait={setTrait}
            onSetTraitNode={onSetTraitNode}
            onSaveTraits={onSaveTraits}
          />
        ) : page === 'skills' ? (
          <SkillTree character={character} legacySkirmisher={legacySkirmisher} onSkill={onSkill} skillRespec={skillRespec} allowFreeRefund={allowFreeSkillRefund} />
        ) : (
          <div className="cs-equipment-page">
            <Equipment character={character} onEquip={onEquip} equipmentBelt={equipmentBelt} />
            {inventory}
          </div>
        )}
      </div>
      </div>
      {levelGuide && <TutorialSpotlight
        selector={levelGuide === 'close' ? '.cs-back' : page === 'traits' ? '.trait-spiral-node[data-arm="junction"]' : '.cs-pages [data-tab="traits"]'}
        label={levelGuide === 'close' ? 'Back' : page === 'traits' ? 'Tap the star' : 'Open Traits'}
      />}
    </dialog>
  );
};

