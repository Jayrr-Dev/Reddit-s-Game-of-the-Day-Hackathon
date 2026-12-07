import { getCard } from '../../../shared/game/cards';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { canUseSinService, sinServiceCardTargets, sinServiceGearTargets, type RunState } from '../../../shared/game/run';
import { SIN_SERVICE_LINES } from '../../../shared/game/sinShopDialogue';
import { SIN_SERVICES, gearSalePrice, type SinService, type SinServiceId } from '../../../shared/game/sinServices';
import { CardView } from './CardView';
import { EncounterChoice } from './EncounterScene';

// --- TYPES ---
type BarProps = { run: RunState; services: readonly SinService[]; onChoose: (service: SinService) => void };
type PickerProps = {
  run: RunState; service: SinServiceId; onBack: () => void;
  onConfirm: (target: { index?: number; itemId?: string }) => void;
};

// --- HELPERS ---
/** A targeted service is only worth opening when something can take it. */
const hasTarget = (run: RunState, service: SinService) =>
  service.target === 'card' ? sinServiceCardTargets(run, service.id).length > 0
    : service.target === 'item' ? sinServiceGearTargets(run).length > 0 : true;

// --- SERVICE BAR ---
/** One button per service this Sin offers, under the stock. */
export function SinServiceBar({ run, services, onChoose }: BarProps) {
  return <div className="sin-shop-services" role="group" aria-label="Services">
    {services.map(service => <EncounterChoice key={service.id} label={service.label}
      detail={SIN_SERVICE_LINES[service.id].offer} {...(service.price > 0 && { goldCost: service.price })}
      disabled={!canUseSinService(run, service.id) || !hasTarget(run, service)}
      onClick={() => onChoose(service)}/>)}
  </div>;
}

// --- TARGET PICKER ---
/** Choose the card copy or piece of equipment a service works on. */
export function SinServicePicker({ run, service, onBack, onConfirm }: PickerProps) {
  const { detail, target } = SIN_SERVICES[service];
  return <div className="sin-service-picker">
    <p>{detail}</p>
    {target === 'card'
      ? <div className="sin-service-cards" role="group" aria-label="Choose a card">
        {sinServiceCardTargets(run, service).map(index => <CardView key={index} cardId={run.deck[index]!} size="offer"
          imbues={run.deckImbues?.[index] ?? []} label={'Choose ' + getCard(run.deck[index]!).name + ', deck position ' + (index + 1)}
          onClick={() => onConfirm({ index })}/>)}
      </div>
      : sinServiceGearTargets(run).map(itemId => {
        const item = equipmentItem(itemId);
        return item && <EncounterChoice key={itemId} label={'Sell ' + item.name}
          detail={item.rarity + ' ' + item.slot + ' for ' + gearSalePrice(item.rarity) + ' Gold'} onClick={() => onConfirm({ itemId })}/>;
      })}
    <EncounterChoice label="Back" onClick={onBack}/>
  </div>;
}
