import { useState } from 'react';
import { ZoomDialog } from './CardZoom';
import { JewelryInfo } from './JewelryInfo';
import { getCard } from '../../../shared/game/cards';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { canUseSinService, sinServiceCardTargets, sinServiceGearTargets, type RunState } from '../../../shared/game/run';
import { gearSalePrice, gluttonyBites, sinServiceFor, type SinService, type SinServiceId } from '../../../shared/game/sinServices';
import { Button } from '../ui/Button';
import { CardView } from './CardView';
import { EventOptionIcon } from './EventOptionIcon';
import { ShopJewelryArt } from './menu/ShopJewelryArt';
import { GoldCoins } from './profileParts';
import { EncounterChoice } from './EncounterScene';

// --- TYPES ---
type MenuProps = { run: RunState; services: readonly SinService[]; onChoose: (service: SinService) => void; onBack: () => void };
type PickerProps = {
  run: RunState; service: SinServiceId; onBack: () => void;
  onConfirm: (target: { index?: number; itemId?: string; indices?: number[] }) => void;
};

// --- HELPERS ---
/** A targeted service is only worth opening when something can take it. */
const hasTarget = (run: RunState, service: SinService) =>
  service.target === 'card' ? sinServiceCardTargets(run, service.id).length > 0
    : service.target === 'item' ? sinServiceGearTargets(run).length > 0 : true;

// --- SERVICE MENU ---
/** The shelf button that swaps the stock for this Sin's services. */
export function ViewServicesButton({ onClick }: { onClick: () => void }) {
  return <Button variant="menu" className="sin-shop-leave" onClick={onClick}>
    <EventOptionIcon label="Services"/> View services
  </Button>;
}

/** One choice per service this Sin offers, then a way back to the stock. */
export function SinServiceMenu({ run, services, onChoose, onBack }: MenuProps) {
  return <div className="sin-service-picker" role="group" aria-label="Services">
    {services.map(service => <EncounterChoice key={service.id} label={service.label}
      detail={service.detail} {...(service.price > 0 && { goldCost: service.price })}
      disabled={!canUseSinService(run, service.id) || !hasTarget(run, service)}
      onClick={() => onChoose(service)}/>)}
    <EncounterChoice label="Back to the wares" detail="Look over the stock again." onClick={onBack}/>
  </div>;
}

// --- PRIDE'S SHELF ---
/** Gear Pride will buy, drawn like shop stock: the piece's art, its name, and what he pays. */
function GearSaleShelf({ run, onSell }: { run: RunState; onSell: (itemId: string) => void }) {
  const [inspectedId, setInspectedId] = useState<string>();
  return <ul className="ring-counter-stock sin-service-gear" aria-label="Equipment the Pinnacle of Strength will buy">
    {sinServiceGearTargets(run).map(itemId => {
      const item = equipmentItem(itemId);
      if (!item) return null;
      const price = gearSalePrice(item.rarity);
      return <li key={itemId} className="ring-counter-item" data-rarity={item.rarity}>
        <button type="button" className="sin-service-gear-inspect" aria-label={'Inspect ' + item.name} aria-haspopup="dialog"
          onClick={() => setInspectedId(itemId)}>
          <span className="ring-counter-name">{item.name}</span>
          <span className="ring-counter-disc"><ShopJewelryArt offer={{ id: item.id, slot: item.slot }}/></span>
        </button>
        {inspectedId === itemId && <ZoomDialog label={item.name} onClose={() => setInspectedId(undefined)}>
          <div className="ring-counter-popover fantasy-float" data-jewelry>
            <JewelryInfo id={item.id} name={item.name} slot={item.slot} equipment={run.character.equipment}/>
          </div>
        </ZoomDialog>}
        <button type="button" className="ring-counter-price" aria-label={'Sell ' + item.name + ' for ' + price + ' Gold'}
          onClick={() => onSell(itemId)}><GoldCoins/> {price}</button>
      </li>;
    })}
  </ul>;
}

// --- TARGET PICKER ---
/** Choose the card copy or piece of equipment a service works on. */
export function SinServicePicker({ run, service, onBack, onConfirm }: PickerProps) {
  const version = run.conquestVersion ?? 0;
  const { detail, target } = sinServiceFor(service, version);
  const bites = gluttonyBites(service, version);
  if (typeof bites === 'number' && bites > 1) return <CoursePicker run={run} service={service} detail={detail} bites={bites} onBack={onBack}
    onConfirm={indices => onConfirm({ indices })}/>;
  return <div className="sin-service-picker" data-gear-buyback={service === 'sellGear' || undefined}>
    <p>{detail}</p>
    {target === 'card'
      ? <div className="sin-service-cards" role="group" aria-label="Choose a card">
        {sinServiceCardTargets(run, service).map(index => <CardView key={index} cardId={run.deck[index]!} size="offer"
          imbues={run.deckImbues?.[index] ?? []} label={'Choose ' + getCard(run.deck[index]!).name + ', deck position ' + (index + 1)}
          onClick={() => onConfirm({ index })}/>)}
      </div>
      : <GearSaleShelf run={run} onSell={itemId => onConfirm({ itemId })}/>}
    <EncounterChoice label="Step back" detail="Choose another service." onClick={onBack}/>
  </div>;
}

/** Gluttony's multi-card plates: toggle exactly `bites` copies, then serve them together. */
function CoursePicker({ run, service, detail, bites, onBack, onConfirm }: {
  run: RunState; service: SinServiceId; detail: string; bites: number; onBack: () => void; onConfirm: (indices: number[]) => void;
}) {
  const [chosen, setChosen] = useState<readonly number[]>([]);
  const toggle = (index: number) => setChosen(current => current.includes(index)
    ? current.filter(entry => entry !== index) : current.length < bites ? [...current, index] : current);
  return <div className="sin-service-picker">
    <p>{detail}</p>
    <div className="sin-service-cards" role="group" aria-label={'Choose ' + bites + ' cards'}>
      {sinServiceCardTargets(run, service).map(index => <CardView key={index} cardId={run.deck[index]!} size="offer"
        imbues={run.deckImbues?.[index] ?? []} selected={chosen.includes(index)}
        label={(chosen.includes(index) ? 'Unselect ' : 'Select ') + getCard(run.deck[index]!).name + ', deck position ' + (index + 1)}
        onClick={() => toggle(index)}/>)}
    </div>
    <EncounterChoice label={'Serve the plate (' + chosen.length + '/' + bites + ')'} detail="He eats every card you picked."
      disabled={chosen.length !== bites} onClick={() => onConfirm([...chosen])}/>
    <EncounterChoice label="Step back" detail="Choose another service." onClick={onBack}/>
  </div>;
}
