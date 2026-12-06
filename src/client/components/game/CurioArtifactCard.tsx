// --- CURIO ARTIFACT CARD ---
// The card an event hands over for a whole-run boost: drawn object, name, rarity and effect,
// laid out like the Artifacts from Hell preview so every run artifact reads the same way.
import type { CurioArtifactView } from '../../../shared/game/storyCurioArtifacts';
import { CurioArtifactArt } from './CurioArtifactArt';
import './hellGiftOffers.css';
import './curioArtifactCard.css';

/** Split an effect into sentences; a sentence with a minus sign is the drawback. */
const effectLines = (effect: string) => effect.split(/(?<=\.) /).map(text => ({ text, drawback: text.includes('−') }));

/** Benefit and drawback lines with the same +/− markers the Hell picker uses. */
export function CurioArtifactEffects({ effect }: { effect: string }) {
  return <span className="hell-gift-effects">
    {effectLines(effect).map(({ text, drawback }) => <span key={text} className="hell-gift-effect" data-drawback={drawback || undefined}>
      <span className="hell-gift-effect-sign" aria-hidden="true">{drawback ? '−' : '+'}</span>
      <span><span className="sr-only">{drawback ? 'Drawback: ' : 'Benefit: '}</span>{text.replace(/^[+−]/, '')}</span>
    </span>)}
  </span>;
}

/** Full card with art, used in the event result and the artifact inspection dialog. */
export function CurioArtifactCard({ artifact }: { artifact: CurioArtifactView }) {
  return <div className="hell-gift-preview-item curio-artifact-card" role="group" aria-label={artifact.name + ', ' + artifact.rarity + ' Artifact'}>
    <CurioArtifactArt id={artifact.id} className="hell-gift-preview-art" size={96} />
    <div>
      <strong>{artifact.name}</strong>
      <p>{artifact.rarity} Artifact</p>
      <CurioArtifactEffects effect={artifact.effect} />
    </div>
  </div>;
}
