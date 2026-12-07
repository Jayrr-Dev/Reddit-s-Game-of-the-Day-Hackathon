import { EventOptionIcon } from '../EventOptionIcon';
import { useState } from 'react';
import { EventActionCopy } from '../EncounterScene';
import { EventRuleText } from '../EventRuleText';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import gildedVault from '../../../assets/terrain/boss/secret/gilded-vault.webp';
import reliquary from '../../../assets/terrain/event-unclaimed-reliquary.webp';

import road from '../../../assets/terrain/wayside-road.webp';
import ruins from '../../../assets/terrain/ancient-ruins.webp';
import { eventIllustration } from './eventIllustrations';

type DemoProps = { onClose: () => void };

const bossKeys = [
  { region: 'Gilded Lowlands', boss: 'Greed', seal: 'Find the Door into Gold' },
  { region: 'Glacier March', boss: 'Sloth', seal: 'Clear three route stops' },
  { region: 'Veiled Wilds', boss: 'Envy', seal: "Find the Druid's Seed" },
  { region: 'Threefold Reach', boss: 'the Holy Dragon', seal: 'Defeat the Abbess' },
  { region: 'Dawnfire Basin', boss: 'The Pinnacle of Strength', seal: 'Reach the Oasis' },
] as const;

export function MysteriousKeyDemo({ onClose }: DemoProps) {
  const [index, setIndex] = useState<number>();
  const [stage, setStage] = useState<'find' | 'carry' | 'lock' | 'opened'>('find');
  const key = index === undefined ? undefined : bossKeys[index];
  return <section className="demo-table event-prototype fortune-stage mysterious-key-stage" aria-label="Mysterious Key">
    <header className="demo-table-heading">
      <span>Playable prototype</span><h1>Mysterious Key</h1>
      <p>A heavy iron key lies in the dust. Its teeth are still warm.</p>
    </header>
    <ProgressiveImg className="event-prototype-plate" src={stage === 'lock' || stage === 'opened'
      ? eventIllustration('mysterious-key-gate') ?? gildedVault
      : stage === 'find' ? eventIllustration('mysterious-key') ?? ruins : road} alt="" />
    {stage !== 'find' && <div className="event-prototype-result" role="status">
      <strong>{stage === 'opened' ? 'The gate opens' : stage === 'lock' ? 'An unmarked gate' : 'Mysterious Key found'}</strong>
      <p>{stage === 'opened' && key ? 'Beyond the gate, you hear something stir.'
        : stage === 'lock' ? 'The key fits a lock in the gate.' : 'There is no mark to say who it belonged to.'}</p>
    </div>}
    <div className="event-prototype-actions">
      {stage === 'find' && <button type="button" onClick={() => {
        setIndex(Math.floor(Math.random() * bossKeys.length)); setStage('carry');
      }}><EventActionCopy title="Take the key" detail="Pick it out of the dust."/></button>}
      {stage === 'carry' && <button type="button" onClick={() => setStage('lock')}><EventActionCopy title="Continue down the road" detail="Keep the cold brass close."/></button>}
      {stage === 'lock' && <button type="button" onClick={() => setStage('opened')}><EventActionCopy title="Try the key" detail="Turn it slowly in the lock."/></button>}
      {stage !== 'find' && <button type="button" onClick={() => { setIndex(undefined); setStage('find'); }}>Reset demo</button>}
      <button type="button" className="inline-flex items-center justify-center gap-1 [&>svg]:size-5" onClick={onClose}><EventOptionIcon label="Leave"/><EventActionCopy title="Leave" detail="Leave the lock to its silence."/></button>
    </div>
  </section>;
}

const vaultStock = [
  { name: 'Thorn Band', percent: 10, detail: 'Sample ring · Return damage when hit.' },
  { name: 'Ashglass Talisman', percent: 15, detail: 'Sample amulet · Start combat with Guard.' },
  { name: 'Vial of Malice', percent: 20, detail: 'Sample artifact · Apply extra Hex on your first hit.' },
  { name: 'Cinder Sigil', percent: 25, detail: 'Sample ring · Apply extra Burn.' },
  { name: 'Bloodbound Hourglass', percent: 35, detail: 'Sample artifact · Draw an extra card on turn one.' },
  { name: 'Heart of the Vault', percent: 45, detail: 'Sample amulet · Increase affliction damage.' },
] as const;

