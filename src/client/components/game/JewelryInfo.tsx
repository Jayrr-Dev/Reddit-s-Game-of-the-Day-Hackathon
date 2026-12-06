import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import type { EquipmentPower } from '../../../shared/game/equipmentPower';
import { getHero } from '../../../shared/game/heroes';
import { isShopRingId, shopRarity, type RingRarity } from '../../../shared/game/ringShop';
import { STARTER_ITEMS, type Equipment, type EquipmentSlot } from '../../../shared/game/character';
import { EquipmentFrame } from './EquipmentFrame';
import { EquipmentRules } from './EquipmentRules';
import { JewelryIcon } from './jewelry';
import { itemBonusSummary, itemFlavor } from './jewelryCopy';
import './jewelryInfo.css';
import './menu/equipmentLibrary.css';
import { LegendaryText } from '../ui/LegendaryText';

export function JewelryInfo({ id, name, slot, equipment, found = false, compact = false, givenRarity, flavor: ownFlavor, effect, power }: {
  id: string; name: string; slot: EquipmentSlot; equipment?: Equipment | undefined; found?: boolean;
  compact?: boolean; power?: EquipmentPower | undefined; givenRarity?: RingRarity; flavor?: string | undefined; effect?: string | undefined;
}) {
  const item = equipmentItem(id);
  const rarity = givenRarity ?? item?.rarity ?? (isShopRingId(id) ? shopRarity(id) : STARTER_ITEMS.some(starter => starter.id === id) ? 'Starter' : 'Training');
  const boss = item && 'boss' in item ? getHero(item.boss).name : undefined;
  const flavor = ownFlavor ?? (compact ? undefined : itemFlavor[id]);
  const summary = effect ?? itemBonusSummary(id, equipment);
  return <div className="equipment-library equipment-library-item" data-rarity={rarity.toLowerCase()} data-inspection={!compact || undefined}>
    <EquipmentFrame slot={slot} />
    <div className="equipment-library-name">{name}</div>
    <div className="equipment-library-main">
      <span className="equipment-library-art"><JewelryIcon slot={slot} id={id} /></span>
      <div className="equipment-library-meta">
        <div className="equipment-library-type"><LegendaryText text={`${rarity} ${slot}`} /></div>
        {power && <div className="equipment-power-item" data-power={power.percent < 0 ? 'negative' : power.percent >= 150 ? 'high' : undefined}
          title={power.unavailable ? 'No eligible card in the current pool' : `Estimated benefit ${power.benefit.toFixed(1)}; drawback ${power.cost.toFixed(1)}. Compared with a Common ${slot}.`}>
          <span>Power</span> <strong>{power.unavailable ? 'N/A' : `${power.percent}%`}</strong>
        </div>}
        {boss && <span className="equipment-library-source">{found ? 'Boss drop acquired' : compact ? 'Boss drop' : 'Dropped by ' + boss}</span>}
      </div>
    </div>
    <div className="equipment-library-copy">
      {equipment?.broken?.includes(id) && <div className="equipment-library-source">Broken for this run</div>}
      {id === 'vr-r062' && equipment && <div className="equipment-library-source">{equipment.charges?.[id] ?? 2}/2 boosts remaining</div>}
      {item ? <EquipmentRules id={id} sectioned /> :
        <div><span className="equipment-rule-heading">Effects</span>
          <div className={summary.startsWith('+') ? 'equipment-library-starter-bonus' : 'equipment-library-summary'}>{summary}</div>
        </div>}
      {flavor && <p className="jewelry-info-flavor">{flavor}</p>}
    </div>
  </div>;
}

export function BossDropNotice({ id }: { id: string | undefined }) {
  const item = equipmentItem(id);
  return item && 'boss' in item ? <aside className="boss-drop-notice" aria-label="Boss drop acquired">
    <JewelryInfo id={item.id} name={item.name} slot={item.slot} found />
  </aside> : null;
}
