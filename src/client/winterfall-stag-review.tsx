import { useEffect, useState } from 'react';
import { SandboxView } from './components/game/SandboxView';
import { HeroFigure } from './components/game/combat/HeroFigure';
import { Button } from './components/ui/Button';
import { HERO_ATTACK_MS } from './hooks/useHeroTurn';
import { IsAdmin } from './lib/adminRole';
import { mountApp } from './lib/mountApp';

const moves = ['Antler Charge', 'Winterfall Sweep', 'Lock the Plates', 'Antler Clamp', 'Avalanche Windup', 'Avalanche Slam', 'Iron Avalanche', 'Iron Refit'] as const;
const visit = { name: 'The Iron Stag', map: 'Frozen Lake', heroes: ['winterfallStag'] as const, bossArena: true };

function WinterfallReview() {
  const [fight, setFight] = useState(false);
  const [pose, setPose] = useState<{ move: string; key: number }>();
  useEffect(() => {
    if (!pose) return;
    const timer = window.setTimeout(() => setPose(undefined), HERO_ATTACK_MS + 60);
    return () => window.clearTimeout(timer);
  }, [pose]);
  if (fight) return <SandboxView atlasVisit={visit} onExit={() => setFight(false)} />;
  return <main className="h-full overflow-auto px-3 py-3">
    <div className="mx-auto grid max-w-3xl gap-3">
      <h1 className="text-3xl text-accent">The Iron Stag</h1>
      <p>Winterfall’s city boss. Play a move or enter the fight. This preview does not change your Conquest save.</p>
      <section aria-label="Animation stage" className="relative mx-auto aspect-square w-full max-w-[min(25rem,55vh)] overflow-hidden rounded border border-accent/50 bg-black/30">
        <HeroFigure heroId="winterfallStag" size={3} action={pose ? { moveName: pose.move, style: 'support', swing: 'slash', isSignature: true, isTwoHanded: true } : null} />
      </section>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {moves.map(move => <Button variant="menu" key={move} onClick={() => setPose({ move, key: Date.now() })}>{move}</Button>)}
      </div>
      <Button variant="menuPrimary" onClick={() => setFight(true)}>Fight the Iron Stag</Button>
    </div>
  </main>;
}

mountApp(<IsAdmin.Provider value><WinterfallReview /></IsAdmin.Provider>);
