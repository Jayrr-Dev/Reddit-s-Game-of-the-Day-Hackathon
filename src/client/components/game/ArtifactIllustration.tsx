import type { HellArtifactId } from '../../../shared/game/hellArtifacts';

const images = import.meta.glob('../../assets/artifacts/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The relic artwork is separate from the permanent equipment art it borrows rules from. */
export function ArtifactIllustration({ id, className, size }: { id: HellArtifactId; className: string; size: number }) {
  const artId = id === 'lust-crimson-fixation-bleed' ? 'lust-crimson-fixation' : id;
  return <img src={images['../../assets/artifacts/' + artId + '.svg']} alt='' className={'artifact-silhouette ' + className} width={size} height={size} />;
}
