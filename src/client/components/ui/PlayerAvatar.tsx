// ===================================================================
// PLAYER AVATAR (ATOM)
// A player's Snoovatar cropped to a round portrait (head and shoulders).
// Until the image loads, or when the player has no Snoovatar (or it
// fails to load), the circle shows their initial instead, so a row never
// has an empty hole.
// ===================================================================

import { useState } from 'react';

// --- TYPES ---
type PlayerAvatarProps = {
  username: string;
  avatarUrl?: string | undefined;
  /** Tailwind size and text classes, e.g. "size-6 text-[10px]". */
  className?: string;
};

// --- COMPONENT ---
/** Renders the portrait over an initial; the image fades in once it has loaded. */
export const PlayerAvatar = ({ username, avatarUrl, className = 'size-6 text-[10px]' }: PlayerAvatarProps) => {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const showImage = !!avatarUrl && status !== 'failed';
  return (
    <span className={`player-avatar relative grid shrink-0 place-items-center overflow-hidden rounded-full ${className}`} aria-hidden>
      {status !== 'loaded' && <span className="font-display font-black uppercase">{username.charAt(0)}</span>}
      {showImage && (
        <img
          src={avatarUrl}
          alt=""
          loading="lazy"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
          className={`absolute inset-0 size-full object-cover object-top transition-opacity duration-(--image-reveal-ms) ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </span>
  );
};
