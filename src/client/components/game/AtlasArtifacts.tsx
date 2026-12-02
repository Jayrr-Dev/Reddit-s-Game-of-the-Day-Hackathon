import { useState } from 'react';
import { getRunArtifact, type RunArtifactId } from '../../../shared/game/hellArtifacts';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { ArtifactIllustration } from './ArtifactIllustration';
import { GiftEffects, GiftObject, previewFor } from './HellGiftOffers';
import { HellGiftSeal, hellGiftArt } from './HellGiftSeal';
import './atlasArtifacts.css';

/** Show the real run-owned gifts, including a selected gift before the first area commits it. */
export function AtlasArtifacts({ artifacts }: { artifacts?: readonly RunArtifactId[] | undefined }) {
  const [inspected, setInspected] = useState<RunArtifactId>();
  const artifact = inspected ? getRunArtifact(inspected) : undefined;
  const preview = artifact ? previewFor(artifact) : undefined;
  const close = () => setInspected(undefined);
  if (!artifacts?.length) return null;
  return <aside className="atlas-artifacts" aria-label="Run-only artifacts">
    <ul>{artifacts.map(id => {
      const item = getRunArtifact(id);
      const object = previewFor(item);
      const [name] = hellGiftArt[id];
      return <li key={id}><button type="button" onClick={() => setInspected(id)} aria-haspopup="dialog" aria-label={'Inspect ' + name}>
        {object && 'item' in object
          ? <ArtifactIllustration id={id} className="atlas-artifact-object" size={26} />
          : <span className="sin-artifact-icon" style={{ color: item.color }}><HellGiftSeal gift={id} /></span>}
      </button><span className="atlas-artifact-tooltip" aria-hidden="true">{name}</span></li>;
    })}</ul>
    {artifact && <ModalDialog title={hellGiftArt[artifact.id][0]} onDismiss={close}
      actions={<Button variant="menu" className="col-span-2" onClick={close} autoFocus>Close</Button>}>
      <div className="atlas-artifact-inspection">
        {!preview && <span className="sin-artifact-icon" style={{ color: artifact.color }}><HellGiftSeal gift={artifact.id} /></span>}
        {preview && ('item' in preview
          ? <ArtifactIllustration id={artifact.id} className="hell-gift-preview-art" size={96} />
          : <GiftObject preview={preview} />)}
        {(!preview || 'item' in preview || !('cards' in artifact)) && <GiftEffects offer={artifact} />}
      </div>
    </ModalDialog>}
  </aside>;
}
