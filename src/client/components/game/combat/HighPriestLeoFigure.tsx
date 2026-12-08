import idle from '../../../assets/heroes/regions/high-priest-leo.webp';
import chant from '../../../assets/heroes/regions/high-priest-leo-chant.webp';
import './high-priest-leo.css';

/** The approved idle and chant cels share a floor anchor and torso scale. */
export function HighPriestLeoFigure({ move }: { move?: string | undefined }) {
  const casting = move !== undefined;
  return <div className="leo-figure" data-leo-pose={casting ? 'chant' : 'idle'} aria-hidden="true">
    <img className="leo-figure__idle" src={idle} alt="" draggable={false} />
    <img className="leo-figure__chant" src={chant} alt="" draggable={false} />
  </div>;
}
