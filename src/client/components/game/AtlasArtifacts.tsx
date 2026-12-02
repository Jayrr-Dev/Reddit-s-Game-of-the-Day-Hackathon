import { useState } from 'react';
import { getRunArtifact, legendaryGiftDrawPenalty, type RunArtifactId } from '../../../shared/game/hellArtifacts';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { ArtifactIllustration } from './ArtifactIllustration';
import { GiftEffects, GiftObject, previewFor } from './HellGiftOffers';
import { HellGiftSeal, hellGiftArt } from './HellGiftSeal';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import './atlasArtifacts.css';

/** Show the real run-owned gifts, including a selected gift before the first area commits it. */
export function AtlasArtifacts({ artifacts, standalone = false, legendaryDrawTrade = false }: { artifacts?: readonly RunArtifactId[] | undefined; standalone?: boolean; legendaryDrawTrade?: boolean }) {
  const [inspected, setInspected] = useState<RunArtifactId>();
  const artifact = inspected ? getRunArtifact(inspected, standalone) : undefined;
  const preview = artifact ? previewFor(artifact, standalone) : undefined;
  const curse = standalone && artifact && hellCurseRule(artifact.id);
  const close = () => setInspected(undefined);
  if (!artifacts?.length) return null;
  return <aside className="atlas-artifacts" aria-label="Run-only artifacts">
    <ul>{artifacts.map(id => {
      const item = getRunArtifact(id, standalone);
      const object = previewFor(item, standalone);
      const name = standalone && hellCurseRule(id) ? item.name : hellGiftArt[id][0];
      return <li key={id}><button type="button" onClick={() => setInspected(id)} aria-haspopup="dialog" aria-label={'Inspect ' + name}>
        {'gift' in object
          ? <ArtifactIllustration id={id} className="atlas-artifact-object" size={26} />
          : <span className="sin-artifact-icon" style={{ color: item.color }}><HellGiftSeal gift={id} /></span>}
      </button><span className="atlas-artifact-tooltip" aria-hidden="true">{name}</span></li>;
    })}</ul>
    {artifact && <ModalDialog title={curse ? artifact.name : hellGiftArt[artifact.id][0]} onDismiss={close}
      actions={<Button variant="menu" className="col-span-2" onClick={close} autoFocus>Close</Button>}>
      <div className="atlas-artifact-inspection">
        {curse && <span className="sin-artifact-kind m-0">Curse</span>}
        {!preview && <span className="sin-artifact-icon" style={{ color: artifact.color }}><HellGiftSeal gift={artifact.id} /></span>}
        {preview && ('gift' in preview
          ? <ArtifactIllustration id={artifact.id} className="hell-gift-preview-art" size={96} />
          : <GiftObject preview={preview} />)}
        {(!preview || 'gift' in preview || !('cards' in artifact) || (legendaryDrawTrade && legendaryGiftDrawPenalty(artifact))) && <GiftEffects offer={artifact} legendaryDrawTrade={legendaryDrawTrade} />}
      </div>
    </ModalDialog>}
  </aside>;
}
