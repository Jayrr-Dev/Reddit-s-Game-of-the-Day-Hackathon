// ===================================================================
// FIELD BANNERS
// One-shot titles over the fight in white with a black outline. The CSS
// animation fades each one out on its own, so callers just mount it
// (with a fresh key to replay it).
// ===================================================================

import './fieldBanner.css';

// --- TYPES ---
interface FieldBannerProps {
  text: string;
  /** 'wave' is smaller and quicker so it never holds up play. */
  size?: 'title' | 'wave';
}

// --- COMPONENTS ---
/** A title that fades in, holds and fades out over the field. */
const FieldBanner = ({ text, size = 'title' }: FieldBannerProps) => (
  <div className={`field-banner${size === 'wave' ? ' is-wave' : ''}`} role="status" aria-live="assertive">
    <span>{text}</span>
  </div>
);

/** "Ambush!" as an ambush opens (see useAmbushOpening for the timing). */
export const AmbushBanner = () => <FieldBanner text="Ambush!" />;

/** "Wave 2/5" as a later wave marches onto a cleared field. */
export const WaveBanner = ({ label }: { label: string }) => <FieldBanner text={label} size="wave" />;
