import { useEffect, useState } from 'react';
import { SandboxView } from './components/game/SandboxView';
import { HeroFigure } from './components/game/combat/HeroFigure';
import { YULAEL_DIVE, YULAEL_RAY } from '../shared/game/angelknightYulael';
import { YULAEL_ANIMATED_ATTACKS, yulaelAttackMs } from './content/yulaelAttackMotion';
import { Button } from './components/ui/Button';
import { IsAdmin } from './lib/adminRole';
import { mountApp } from './lib/mountApp';

const visit = { name: 'Angelknight Yulael', map: 'Ancient Ruins', heroes: ['angelknightYulael'] as const, bossArena: true };

function StarvaultReview() {
  const [fight, setFight] = useState(false);
  const [aloft, setAloft] = useState(false);
  const [parry, setParry] = useState(false);
  const [pose, setPose] = useState<{ move: (typeof YULAEL_ANIMATED_ATTACKS)[number] }>();
  useEffect(() => {
    if (!pose) return;
    const timer = window.setTimeout(() => setPose(undefined), yulaelAttackMs(pose.move) + 80);
    return () => window.clearTimeout(timer);
  }, [pose]);
  if (fight) return <SandboxView atlasVisit={visit} onExit={() => setFight(false)} />;
  return <main className="h-full overflow-auto px-3 py-3">
    <div className="mx-auto grid max-w-2xl gap-3">
      <h1 className="text-3xl text-accent">Angelknight Yulael</h1>
      <p>Starvault’s city boss. Test his wingbeats or fight him without changing your Conquest save.</p>
      <section aria-label="Animation stage" className="relative mx-auto aspect-square w-full max-w-[min(25rem,55vh)] overflow-hidden rounded border border-accent/50 bg-black/30">
        <div className="absolute inset-[8%]"><HeroFigure heroId="angelknightYulael" size={3} aloft={aloft} angelParryActive={parry} action={pose ? { moveName: pose.move, style: pose.move === YULAEL_DIVE || pose.move === YULAEL_RAY ? 'magic' : 'melee', swing: 'slash', isSignature: false, isTwoHanded: true } : null} /></div>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="menu" onClick={() => setAloft(!aloft)}>{aloft ? 'Grounded' : 'Aloft'}</Button>
        <Button variant="menu" aria-pressed={parry} onClick={() => setParry(!parry)}>Angel Parry</Button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {YULAEL_ANIMATED_ATTACKS.map(move => <Button variant="menu" key={move} onClick={() => setPose({ move })}>{move}</Button>)}
      </div>
      <Button variant="menuPrimary" onClick={() => setFight(true)}>Fight Yulael</Button>
    </div>
  </main>;
}

mountApp(<IsAdmin.Provider value><StarvaultReview /></IsAdmin.Provider>);
