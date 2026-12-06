import eclipse from '../../../assets/terrain/boss/kemor-eclipse.webp';
import sun from '../../../assets/terrain/boss/kemor-sun.webp';
import './kemor.css';

/** Identically framed plates let the sky change without a terrain or camera jump. */
export function KemorBackdrop({ revealed }: { revealed: boolean }) {
  return <div aria-hidden="true" className="kemor-arena" data-boss-arena="Eclipse Basin" data-kemor-sun={revealed ? '' : undefined}>
    <img className="kemor-arena__plate" draggable={false} src={eclipse} alt="" />
    <div className="kemor-arena__clouds"><img className="kemor-arena__plate" src={eclipse} alt="" /></div>
    <div className="kemor-arena__sun">
      <img className="kemor-arena__plate" draggable={false} src={sun} alt="" />
      <div className="kemor-arena__clouds"><img className="kemor-arena__plate" src={sun} alt="" /></div>
    </div>
  </div>;
}
