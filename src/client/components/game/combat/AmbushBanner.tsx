// ===================================================================
// AMBUSH BANNER
// "Ambush!" in white with a black outline, fading in and out over the
// fight as an ambush opens (see useAmbushOpening for the timing).
// ===================================================================

import './ambushBanner.css';

// --- COMPONENT ---
/** The one-shot Ambush title; the CSS animation fades it out on its own. */
export const AmbushBanner = () => (
  <div className="ambush-banner" role="status" aria-live="assertive">
    <span>Ambush!</span>
  </div>
);