const curios = ['Ruined shrine', 'Hollow obelisk', 'Sealed grotto'] as const;
const maxHp = 100;
const startingHp = 42;

export function HexVaultKeyDemo({ onClose }: DemoProps) {
  const [door, setDoor] = useState<number>();
  const [stage, setStage] = useState<'key' | 'curio' | 'door' | 'vault'>('key');
  const [visited, setVisited] = useState<number[]>([]);
  const [hp, setHp] = useState(startingHp);
  const [purchased, setPurchased] = useState<string>();
  const reset = () => { setDoor(undefined); setStage('key'); setVisited([]); setHp(startingHp); setPurchased(undefined); };
  return <section className="demo-table event-prototype" aria-label="Mysterious Key II">
    <header className="demo-table-heading">
      <span>Playable prototype</span><h1>Mysterious Key II</h1>
      <p>{stage === 'key' ? 'An unmarked key turns up in an old satchel.'
        : stage === 'curio' ? 'The road carries you into the next region. Choose a Curio to inspect.'
          : stage === 'door' ? 'A door is hidden behind the Curio. Its lock matches your key.'
          : 'Choose one of six items. Prices are a percentage of max HP; a purchase cannot be lethal.'}</p>
    </header>
    <ProgressiveImg className="event-prototype-plate" src={stage === 'vault' ? eventIllustration('mysterious-key-2-vault') ?? reliquary
      : stage === 'door' ? eventIllustration('mysterious-key-2-door') ?? ruins
      : stage === 'key' ? eventIllustration('mysterious-key-2') ?? road : road} alt="" />
    {stage === 'curio' && <div className="event-prototype-choices">
      {curios.map((name, i) => <button key={name} type="button" disabled={visited.includes(i)} onClick={() => {
        if (i === door) setStage('door');
        else setVisited(prev => [...prev, i]);
      }}>{name}{visited.includes(i) && ' (empty)'}</button>)}
    </div>}
    {stage === 'vault' && <>
      <div className="event-prototype-result" role="status">
        <strong>{purchased ? `${purchased} added to demo inventory` : 'The Hidden Vault'}</strong>
        <p><EventRuleText text={'Demo HP: ' + hp + ' / ' + maxHp}/>{purchased ? ' · Purchase used' : ' · One purchase available'}</p>
      </div>
      <div className="event-prototype-choices hex-vault-stock">
        {vaultStock.map(item => {
          const cost = Math.ceil(maxHp * item.percent / 100);
          return <button type="button" key={item.name} disabled={Boolean(purchased) || hp <= cost} onClick={() => {
            if (purchased || hp <= cost) return;
            setHp(hp - cost); setPurchased(item.name);
          }}>
            <strong>{item.name}</strong><small><EventRuleText text={item.detail}/></small>
            <span><EventRuleText text={item.percent + '% max HP (' + cost + ' HP)'}/>{hp <= cost && !purchased ? ' · Not enough HP' : ''}</span>
          </button>;
        })}
      </div>
    </>}
    <div className="event-prototype-actions">
      {stage === 'key' && <button type="button" onClick={() => {
        setDoor(Math.floor(Math.random() * curios.length)); setStage('curio');
      }}><EventActionCopy title="Pocket the key" detail="Close your hand around it."/></button>}
      {stage === 'door' && <button type="button" onClick={() => setStage('vault')}><EventActionCopy title="Try the key" detail="Turn it slowly in the lock."/></button>}
      {stage !== 'key' && <button type="button" onClick={reset}>Reset demo</button>}
      <button type="button" className="inline-flex items-center justify-center gap-1 [&>svg]:size-5" onClick={onClose}><EventOptionIcon label="Leave"/><EventActionCopy title="Leave" detail="Leave the lock to its silence."/></button>
    </div>
  </section>;
}
