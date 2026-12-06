import { useEffect, useState } from 'react';
import { APPROVED_ROSTER_MOVES, type ApprovedRosterId } from '../shared/game/approvedRoster';
import { campaignRegionBackdropName } from '../shared/game/routeLocation';
import { CAMPAIGN_REGION_NAMES } from '../shared/game/regionBalance';
import { getHero, type HeroId } from '../shared/game/heroes';
import { trainingUnitRegion } from '../shared/game/trainingUnitCatalog';
import { IsAdmin } from './lib/adminRole';
import { mountApp } from './lib/mountApp';
import { SandboxView } from './components/game/SandboxView';
import { Button } from './components/ui/Button';
import { rosterPayoffOf, rosterPosesOf } from './content/rosterAttackPoses';
import { HeroFigure } from './components/game/combat/HeroFigure';
import { HERO_ATTACK_MS } from './hooks/useHeroTurn';

const newRoster = Object.keys(APPROVED_ROSTER_MOVES) as ApprovedRosterId[];
const existingRoster = ['holt', 'lysa', 'ivoryWerewolf', 'wolfCentaur', 'apollyonSeraph', 'ballista', 'dwarfCannon'] as const;
const all: readonly HeroId[] = [...newRoster, ...existingRoster];
const reviewRegion = (id: HeroId) => trainingUnitRegion(id) ?? 0;

function MotionReview({ heroId, onFight, onClose }: { heroId: HeroId; onFight: () => void; onClose: () => void }) {
  const [play, setPlay] = useState<{ move: string; key: number }>();
  const pose = rosterPosesOf(heroId);
  const payoff = rosterPayoffOf(heroId);
  const moves = [...new Set([...(pose?.moves ?? []), ...(payoff?.moves ?? [])])];
  useEffect(() => {
    if (!play) return;
    const timer = window.setTimeout(() => setPlay(undefined), HERO_ATTACK_MS);
    return () => window.clearTimeout(timer);
  }, [play]);
  return <main style={{height:'100%',overflow:'auto',width:'min(100%,45rem)',margin:'auto',padding:'.75rem',display:'grid',gap:'.5rem',alignContent:'start'}}>
    <h1 style={{fontSize:'1.6rem',fontWeight:800}}>{getHero(heroId).name}</h1>
    <p>Play the exact motion used in combat.</p>
    <section aria-label="Animation stage" style={{height:'min(52vh, 26rem)',border:'1px solid #70583e',background:'#211921'}}>
      <HeroFigure heroId={heroId} size={1} action={play ? {style:'support', swing:'slash', isSignature:true, isTwoHanded:false, moveName:play.move} : null} />
    </section>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(12rem,1fr))',gap:'.4rem'}}>
      {moves.map(move => <Button variant="menu" key={move} onClick={() => setPlay({move,key:Date.now()})}>{move}</Button>)}
      <Button variant="menuPrimary" onClick={onFight}>Fight this unit</Button>
      <Button variant="menu" onClick={onClose}>Back to roster</Button>
    </div>
  </main>;
}
function Review() {
  const [selected, setSelected] = useState<HeroId>();
  const [motion, setMotion] = useState<HeroId>();
  if (selected) {
    const region = reviewRegion(selected);
    return <SandboxView key={selected} onExit={() => setSelected(undefined)}
      atlasVisit={{ name: getHero(selected).name, map: campaignRegionBackdropName(region) ?? "King's Road",
        heroes: [selected], bossArena: false }} />;
  }
  if (motion) return <MotionReview key={motion} heroId={motion} onFight={() => {setSelected(motion);setMotion(undefined);}} onClose={() => setMotion(undefined)} />;
  return <main style={{maxWidth:'55rem',margin:'0 auto',padding:'1rem',height:'100%',overflow:'auto'}}>
    <h1 style={{fontSize:'2rem',fontWeight:800}}>Villain Run roster playtest</h1>
    <p>Pick a unit to fight it in Illusion Training. No campaign progress, loot, or score is saved.</p>
    <p><a href="./game.html">Open the full game preview</a></p>
    <div style={{display:'grid',gap:'.75rem',marginTop:'1rem'}}>
      {CAMPAIGN_REGION_NAMES.map((region, index) => {
        const heroes = all.filter(id => reviewRegion(id) === index);
        return heroes.length > 0 && <section key={region}>
          <h2 style={{fontWeight:750}}>{region}</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(13rem, 1fr))',gap:'.4rem'}}>
                        {heroes.map(id => <div key={id} style={{display:'grid',gridTemplateColumns:'1fr auto',gap:'.25rem'}}>
              <Button variant="menu" onClick={() => setSelected(id)}>{getHero(id).name}</Button>
              <Button variant="menu" onClick={() => setMotion(id)} aria-label={'Animations for ' + getHero(id).name}>Animations</Button>
            </div>)}
          </div>
        </section>;
      })}
      {all.some(id => trainingUnitRegion(id) === undefined) && <section>
        <h2 style={{fontWeight:750}}>Other encounters</h2>
        {all.filter(id => trainingUnitRegion(id) === undefined).map(id =>
          <Button key={id} variant="menu" onClick={() => setSelected(id)}>{getHero(id).name}</Button>)}
      </section>}
    </div>
  </main>;
}
mountApp(<IsAdmin.Provider value><Review /></IsAdmin.Provider>);