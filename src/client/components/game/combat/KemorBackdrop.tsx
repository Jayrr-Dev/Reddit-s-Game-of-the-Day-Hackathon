import eclipse from '../../../assets/terrain/boss/kemor-eclipse.webp';
import sun from '../../../assets/terrain/boss/kemor-sun.webp';
import './kemor.css';

/** Both skies use the same center horizon and a single unmoving foreground plate. */
export function KemorBackdrop({ revealed, domainBurn = 0 }: { revealed: boolean; domainBurn?: number }) {
  return <div aria-hidden="true" className="kemor-arena" data-boss-arena="Eclipse Basin" data-kemor-sun={revealed ? '' : undefined}>
    <div className="kemor-arena__floor" data-kemor-floor="">
      <img className="kemor-arena__plate" draggable={false} src={eclipse} alt="" />
      {domainBurn > 0 && <span key={domainBurn} className="kemor-arena__domain-flare" />}
    </div>
    <div className="kemor-arena__sky">
      <img className="kemor-arena__plate" draggable={false} src={eclipse} alt="" />
      <div className="kemor-arena__clouds"><img className="kemor-arena__plate" src={eclipse} alt="" /></div>
      <div className="kemor-arena__sun">
        <img className="kemor-arena__plate" draggable={false} src={sun} alt="" />
        <div className="kemor-arena__clouds"><img className="kemor-arena__plate" src={sun} alt="" /></div>
      </div>
    </div>
  </div>;
}
