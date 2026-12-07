import { getRunArtifact, type RunArtifactId } from '../../../shared/game/hellArtifacts';
import { ArtifactIllustration, hasArtifactIllustration } from './ArtifactIllustration';
import { HellGiftSeal, hellGiftArt } from './HellGiftSeal';
import { SinCurseSeal } from './SinCurseSeal';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import type { CurioArtifactView } from '../../../shared/game/storyCurioArtifacts';
import { PandoraArtifactButton } from './PandoraArtifact';
import type { PandoraArtifact } from '../../../shared/game/pandoraArtifacts';
import { CurioArtifactArt } from './CurioArtifactArt';

/** Keeps a run's temporary artifacts visible without putting them in permanent storage. */
export function RunArtifacts({ artifacts, curio, pandoraArtifact, standalone = false }: { artifacts?: readonly RunArtifactId[] | undefined; curio?: readonly CurioArtifactView[] | undefined; pandoraArtifact?: PandoraArtifact | undefined; standalone?: boolean }) {
  if (!artifacts?.length && !curio?.length && !pandoraArtifact) return null;
  return <section className="cs-paper" aria-label="Artifacts for this run">
    <h3>Artifacts <span className="cs-inventory-count">This run</span></h3>
    <ul className="cs-compartment grid gap-2">
      {pandoraArtifact && <li><PandoraArtifactButton artifact={pandoraArtifact} /></li>}
      {(artifacts ?? []).map(id => {
        const artifact = getRunArtifact(id, standalone);
        const curse = standalone && hellCurseRule(id);
        const name = curse ? artifact.name : hellGiftArt(id)[0];
        return <li key={id} className="flex items-center gap-2">
          {curse ? <SinCurseSeal gift={id}/> : hasArtifactIllustration(id) ? <ArtifactIllustration id={id} className="size-6 shrink-0 object-contain" size={24} />
            : <span className="size-5 shrink-0" style={{ color: artifact.color }}><HellGiftSeal gift={id} /></span>}
          <span><strong>{name}</strong> {curse && <span className="cs-inventory-count">Curse</span>} <small>{artifact.detail}</small></span>
        </li>;
      })}
      {curio?.map(item => <li key={item.id} className="flex items-center gap-2">
        <CurioArtifactArt id={item.id} className="size-6 shrink-0 object-contain" size={24} />
        <span><strong>{item.name}</strong> <small>{item.effect}</small></span>
      </li>)}
    </ul>
  </section>;
}
