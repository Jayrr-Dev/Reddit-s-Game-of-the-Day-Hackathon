import campfire from '../../assets/terrain/wraith-campfire.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';

/** Shared with the Dev Events preview so it shows the actual roadside rest scene. */
export function CampfireIllustration({ tile = false }: { tile?: boolean }) {
  return <ProgressiveImg src={campfire} alt={tile ? '' : 'Wraith resting beside a campfire'}
    className={tile ? undefined : 'encounter-image'} style={{ objectPosition: '30% center' }}
    loading={tile ? 'lazy' : 'eager'} decoding="async" />;
}
