import { useState } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { APPLE_QUEST_CHANCE, APPLE_QUEST_COUNT, APPLE_QUEST_SPEND, REALM_APPLE_QUEST_COUNT, REALM_APPLE_QUEST_SPEND } from '../../../../shared/game/ringShop';
import { APPLE_QUEST_COMPLETE, QUEST_CALLOUT, QUEST_DIALOGUE, REALM_QUEST_COMPLETE } from '../../../content/metatronQuestDialogue';
import { SIN_QUEST_DRAFTS, WRATH_SECRET_KEY } from '../../../../shared/game/sinQuests';
import { SIN_CURIO_NAMES, SIN_CURIO_SCENES } from '../../../../shared/game/sinCurios';
import { CardView } from '../CardView';
import { CardZoom } from '../CardZoom';
import './questLibrary.css';

const metatronQuests = [
  {
    title: 'Apples for Metatron',
    trigger: `After spending ${APPLE_QUEST_SPEND.toLocaleString('en-CA')} Gold total in Metatron’s shop, each paid purchase has a ${APPLE_QUEST_CHANCE}% chance to trigger the offer.`,
    objective: `Bring Metatron ${APPLE_QUEST_COUNT} Apples.`,
    offer: [QUEST_CALLOUT, ...QUEST_DIALOGUE.offered],
    turnIn: APPLE_QUEST_COMPLETE,
    card: 'goldenApple',
  },
  {
    title: 'Realm Apples for Metatron',
    trigger: `Complete the first quest and reach ${REALM_APPLE_QUEST_SPEND.toLocaleString('en-CA')} total Gold spent in Metatron’s shop. Each eligible paid purchase has a ${APPLE_QUEST_CHANCE}% chance to trigger the offer.`,
    objective: `Bring Metatron ${REALM_APPLE_QUEST_COUNT} Realm Apples.`,
    offer: [QUEST_CALLOUT, ...QUEST_DIALOGUE.realm],
    turnIn: REALM_QUEST_COMPLETE,
    card: 'enchantedGoldenApple',
  },
] as const;

export function QuestLibrary() {
  const [sin, setSin] = useState<(typeof SIN_CURIO_SCENES)[number] | 'metatron'>('greed');
  const [inspected, setInspected] = useState<CardId>();
  const isMetatron = sin === 'metatron';
  const quests = isMetatron ? metatronQuests : SIN_QUEST_DRAFTS[sin];
  return <section className="dev-quest-library" aria-label="Quest library">
    <header>
      <h2>Quest Library</h2>
      <p>{isMetatron ? 'Metatron’s two Apple quests are active in Story. This admin preview shows the hidden rewards.' : 'Red Trail and What They Have are active in new Story runs. The remaining Sin questlines are drafts.'}</p>
    </header>
    {isMetatron ? <details className="dev-quest-rules" open>
      <summary>Metatron’s quest rules</summary>
      <ul>
        <li>Gold spent and Apples collected carry across runs. Free purchases do not roll for offers.</li>
        <li>Turn in the Apples at Metatron’s shop. Each reward is granted once to the Album and stays hidden from players until claimed.</li>
      </ul>
    </details> : <details className="dev-quest-rules" open>
      <summary>Shared quest rules</summary>
      <ul>
        <li>Nothing shows before the requirements are met at an Inn or Shop. The Sin offers the quest there.</li>
        <li>Objectives count after acceptance, unless the requirement explicitly measures progress already made. Claim the Epic before the Legendary quest can unlock.</li>
        <li>The next Shop after completion guarantees a visit from the assigning Sin. The guest can hand over the reward without changing that Shop’s stock. The previous Lord of Wrath is a guest, not a merchant.</li>
        <li>If several rewards are ready, resolve the oldest first, one per Shop visit. Rewards are unique quest cards, not ordinary shop stock, loot, or draft picks.</li>
        <li>Gold means unspent run Gold. Envy counts Tomes in the account inventory, including Tomes purchased in this run. The campaign has nine region bosses.</li>
      </ul>
    </details>}
    <nav className="dev-quest-sins" aria-label="Choose a quest giver">
      {SIN_CURIO_SCENES.map(value => <button key={value} type="button" aria-pressed={value === sin} onClick={() => setSin(value)}>
        {value === 'wrath' ? 'Previous Lord of Wrath' : value[0]!.toUpperCase() + value.slice(1)}
      </button>)}
      <button type="button" aria-pressed={isMetatron} onClick={() => setSin('metatron')}>Metatron</button>
    </nav>
    <h3>{isMetatron ? 'Metatron the Fallen Angel' : sin === 'wrath' ? 'Previous Lord of Wrath' : SIN_CURIO_NAMES[sin]}</h3>
    {quests.map(quest => {
      const card = getCard(quest.card);
      return <article key={quest.card} className="dev-quest-entry" data-rarity={card.rarity}>
        <div>
          <p className="dev-quest-rarity">{card.rarity === 'epic' ? 'Epic quest' : 'Legendary quest'}</p>
          <h4>{quest.title}</h4>
          <dl>
            <dt>Unlock</dt><dd>{quest.trigger}</dd>
            <dt>Objective</dt><dd>{quest.objective}</dd>
            <dt>Offer</dt><dd>{typeof quest.offer === 'string' ? '“' + quest.offer + '”' : <ol className="dev-quest-dialogue">
              {quest.offer.map(line => <li key={line}>“{line}”</li>)}
            </ol>}</dd>
            <dt>Turn-in</dt><dd>“{quest.turnIn}”</dd>
            {sin === 'wrath' && card.rarity === 'epic' && <>
              <dt>Hidden turn-in reward</dt><dd>{WRATH_SECRET_KEY}</dd>
            </>}
          </dl>
        </div>
        <figure aria-label={card.name + ' reward'}>
          <CardView cardId={quest.card} label={'Inspect ' + card.name} onClick={() => setInspected(quest.card)} />
          <figcaption>{quest.card === 'sinWrathLegendary' ? 'Secret boss victory reward' : 'Quest reward'}</figcaption>
        </figure>
      </article>;
    })}
    {inspected && <CardZoom id={inspected} onClose={() => setInspected(undefined)} />}
  </section>;
}
