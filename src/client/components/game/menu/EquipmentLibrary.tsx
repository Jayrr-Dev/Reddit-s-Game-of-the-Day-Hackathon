import { equipmentItem } from '../../../../shared/game/equipmentCatalog';
import { equipmentPowerMedian, equipmentPowerOf } from '../../../../shared/game/equipmentPower';
import { STARTER_ITEMS } from '../../../../shared/game/character';
import { isShopRingId, RING_RARITIES, shopRarity } from '../../../../shared/game/ringShop';
import { TRAINING_JEWELRY, isRetiredJewelry } from '../../../../shared/game/trainingJewelry';
import { JewelryInfo } from '../JewelryInfo';
import { itemFlavor } from '../jewelryCopy';
import { ITEMS, isWorldKey } from '../../../../shared/game/items';
import { WorldItemArt } from '../WorldItemArt';
import { FantasyOrnament } from '../../ui/FantasyOrnament';
import { SectionHeading } from '../SectionHeading';

const rarityOf = (id: string) => equipmentItem(id)?.rarity ?? (isShopRingId(id) ? shopRarity(id) : undefined);
const visibleJewelry = TRAINING_JEWELRY.filter(item => !isRetiredJewelry(item.id));
const equipmentGroups = [
  { label: 'Starter', items: STARTER_ITEMS.filter(item => !rarityOf(item.id)) },
  ...RING_RARITIES.map(label => ({
    label,
    items: visibleJewelry.filter(item => rarityOf(item.id) === label),
  })),
];

const medianFor = (items: typeof STARTER_ITEMS, slot: 'ring' | 'amulet') => {
  const scores = items.flatMap(item => {
    const power = item.slot === slot && equipmentPowerOf(item.id);
    return power && !power.unavailable ? [power.percent] : [];
  });
  return scores.length ? Math.round(equipmentPowerMedian(scores)) + '%' : '—';
};

/** Read-only list of every ring and amulet, not just current shop stock. */
export const EquipmentLibrary = () => (
  <>
    <section className="equipment-power-curve col-span-full" aria-label="Equipment power curve">
      <h3>Equipment power curve</h3>
      <p>100% is the median Common item in the same slot. Scores estimate a four-turn fight with a compatible deck and subtract drawbacks. They don’t change gameplay.</p>
      <dl>{equipmentGroups.map(({ label, items }) => <div key={label}>
        <dt>{label}</dt><dd>Ring <b>{medianFor(items, 'ring')}</b></dd><dd>Amulet <b>{medianFor(items, 'amulet')}</b></dd>
      </div>)}</dl>
    </section>
    {equipmentGroups.map(({ label, items }) => items.length > 0 && (
      <section key={label} className="equipment-library col-span-full grid gap-2"
        data-rarity={label.toLowerCase().replace(' ', '-')} aria-label={label}>
        <SectionHeading><span className="equipment-library-heading">{label}</span></SectionHeading>
        <ul className="equipment-library-grid">
          {items.map(item => <li key={item.id} className="equipment-library-entry">
            <JewelryInfo id={item.id} name={item.name} slot={item.slot} compact flavor={item.id === 'iron-ring' ? itemFlavor[item.id] : undefined} power={equipmentPowerOf(item.id)} />
          </li>)}
        </ul>
      </section>
    ))}
    <section className="equipment-library equipment-world col-span-full grid gap-2" data-rarity="world" aria-label="World Items">
      <SectionHeading><span className="equipment-library-heading">World Items</span></SectionHeading>
      <ul className="equipment-library-grid">
        {ITEMS.map(item => <li key={item.id} className="equipment-library-item equipment-world-item">
          <FantasyOrnament />
          <div className="equipment-library-name">{item.name}</div>
          <div className="equipment-library-main"><span className="equipment-library-art"><WorldItemArt item={item} className="cs-jewelry" /></span>
            <div className="equipment-library-type">{isWorldKey(item.id) ? 'Key' : 'World Item'}</div></div>
          <div className="equipment-library-copy"><p className="equipment-library-summary">{item.description}</p></div>
        </li>)}
      </ul>
    </section>
  </>
);
