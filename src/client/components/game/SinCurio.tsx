import { useState } from 'react';
import { canBuySinCurio, imbueBoxTargets, sinCurioGold, type RunAction, type RunState } from '../../../shared/game/run';
import { getCard, type CardId } from '../../../shared/game/cards';
import { describeCard } from '../../../shared/game/describe';
import { SIN_SCENES } from '../../content/sinScenes';
import { Button } from '../ui/Button';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { EquipmentRules } from './EquipmentRules';
import { ShopJewelryArt } from './menu/ShopJewelryArt';
import { MysteryChest } from './menu/MysteryReveal';
import forge from '../../assets/terrain/dwarf-forge-hall.webp';
import { SinRoomArt } from './SinRoomArt';

/** A bought box targets a visible deck copy, rather than waiting to draw an Imbue. */
function ImbueBoxChoice({ run, cardId, onAction }: { run: RunState; cardId: CardId; onAction: (action: RunAction) => void }) {
  const [selected, setSelected] = useState<number>();
  const targets = imbueBoxTargets(run, cardId);
  return <>
    <p className="text-sm text-ink">Choose one card to imbue for this run.</p>
    <p className="text-xs text-ink/80">{describeCard(cardId).filter(line => line !== 'Destroy').join(' / ')}</p>
    <ul aria-label="Compatible deck cards" className="grid max-h-36 gap-1 overflow-y-auto min-[450px]:grid-cols-2">
      {targets.map(index => {
        const target = run.deck[index]!;
        const existing = run.deckImbues?.[index]?.length ?? 0;
        return <li key={index}><button type="button" aria-pressed={selected === index}
          aria-label={getCard(target).name + ', deck card ' + (index + 1) + (existing ? ', ' + existing + ' Imbues' : '')}
          className={'w-full rounded border p-1.5 text-left text-xs text-ink ' + (selected === index ? 'border-accent bg-accent/20' : 'border-accent/30 bg-surface')}
          onClick={() => setSelected(index)}>
          <strong>{getCard(target).name}</strong><small className="ml-1 text-ink/70">#{index + 1}{existing ? ' · ' + existing + ' Imbued' : ''}</small>
        </button></li>;
      })}
    </ul>
    <EncounterChoice label="Apply Imbue" disabled={selected === undefined || !targets.includes(selected)}
      onClick={() => selected !== undefined && onAction({ type: 'applyImbueBox', index: selected })} />
    <EncounterChoice label="Leave without applying" onClick={() => onAction({ type: 'sinCurioExit' })} />
  </>;
}

export function SinCurio({ run, onAction }: { run: RunState; onAction: (action: RunAction) => void }) {
  const { phase } = run;
  if (phase.kind !== 'sin-curio') return null;
  const scene = SIN_SCENES[phase.sin];
  const smith = phase.blacksmith;
  return <EncounterScene title={smith ? smith.sloth ? 'Sloth, the Blacksmith' : 'Blacksmith' : scene.name}
    kicker={smith ? 'Imbue Merchant' : 'Sin curio'} art={smith
      ? smith.sloth ? <SinRoomArt sin="sloth" backdrop={forge} /> : <EncounterImage src={forge} />
      : <SinRoomArt sin={phase.sin} />}
    description={phase.offers.length > 0 ? <p aria-live="polite">{sinCurioGold(run)} Run Gold</p> : undefined}
    result={smith?.revealed ? 'Revealed: ' + getCard(smith.revealed).name : smith?.applied ? 'Imbued: ' + getCard(smith.applied).name : undefined}>
      {smith?.revealed ? <ImbueBoxChoice run={run} cardId={smith.revealed} onAction={onAction} />
      : phase.offers.length > 0 && <ul className={'grid grid-cols-1 gap-1.5 overflow-y-auto min-[450px]:grid-cols-2 ' + (phase.sin === 'envy' ? 'max-h-[min(48dvh,24rem)]' : 'max-h-44')}>
        {phase.offers.map((offer, index) => <li key={index} className="flex items-center justify-between gap-2 rounded border border-accent/30 bg-surface p-1.5">
          {offer ? <>
            {offer.kind === 'item' && <div className="h-8 w-8 shrink-0"><ShopJewelryArt offer={offer} /></div>}
            {offer.kind === 'card' && offer.mystery && <div className="size-8 shrink-0"><MysteryChest /></div>}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-ink">{offer.name}</div>
              <small className="block text-[10px] text-ink/70">{offer.kind === 'card' && offer.mystery ? 'Mystery Imbue' : offer.rarity + ' · ' + (offer.kind === 'item' ? offer.slot : smith ? 'Imbue' : 'card')}</small>
              {offer.kind === 'item' ? <EquipmentRules id={offer.id} className="text-[10px] leading-tight text-ink/85" />
                : <p className="text-[10px] leading-tight text-ink/85">{offer.mystery ? 'Imbue one deck card here, outside battle.' : describeCard(offer.id).join(' / ')}</p>}
            </div>
            <Button variant="menu" aria-label={'Buy ' + offer.name + ' for ' + offer.price + ' Gold'} disabled={!canBuySinCurio(run, offer)}
              onClick={() => onAction({ type: 'sinCurioBuy', index })}>{offer.price} G</Button>
          </> : <span className="text-xs text-ink/70">Sold</span>}
        </li>)}
      </ul>}
    {!smith?.revealed && <EncounterChoice label="Leave" onClick={() => onAction({ type: 'sinCurioExit' })} />}
  </EncounterScene>;
}
