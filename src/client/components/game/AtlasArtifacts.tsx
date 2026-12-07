import { useState } from 'react';
import { getRunArtifact, legendaryGiftDrawPenalty, type LegendaryTollOf, type RunArtifactId } from '../../../shared/game/hellArtifacts';
import { ModalDialog } from '../ui/ModalDialog';
import { ArtifactIllustration, hasArtifactIllustration } from './ArtifactIllustration';
import { GiftEffects, GiftObject, previewFor } from './HellGiftOffers';
import { HellGiftSeal, hellGiftArt } from './HellGiftSeal';
import { SinCurseSeal } from './SinCurseSeal';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import type { CurioArtifactView } from '../../../shared/game/storyCurioArtifacts';
import { CurioArtifactArt } from './CurioArtifactArt';
import { CurioArtifactEffects } from './CurioArtifactCard';
import { PandoraArtifactButton } from './PandoraArtifact';
import type { PandoraArtifact } from '../../../shared/game/pandoraArtifacts';
import './atlasArtifacts.css';

/** Show the real run-owned gifts, including a selected gift before the first area commits it. */
export function AtlasArtifacts({ artifacts, curio, pandoraArtifact, standalone = false, legendaryTollOf }: { artifacts?: readonly RunArtifactId[] | undefined; curio?: readonly CurioArtifactView[] | undefined; pandoraArtifact?: PandoraArtifact | undefined; standalone?: boolean; legendaryTollOf?: LegendaryTollOf | undefined }) {
  const [inspected, setInspected] = useState<RunArtifactId>();
  const [inspectedCurio, setInspectedCurio] = useState<CurioArtifactView>();
  const artifact = inspected ? getRunArtifact(inspected, standalone) : undefined;
  const preview = artifact ? previewFor(artifact, standalone) : undefined;
  const curse = standalone && artifact && hellCurseRule(artifact.id);
  const close = () => setInspected(undefined);
  if (!artifacts?.length && !curio?.length && !pandoraArtifact) return null;
  return <aside className="atlas-artifacts" aria-label="Run-only artifacts">
    <ul>{pandoraArtifact && <li><PandoraArtifactButton artifact={pandoraArtifact} compact /><span className="atlas-artifact-tooltip" aria-hidden="true">{pandoraArtifact.name}</span></li>}{(artifacts ?? []).map(id => {
      const item = getRunArtifact(id, standalone);
      const name = standalone && hellCurseRule(id) ? item.name : hellGiftArt(id)[0];
      return <li key={id}><button type="button" onClick={() => setInspected(id)} aria-haspopup="dialog" aria-label={'Inspect ' + name}>
        {standalone && hellCurseRule(id) ? <SinCurseSeal gift={id}/> : hasArtifactIllustration(id)
          ? <ArtifactIllustration id={id} className="atlas-artifact-object" size={26} />
          : <span className="sin-artifact-icon" style={{ color: item.color }}><HellGiftSeal gift={id} /></span>}
      </button><span className="atlas-artifact-tooltip" aria-hidden="true">{name}</span></li>;
    })}{curio?.map(item => <li key={item.id}><button type="button" onClick={() => setInspectedCurio(item)} aria-haspopup="dialog" aria-label={'Inspect ' + item.name}>
        <CurioArtifactArt id={item.id} className="atlas-artifact-object" size={26} />
      </button><span className="atlas-artifact-tooltip" aria-hidden="true">{item.name}</span></li>)}</ul>
    {inspectedCurio && <ModalDialog title={inspectedCurio.name} onDismiss={() => setInspectedCurio(undefined)} showClose>
      <div className="atlas-artifact-inspection">
        <span className="sin-artifact-kind m-0">{inspectedCurio.rarity} Artifact</span>
        <CurioArtifactArt id={inspectedCurio.id} className="hell-gift-preview-art" size={96} />
        <CurioArtifactEffects effect={inspectedCurio.effect} />
      </div>
    </ModalDialog>}
    {artifact && <ModalDialog title={curse ? artifact.name : hellGiftArt(artifact.id)[0]} onDismiss={close} showClose>
      <div className="atlas-artifact-inspection">
        {curse && <span className="sin-artifact-kind m-0">Curse</span>}
        {preview && 'cards' in preview && hasArtifactIllustration(artifact.id) &&
          <ArtifactIllustration id={artifact.id} className="hell-gift-preview-art" size={96} />}
        {curse ? <SinCurseSeal gift={artifact.id}/> : preview && ('gift' in preview && hasArtifactIllustration(artifact.id)
          ? <ArtifactIllustration id={artifact.id} className="hell-gift-preview-art" size={96} />
          : 'cards' in preview ? <GiftObject preview={preview} />
            : <span className="sin-artifact-icon" style={{ color: artifact.color }}><HellGiftSeal gift={artifact.id} /></span>)}
        {(!('cards' in artifact) || (legendaryTollOf && legendaryGiftDrawPenalty(artifact))) && <GiftEffects offer={artifact} toll={legendaryTollOf?.(artifact.id)} />}
      </div>
    </ModalDialog>}
  </aside>;
}
