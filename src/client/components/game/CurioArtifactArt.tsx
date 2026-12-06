// --- CURIO ARTIFACT ART ---
// Each named event artifact has its own drawn object in assets/curio-artifacts/<id>.svg.
// A unit test checks that every catalogue id and Curio relic has a file here.
const images = import.meta.glob('../../assets/curio-artifacts/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** The drawn object for a Curio artifact or Curio relic. */
export function CurioArtifactArt({ id, className, size }: { id: string; className: string; size: number }) {
  const src = images['../../assets/curio-artifacts/' + id + '.svg'];
  return src ? <img src={src} alt='' className={'artifact-silhouette ' + className} width={size} height={size} /> : null;
}
