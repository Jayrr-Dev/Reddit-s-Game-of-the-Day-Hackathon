import type { HellArtifactId } from '../../../shared/game/hellArtifacts';

const images = import.meta.glob('../../assets/artifacts/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Whether a gift has a physical object sprite rather than a miniature seal. */
export function hasArtifactIllustration(id: HellArtifactId): boolean {
  return Object.hasOwn(images, '../../assets/artifacts/' + id + '.svg');
}

/** The relic artwork is separate from the permanent equipment art it borrows rules from. */
export function ArtifactIllustration({ id, className, size }: { id: HellArtifactId; className: string; size: number }) {
  return <img src={images['../../assets/artifacts/' + id + '.svg']} alt='' className={'artifact-silhouette ' + className} width={size} height={size} />;
}
