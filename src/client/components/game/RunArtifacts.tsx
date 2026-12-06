import { getRunArtifact, type RunArtifactId } from '../../../shared/game/hellArtifacts';
import { ArtifactIllustration, hasArtifactIllustration } from './ArtifactIllustration';
import { HellGiftSeal, hellGiftArt } from './HellGiftSeal';
import { SinCurseSeal } from './SinCurseSeal';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';

/** Keeps a run's temporary artifacts visible without putting them in permanent storage. */
export function RunArtifacts({ artifacts, standalone = false }: { artifacts?: readonly RunArtifactId[] | undefined; standalone?: boolean }) {
  if (!artifacts?.length) return null;
  return <section className="cs-paper" aria-label="Artifacts for this run">
    <h3>Artifacts <span className="cs-inventory-count">This run</span></h3>
    <ul className="cs-compartment grid gap-2">
      {artifacts.map(id => {
        const artifact = getRunArtifact(id, standalone);
        const curse = standalone && hellCurseRule(id);
        const name = curse ? artifact.name : hellGiftArt[id][0];
        return <li key={id} className="flex items-center gap-2">
          {curse ? <SinCurseSeal gift={id}/> : hasArtifactIllustration(id) ? <ArtifactIllustration id={id} className="size-6 shrink-0 object-contain" size={24} />
            : <span className="size-5 shrink-0" style={{ color: artifact.color }}><HellGiftSeal gift={id} /></span>}
          <span><strong>{name}</strong> {curse && <span className="cs-inventory-count">Curse</span>} <small>{artifact.detail}</small></span>
        </li>;
      })}
    </ul>
  </section>;
}
