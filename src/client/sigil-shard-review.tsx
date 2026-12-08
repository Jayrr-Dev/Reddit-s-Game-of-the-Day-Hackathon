import { useState } from 'react';
import { CardView } from './components/game/CardView';
import { mountApp } from './lib/mountApp';
import { playCard, startCombat, startPlayerTurn } from '../shared/game/combat';
import { typeBonus } from '../shared/game/combatant';
const start = startCombat({ hp: 99, maxHp: 99, deck: ['sigilShard'], heroIds: ['squire'], might: 1, seed: 3 });
const initial = { ...start, hand: ['sigilShard' as const], energy: 5 };
function Review() {
  const [state, set] = useState(initial as typeof start);
  const active = state.lastingPlays?.[0];
  const reset = !active && state.turn !== initial.turn;
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center gap-5 p-6 text-center">
    <h1 className="text-xl font-bold">Sigil Shard</h1>
    <CardView cardId="sigilShard" attacker={state.player} isPreview />
    <button type="button" className="rounded bg-amber-900 px-5 py-2 text-white" onClick={() => set(active ? startPlayerTurn(state) : reset ? initial : playCard(state, 0, -1))}>
      {active ? 'Next turn' : reset ? 'Reset' : 'Cast Sigil Shard'}
    </button>
    <p aria-live="polite">Surge {typeBonus(state.player, 'magic')} · {active ? active.expiresOnTurn - state.turn + ' turns left' : 'Not active'} · Enemy {state.heroes[0]?.hp} HP</p>
  </main>;
}
mountApp(<Review />);

