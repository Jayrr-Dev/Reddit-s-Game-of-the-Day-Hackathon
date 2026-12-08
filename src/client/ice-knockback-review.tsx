import { useState } from 'react';
import type { CombatState } from '../shared/game/types';
import { endTurn, startCombat } from '../shared/game/combat';
import { createCharacter } from '../shared/game/character';
import { IsAdmin } from './lib/adminRole';
import { mountApp } from './lib/mountApp';
import { CombatView } from './components/game/CombatView';
import { mapIndexOf } from './components/game/combat/Backdrop';
const deck = ['darkCloak', 'backhand', 'arrowShot'] as const;
const character = createCharacter();
function Review() {
  const [combat, setCombat] = useState<CombatState>(() => {
    const fight = startCombat({ hp: 66, maxHp: 66, heroIds: ['glacierWarden'], might: 1, seed: 3, deck, regionalMoveRegion: 1 });
    return { ...fight, player: { ...fight.player, statuses: { ...fight.player.statuses, frost: 12 } },
      heroes: fight.heroes.map(unit => ({ ...unit, row: 'front' as const, moveIndex: 1 })) };
  });
  return <><div style={{position:"absolute",right:12,top:55,zIndex:80,display:"flex",gap:8}}>
    <button className="button" style={{background:"#20172a",color:"#fff",padding:"6px 10px",borderRadius:5}} onClick={() => document.querySelector<HTMLButtonElement>("button.table-end")?.click()}>Take the hit</button>
    <button style={{background:"#20172a",color:"#fff",padding:"6px 10px",borderRadius:5}} onClick={() => location.reload()}>Reset</button>
  </div><CombatView character={character} combat={combat} deck={deck} score={0} where="Frost Shatter Practice"
    campaignLocation="Frozen Lake" terrainIndex={Math.max(0, mapIndexOf('Frozen Lake'))} musicMuted
    onAction={action => { if (action.type === 'endTurn') setCombat(state => endTurn(state)); }} /></>;
}
mountApp(<IsAdmin.Provider value><Review /></IsAdmin.Provider>);
