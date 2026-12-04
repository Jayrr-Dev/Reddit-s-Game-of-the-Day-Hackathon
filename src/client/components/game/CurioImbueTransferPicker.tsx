import { useState } from 'react';
import { getCard } from '../../../shared/game/cards';
import { describeImbueGift } from '../../../shared/game/describe';
import { storyCurioImbueDonors, storyCurioImbueRecipients, type RunState } from '../../../shared/game/run';
import type { CurioDeckCopy } from '../../../shared/game/storyCurioDeckOperations';
import { CardView } from './CardView';
import { EncounterChoice } from './EncounterScene';

export function CurioImbueTransferPicker({ run, price, onBack, onLeave, onConfirm }: {
  run: RunState; price: number; onBack: () => void; onLeave: () => void;
  onConfirm: (donor: CurioDeckCopy, recipient: CurioDeckCopy, index: number) => void;
}) {
  const [donor, setDonor] = useState<CurioDeckCopy>();
  const [giftIndex, setGiftIndex] = useState<number>();
  const [recipient, setRecipient] = useState<CurioDeckCopy>();
  const gift = donor && giftIndex !== undefined ? run.deckImbues?.[donor.index]?.[giftIndex] : undefined;
  const selected = donor && recipient && gift && giftIndex !== undefined;
  const list = donor && giftIndex !== undefined ? storyCurioImbueRecipients(run, donor, giftIndex) : storyCurioImbueDonors(run);
  const back = () => {
    if (recipient) setRecipient(undefined);
    else if (giftIndex !== undefined) setGiftIndex(undefined);
    else if (donor) setDonor(undefined);
    else onBack();
  };

  return <>
    <div className="encounter-reward-card curio-wager-cards" role="group"
      aria-label={selected ? 'Preview exact transfer' : !donor ? 'Choose a donor card' : giftIndex === undefined ? 'Choose an Imbue' : 'Choose a recipient'}>
      {selected ? <>
        <CardView cardId={donor.card} size="offer" imbues={run.deckImbues?.[donor.index] ?? []}/>
        <CardView cardId={recipient.card} size="offer" imbues={[...(run.deckImbues?.[recipient.index] ?? []), gift]}/>
        <p role="status">{describeImbueGift(gift.gift, getCard(recipient.card))} moves to {getCard(recipient.card).name}. {getCard(donor.card).name} is destroyed.</p>
      </> : donor && giftIndex === undefined
        ? run.deckImbues?.[donor.index]?.map((source, index) =>
          storyCurioImbueRecipients(run, donor, index).length ? <EncounterChoice key={index}
            label={describeImbueGift(source.gift, getCard(donor.card))} onClick={() => setGiftIndex(index)}/> : null)
        : list.map(copy => <CardView key={copy.index} cardId={copy.card} size="offer" imbues={run.deckImbues?.[copy.index] ?? []}
          label={(donor ? 'Recipient: ' : 'Donor: ') + getCard(copy.card).name + ', deck position ' + (copy.index + 1)}
          onClick={() => donor ? setRecipient(copy) : setDonor(copy)}/>)}
    </div>
    {selected && <EncounterChoice label="Confirm Transfer" goldCost={price} onClick={() => onConfirm(donor, recipient, giftIndex)}/>}
    <EncounterChoice label="Back" onClick={back}/>
    <EncounterChoice label="Leave" onClick={onLeave}/>
  </>;
}
