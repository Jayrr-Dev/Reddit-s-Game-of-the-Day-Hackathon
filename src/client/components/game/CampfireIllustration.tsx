import campfire from '../../assets/terrain/wraith-campfire.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { regionalCampfireArt } from './regionalCampfireArt';

const regionalArt = import.meta.glob<string>('../../assets/terrain/respite/*.webp', {
  eager: true, query: '?url', import: 'default',
});

/** Shared with the Dev Events preview so it shows the actual roadside rest scene. */
export function CampfireIllustration({ tile = false, regionIndex }: { tile?: boolean; regionIndex?: number }) {
  const art = regionalCampfireArt(regionalArt, regionIndex) ?? campfire;
  return <ProgressiveImg src={art} alt={tile ? '' : 'Wraith resting beside a campfire'}
    className={tile ? undefined : 'encounter-image'} style={{ objectPosition: '30% center' }}
    loading={tile ? 'lazy' : 'eager'} decoding="async" />;
}
