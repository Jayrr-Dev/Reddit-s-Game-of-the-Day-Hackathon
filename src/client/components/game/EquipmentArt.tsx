import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import './equipmentArt.css';

export function EquipmentArt({ item, className, size }: {
  item: NonNullable<ReturnType<typeof equipmentItem>>;
  className: string;
  size: number;
}) {
  const rarity = item.slot === 'ring' ? item.rarity.toLowerCase() : undefined;
  return <img className={className} src={'/equipment/' + item.art} data-ring-rarity={rarity}
    alt="" width={size} height={size} />;
}
