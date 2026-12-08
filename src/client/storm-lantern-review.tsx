import { useState } from 'react';
import { CardView } from './components/game/CardView';
import { mountApp } from './lib/mountApp';
import { playCard, startCombat } from '../shared/game/combat';
import { openPlacementSlots, tickFieldTriggers } from '../shared/game/fieldObjects';

const start = startCombat({ hp: 90, maxHp: 90, deck: ['stormLantern'], heroIds: ['squire', 'squire', 'archer'], might: 1, seed: 4 });
const initial = {
  ...start, hand: ['stormLantern' as const], energy: 10,
  heroes: start.heroes.map((hero, index) => ({
    ...hero, hp: 60, maxHp: 60, row: index === 2 ? 'horizon' as const : 'front' as const, col: index,
  })),
};

function Review() {
  const [combat, setCombat] = useState(initial as typeof start);
  const placed = combat.fieldObjects?.[0];
  const detonated = !!combat.fieldExplosions?.length;
  function place() {
    const slots = openPlacementSlots(combat);
    const slot = slots.find(value => value === 3) ?? slots[0];
    if (slot !== undefined) setCombat(playCard(combat, 0, slot, [slot]));
  }
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center gap-5 p-6 text-center">
    <h1 className="text-xl font-bold">Storm Lantern</h1>
    <CardView cardId="stormLantern" attacker={combat.player} usesSpent={combat.usesSpent.stormLantern ?? 0} isPreview />
    <button className="rounded bg-amber-900 px-5 py-2 text-white" type="button" onClick={detonated ? () => setCombat(initial) : placed ? () => setCombat(tickFieldTriggers(combat)) : place}>
      {detonated ? 'Reset' : placed ? 'Advance Trigger (' + placed.hitsRemaining + ')' : 'Place Storm Lantern'}
    </button>
    <ul className="space-y-2" aria-live="polite">{combat.heroes.map((hero, index) =>
      <li key={hero.uid}>{index === 2 ? 'Archer' : 'Squire ' + (index + 1)}: {hero.hp} HP · Shock {hero.statuses.shock ?? 0}</li>
    )}</ul>
  </main>;
}

mountApp(<Review />);
