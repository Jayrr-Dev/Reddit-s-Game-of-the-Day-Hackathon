import { useState } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { SIN_QUEST_DRAFTS } from '../../../../shared/game/sinQuests';
import { SIN_CURIO_NAMES, SIN_CURIO_SCENES } from '../../../../shared/game/sinCurios';
import { CardView } from '../CardView';
import { CardZoom } from '../CardZoom';
import './questLibrary.css';

export function QuestLibrary() {
  const [sin, setSin] = useState<(typeof SIN_CURIO_SCENES)[number]>('greed');
  const [inspected, setInspected] = useState<CardId>();
  return <section className="dev-quest-library" aria-label="Sin quests">
    <header>
      <h2>Sin Card Set</h2>
      <p>Seven hidden quest lines. One Epic and one Legendary from each Sin. Draft for review; not active in Story runs.</p>
    </header>
    <details className="dev-quest-rules" open>
      <summary>Shared quest rules</summary>
      <ul>
        <li>Nothing shows before the requirements are met at an Inn or Shop. The Sin offers the quest there.</li>
        <li>Objectives count after acceptance, unless the requirement explicitly measures progress already made. Claim the Epic before the Legendary quest can unlock.</li>
        <li>The next Shop after completion guarantees a visit from the assigning Sin. The guest can hand over the reward without changing that Shop’s stock. The previous Lord of Wrath is a guest, not a merchant.</li>
        <li>If several rewards are ready, resolve the oldest first, one per Shop visit. Rewards are unique quest cards, not ordinary shop stock, loot, or draft picks.</li>
        <li>These thresholds are for one Story run. Gold means unspent run Gold, and the campaign has nine region bosses.</li>
      </ul>
    </details>
    <nav className="dev-quest-sins" aria-label="Choose a Sin">
      {SIN_CURIO_SCENES.map(value => <button key={value} type="button" aria-pressed={value === sin} onClick={() => setSin(value)}>
        {value === 'wrath' ? 'Previous Lord of Wrath' : value[0]!.toUpperCase() + value.slice(1)}
      </button>)}
    </nav>
    <h3>{sin === 'wrath' ? 'Previous Lord of Wrath' : SIN_CURIO_NAMES[sin]}</h3>
    {SIN_QUEST_DRAFTS[sin].map(quest => {
      const card = getCard(quest.card);
      return <article key={quest.card} className="dev-quest-entry" data-rarity={card.rarity}>
        <div>
          <p className="dev-quest-rarity">{card.rarity === 'epic' ? 'Epic quest' : 'Legendary quest'}</p>
          <h4>{quest.title}</h4>
          <dl>
            <dt>Unlock</dt><dd>{quest.trigger}</dd>
            <dt>Objective</dt><dd>{quest.objective}</dd>
            <dt>Offer</dt><dd>“{quest.offer}”</dd>
            <dt>Turn-in</dt><dd>“{quest.turnIn}”</dd>
            {sin === 'wrath' && card.rarity === 'legendary' && <>
              <dt>Triggered event</dt><dd>Claim Ruin Unbound to receive the invitation to The Seventh Seal.</dd>
            </>}
          </dl>
        </div>
        <figure aria-label={card.name + ' reward'}>
          <CardView cardId={quest.card} label={'Inspect ' + card.name} onClick={() => setInspected(quest.card)} />
          <figcaption>Quest reward</figcaption>
        </figure>
      </article>;
    })}
    {inspected && <CardZoom id={inspected} onClose={() => setInspected(undefined)} />}
  </section>;
}
