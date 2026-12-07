import { useEffect, useState, useSyncExternalStore } from 'react';
import { storyPandoraArtifact } from '../../../shared/game/pandoraArtifacts';
import { PandoraArtifactButton } from './PandoraArtifact';
import { pandoraRunCopy, type PandoraRunEffect } from '../../../shared/game/pandora';
import { BASE_CARRY_CAPACITY, carrySlotsForBag } from '../../../shared/game/capacityUpgrades';
import { isActiveCard } from '../../../shared/game/cardAvailability';
import { type CarryCard } from '../../../shared/game/carryCards';
import { isUniqueInDeck } from '../../../shared/game/unique';
import { ENDLESS_CLASS_TYPES } from '../../../shared/game/endlessDraft';
import { createCombatant } from '../../../shared/game/combatant';
import type { PlayerBuild } from '../../../shared/game/playerBuild';
import { starterNames, starterDeck, type StarterName } from '../../../shared/game/starters';
import { apiClient } from '../../lib/apiClient';
import { getVolume, subscribeVolume } from '../../lib/gameAudio';
import { STARTER_THEMES, useMapAudio } from '../../lib/mapAudio';
import { localBuild } from '../../lib/playerBuild';
import { Button } from '../ui/Button';
import { MenuBackButton } from '../ui/MenuBackButton';
import { CarryBagDialog } from './CarryBagDialog';
import { ClassPresentation } from './ClassFrame';
import './classPicker.css';
import { PileDialog } from './combat/PileDialog';

export function StarterPicker({ accountId, starting, onBack, onConfirm }: {
  accountId?: string | undefined; starting: boolean; onBack:()=>void; onConfirm:(build:PlayerBuild, carryIds?: string[])=>void;
}) {
  const [build,setBuild]=useState(()=>localBuild(accountId));
  const [inspect,setInspect]=useState<StarterName|null>(null);
  const [loading,setLoading]=useState(!!accountId);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [capacity, setCapacity] = useState(BASE_CARRY_CAPACITY);
  const [carry, setCarry] = useState<CarryCard[]>([]);
  const [pending, setPending] = useState<PandoraRunEffect>();
  const [carryIds, setCarryIds] = useState<string[]>([]);
  const [showBag, setShowBag] = useState(false);
  const starter = build.decks[build.selected] ?? starterDeck(build.selected);
  const selectedCarry: CarryCard[] = [];
  for (const id of carryIds) {
    const card = carry.find(candidate => candidate.id === id);
    if (card && !isUniqueInDeck([...starter, ...selectedCarry.map(entry => entry.cardId)], card.cardId)) selectedCarry.push(card);
  }
  function pack(id: string) {
    const card = carry.find(entry => entry.id === id);
    if (selectedCarry.length >= capacity || !card || selectedCarry.some(entry => entry.id === id) ||
      isUniqueInDeck([...starter, ...selectedCarry.map(entry => entry.cardId)], card.cardId)) return;
    setCarryIds([...selectedCarry.map(entry => entry.id), id]);
  }
  const artifact = storyPandoraArtifact(pending);
  const cursed = pending && !artifact;
  const [attacker]=useState(()=>createCombatant(66, 66));
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  useMapAudio({ mapId: STARTER_THEMES[build.selected], active: !loading && !error, bossActive: false, musicVolume: musicVolume / 100, sfxVolume: 0 });
  useEffect(()=>{
    if(!accountId)return;
    let live=true;setLoading(true);setError(false);
    apiClient.profile(accountId).then(result => {
      if (!live) return;
      setBuild(result.build);
      setPending(result.nextEffect);
      setCarry((result.carryCards ?? []).filter(entry => isActiveCard(entry.cardId)));
      setCapacity(carrySlotsForBag(result.items ?? {}));
    })
      .catch(()=>{if(live)setError(true);}).finally(()=>{if(live)setLoading(false);});
    return ()=>{live=false;};
  },[accountId,retry]);
  return <main className="starter-picker">
    <MenuBackButton onClick={onBack} disabled={starting} />
    <header className="starter-header"><h1>Choose your class</h1>
    {!loading && artifact && <PandoraArtifactButton artifact={artifact} />}
    {!loading && cursed && <p className="starter-curse" role="status"><strong>Cursed: {pandoraRunCopy(pending).title}</strong><span>{pandoraRunCopy(pending).detail.replace('your next conquest', 'this run')}</span></p>}
  </header>
    {loading ? <p>Loading decks…</p> : error ? <div role="alert">Could not load your saved decks. <Button variant="menu" onClick={()=>setRetry(retry+1)}>Retry</Button></div> :
    <div className="starter-grid" aria-label="Campaign classes">{starterNames.map(name=>{
      const selected=build.selected===name;
      return <article key={name} className="starter-option class-pick" data-class={name} data-selected={selected}>
        <button type="button" className="starter-select" aria-pressed={selected} aria-label={'Select '+name} disabled={starting} onClick={()=>setBuild({...build,selected:name})}>
          <ClassPresentation name={name} focus={ENDLESS_CLASS_TYPES[name]} selected={selected} />
        </button>
        <Button variant="menu" disabled={starting} aria-haspopup="dialog" aria-label={'Inspect '+name+' deck'} onClick={()=>setInspect(name)}>Inspect</Button>
      </article>;
    })}</div>}
    <footer className="starter-footer">
      <Button variant="menu" disabled={loading || error || starting} aria-haspopup="dialog" onClick={() => setShowBag(true)}>Bring a Card</Button>
      {selectedCarry.length > 0 && <small>In bag: {selectedCarry.length}/{capacity}</small>}
      <Button variant="menuPrimary" disabled={loading||error||starting} onClick={()=>onConfirm(build, selectedCarry.map(card => card.id))}>{starting?'Starting.':'Begin'}</Button>
    </footer>
    {showBag && <CarryBagDialog cards={carry} starter={starter} capacity={capacity} selected={selectedCarry} onPack={pack} onRemove={id => setCarryIds(current => current.filter(entry => entry !== id))} onClose={() => setShowBag(false)} />}
    {inspect && <PileDialog pile="deck" titleOverride={inspect+' starter deck'} cards={build.decks[inspect]??starterDeck(inspect)} attacker={attacker} killsThisTurn={0} usesSpent={{}} onClose={()=>setInspect(null)}/>}
  </main>;
}
