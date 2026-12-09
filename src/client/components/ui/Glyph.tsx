// ===================================================================
// GLYPH (ATOM)
// The game's icon set: game-icons.net artwork (CC BY 3.0, see
// content/gameIcons.ts), drawn as inline SVG so it inherits the current
// text colour and needs no image assets.
// ===================================================================

import { useId } from 'react';
import { GAME_ICONS } from '../../content/gameIcons';

// --- TYPES ---
export type GlyphName =
  | 'sword'
  | 'bow'
  | 'swirl'
  | 'shield'
  | 'bashImpact'
  | 'skull'
  | 'flame'
  | 'heart'
  | 'crown'
  | 'grave'
  | 'altar'
  | 'bolt'
  | 'momentum'
  | 'eye'
  | 'weaken'
  | 'eyeOff'
  | 'accuracyEye'
  | 'fatigueOrb'
  | 'cardX'
  | 'strainedOrb'
  | 'cleanseSpark'
  | 'dispelSeal'
  | 'disruptSeal'
  | 'longrangeArrow'
  | 'buffUp'
  | 'ruleX'
  | 'ruleThen'
  | 'backstepDown'
  | 'enchantRune'
  | 'vomit'
  | 'cog'
  | 'hourglass'
  | 'march'
  | 'wing'
  | 'drop'
  | 'fist'
  | 'snowflake'
  | 'winterHolds'
  | 'iceCube'
  | 'wound'
  | 'aegis'
  | 'reflect'
  | 'thorns'
  | 'shatter'
  | 'anchor'
  | 'braceShield'
  | 'padlock'
  | 'hexBox'
  | 'regretTome'
  | 'arrowhead'
  | 'ghost'
  | 'cards'
  | 'cardReturn'
  | 'quiver'
  | 'rippedCard'
  | 'cardBurn'
  | 'battleAxe'
  | 'sprint'
  | 'potion'
  | 'plus'
  | 'targeting'
  | 'targetReticle'
  | 'statusEffect'
  | 'statusStacks'
  | 'curseStacks'
  | 'cursePotency'
  | 'elementalStacks'
  | 'traitHammer'
  | 'traitDagger'
  | 'crossbow'
  | 'flask'
  | 'crackedShield'
  | 'heartbeat'
  | 'breastplate'
  | 'bag'
  | 'dagger'
  | 'hammer'
  | 'dodging'
  | 'back'
  | 'reroll'
  | 'speaker'
  | 'close'
  | 'book'
  | 'trash'
  | 'taunt'
  | 'stun'
  | 'heavyWeight'
  | 'godlyBlessing'
  | 'deck';

export type GlyphProps = {
  name: GlyphName;
  /** Tailwind size classes, e.g. "size-4". */
  className?: string;
};

// --- COMPONENT ---
/** Shared crossed-eye path in a 24-unit view box. */
export const EyeOffMark = () => <path d="M3 3 21 21M6.6 6.6C4.5 8 2.7 10 2 12c2 4 5.7 6.5 10 6.5 1.8 0 3.6-.5 5.1-1.4M10.6 5.6c.5-.1.9-.1 1.4-.1 4.3 0 8 2.5 10 6.5-.5 1.1-1.2 2-2 2.8M9.9 9.9a3 3 0 0 0 4.2 4.2" />;

/** Fatigue: a normal energy pip marked with a dark multiplication sign. */
const FatigueOrb = ({ className }: Pick<GlyphProps, 'className'>) => {
  const id = useId();
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <defs><radialGradient id={id} cx="40%" cy="32%">
      <stop stopColor="#fff4a5" />
      <stop offset=".52" stopColor="#ffbf39" />
      <stop offset=".95" stopColor="#a95813" />
    </radialGradient></defs>
    <circle cx="12" cy="12" r="10" fill={`url(#${id})`} stroke="#1c1009" strokeWidth="1.4" />
    <g stroke="#2a1209" strokeWidth="2.5" strokeLinecap="round"><path d="m8.5 8.5 7 7m0-7-7 7" /></g>
  </svg>;
};

/** Fatigue (Sam, 2026-12-07): the old Fatigue orb redrawn as a card, "draw fewer cards". */
const FatigueCard = ({ className }: Pick<GlyphProps, 'className'>) => {
  const id = useId();
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true" data-glyph="cardX">
    <defs><radialGradient id={id} cx="40%" cy="32%">
      <stop stopColor="#fff4a5" />
      <stop offset=".52" stopColor="#ffbf39" />
      <stop offset=".95" stopColor="#a95813" />
    </radialGradient></defs>
    <rect x="5" y="2" width="14" height="20" rx="2.4" fill={`url(#${id})`} stroke="#1c1009" strokeWidth="1.4" />
    <g stroke="#2a1209" strokeWidth="2.5" strokeLinecap="round"><path d="m9 9 6 6m0-6-6 6" /></g>
  </svg>;
};

/** Renders one icon from the set, filled with the current text colour. */
export const Glyph = ({ name, className = 'size-4' }: GlyphProps) => name === 'godlyBlessing' ? (
  // GODLY BLESSING: a halo over two spread wings and a shining blade.
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true" data-glyph="godlyBlessing" fill="currentColor">
    <ellipse cx="32" cy="12" rx="13" ry="4.5" fill="none" stroke="currentColor" strokeWidth="4" />
    <path d="M32 22C22 16 9 18 4 28c8-1 12 2 14 6-6 0-9 4-9 8 7-3 13-2 18 2Z" />
    <path d="M32 22c10-6 23-4 28 6-8-1-12 2-14 6 6 0 9 4 9 8-7-3-13-2-18 2Z" />
    <path d="M32 20 37 34 32 56 27 34Z" />
  </svg>
) : name === 'bashImpact' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="bashImpact" fill="currentColor">
    <path d="M2.25 5 10.25 2l6.9 5.1-1.8 7.2c-1.1 3.7-4.5 6.5-9.5 7.9-3.25-3.5-4.65-7.15-4.05-11.2L2.25 5Z" />
    <path d="m16.85 4.85 3-3.05 1.65 1.7-3.6 2.35Zm2.15 3.3 4.4.3v2.4l-4.7-.6Zm-.95 4.45 3.6 2-1.3 2.05-3.1-2.7Z" />
  </svg>
) : name === 'crossbow' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="crossbow" fill="none">
    <path d="M2.2 12.8C3.9 7.8 7.2 7 12 7s8.1.8 9.8 5.8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <path d="m2.4 12.6 9.6 2.7 9.6-2.7" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
    <path d="M12 4.1v16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="m12 1.5-2.8 4.8h5.6L12 1.5Zm-1.8 16.6h3.6v3.4a1 1 0 0 1-1 1h-1.6a1 1 0 0 1-1-1v-3.4Z" fill="currentColor" />
  </svg>
) : name === 'traitHammer' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph={name} fill="currentColor">
    <g transform="rotate(40 12 12)">
      <path d="M10.3 9h3.4v11.3a1.7 1.7 0 0 1-3.4 0V9Z" />
      <path d="M4 6l1-1h14l1 1v4l-1 1H5l-1-1V6Z" />
    </g>
  </svg>
) : name === 'traitDagger' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph={name} fill="currentColor">
    <path d="M8.3 13.2C11.8 5.5 17.3 2.4 22.5 2.1C18.3 5 19.2 10.4 11.8 16.7L8.3 13.2ZM7 11.7l6.3 6.3-1.6 1.6-6.3-6.3L7 11.7ZM6.8 15.1l2.6 2.6-5 5-2.6-2.6 5-5Z" />
  </svg>
) : name === 'statusStacks' || name === 'curseStacks' || name === 'elementalStacks' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph={name} fill="currentColor">
    {name === 'statusStacks' ? <path d="M12 2c-1.5 2.7-4.2 4.7-4.2 7.5a4.2 4.2 0 0 0 8.4 0c0-2.8-2.7-4.8-4.2-7.5Z" />
      : name === 'curseStacks' ? <path d="M15.5 2.2a6 6 0 1 0 3.2 8.6 5.6 5.6 0 0 1-3.2-8.6Z" />
      : <path d="m13.5 1-6 7h4l-1 6 6-8h-4l1-5Z" />}
    <path d="m4 13.5 8 3 8-3m-16 4 8 3 8-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
) : name === 'cursePotency' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph={name} fill="none">
    <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8.2 3.4a9.4 9.4 0 0 0 0 17.2m7.6 0a9.4 9.4 0 0 0 0-17.2" />
      <path d="m6.2 12 1.4-1.4m10.2 1.4-1.4 1.4" />
    </g>
    <path fill="currentColor" d="m12 5.5 3.5 6.5-3.5 6.5L8.5 12 12 5.5Zm0 4.4-1.1 2.1 1.1 2.1 1.1-2.1L12 9.9Z" fillRule="evenodd" />
    <path fill="currentColor" d="m12 1 1.6 1.6L12 4.2l-1.6-1.6L12 1Zm0 18.8 1.6 1.6L12 23l-1.6-1.6 1.6-1.6Z" />
  </svg>
) : name === 'statusEffect' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="statusEffect" fill="none">
    <path d="M12 2c-1.8 3.4-5 5.9-5 9a5 5 0 0 0 10 0c0-3.1-3.2-5.6-5-9Z" fill="currentColor" />
    <path d="M5 16.8c-1.3.4-2 1-2 1.7 0 1.5 4 2.8 9 2.8s9-1.3 9-2.8c0-.7-.7-1.3-2-1.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
) : name === 'targetReticle' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="targetReticle" fill="none">
    <g stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <circle cx="12" cy="12" r="7" />
      <path d="M12 2v5m0 10v5M2 12h5m10 0h5" />
    </g>
    <circle cx="12" cy="12" r="1.55" fill="currentColor" />
  </svg>
) : name === 'deck' ? (
  // DECK: a squared stack of three cards, the top one filled (no arrows; 'cards' is the deck-switch mark).
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="deck" fill="currentColor">
    <rect x="8" y="2" width="12" height="16" rx="1.8" opacity=".45" />
    <rect x="6" y="4" width="12" height="16" rx="1.8" opacity=".7" />
    <rect x="4" y="6" width="12" height="16" rx="1.8" />
  </svg>
) : name === 'winterHolds' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="winterHolds"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2.8 20.5 6v5.5c0 4-2.7 7.6-8.5 10-5.8-2.4-8.5-6-8.5-10V6L12 2.8Z" />
    <path d="M12 7v10M7.7 9.5l8.6 5m-8.6 0 8.6-5" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
  </svg>
) : name === 'heavyWeight' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="heavyWeight">
    <circle cx="12" cy="5.1" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="M6.2 7.4h11.6a1 1 0 0 1 .95.7l4.1 12.55A.9.9 0 0 1 22 21.8H2a.9.9 0 0 1-.86-1.15L5.25 8.1a1 1 0 0 1 .95-.7Z" fill="currentColor" />
  </svg>
) : name === 'stun' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="stun">
    <path d="m12 4 1.65 4.45L18 10l-4.35 1.55L12 16l-1.65-4.45L6 10l4.35-1.55L12 4ZM5 3l.6 1.7L7.3 5.3l-1.7.6L5 7.6l-.6-1.7-1.7-.6 1.7-.6L5 3Zm14 11 .75 2.25L22 17l-2.25.75L19 20l-.75-2.25L16 17l2.25-.75L19 14ZM6 15l.7 2.3L9 18l-2.3.7L6 21l-.7-2.3L3 18l2.3-.7L6 15Z" fill="currentColor" />
  </svg>
) : name === 'taunt' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="taunt">
    <path d="M4 4h4L7 15H5zm6 0h4l-1 11h-2zm6 0h4l-1 11h-2zM4.5 17h3v3h-3zm6 0h3v3h-3zm6 0h3v3h-3z" fill="currentColor" />
  </svg>
) : name === 'regretTome' ? (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" data-glyph="regretTome"
      strokeLinejoin="round" strokeLinecap="round">
      <g transform="rotate(-12 24 24)">
        <path d="M11 8 36 8q4 0 4 4v27q0 3-3 3H12q-6 0-6-5V13q0-5 5-5Z" fill="#321820" stroke="#180f16" strokeWidth="2" />
        <path d="M12 30h24l1 9H12q-3 0-3-3v-3q0-3 3-3Z" fill="#e3bc86" />
        <path d="M12 35h24m-23 2h23" fill="none" stroke="#a57350" strokeWidth=".9" />
        <path d="M12 5h25q2 0 2 2v25q0 2-2 2H12q-4 0-6 3V11q0-6 6-6Z" fill="#72343e" stroke="#24131d" strokeWidth="2" />
        <path d="M12 6h4v27h-4q-3 0-5 2V11q0-5 5-5Z" fill="#442131" />
        <path d="M17 8h18v23H17M11 7v26" fill="none" stroke="#d6a868" strokeWidth="1.1" />
        <path d="M33 6h5v5l-2.5-1L33 6ZM33 33h5v-5l-2.5 1Z" fill="#f3d293" />
        <path d="M7 11h6v3H7zm0 15h6v3H7z" fill="#b17c51" />
        <path d="m26 12 6.5 7.5-6.5 7.5-6.5-7.5Z" fill="#3e263e" stroke="#e5b987" strokeWidth="1.4" />
        <path d="M25.2 16.6 23 19l2.2 2.1M23 19h4.5a1.7 1.7 0 0 1 0 3.4h-1" fill="none" stroke="#f5cde7" strokeWidth="1.4" />
        <path d="M24 35h4v11l-2-1.8-2 1.8Z" fill="#a44753" stroke="#482331" strokeWidth=".8" />
      </g>
    </svg>
  ) : name === 'hexBox' ? (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path d="m3 10 9-6h16l2 6-2 15H3Z" fill="#272328" stroke="#ba9c83" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M3 10h27M11 5 7 10v14m18-19 2 5-1 14M4 24h24" fill="none" stroke="#6e5b54" strokeWidth="1.3" />
    <path d="m16 12 4 2v5l-4 3-4-3v-5Z" fill="#5f2025" stroke="#ff7371" strokeWidth="1.2" />
    <path d="m14 16 4 3m0-3-4 3" stroke="#ffe0d9" strokeWidth="1.1" strokeLinecap="round" />
  </svg>
) : name === 'ruleX' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
) : name === 'ruleThen' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="ruleThen"
    fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 3.5v14H17" />
    <path d="m15.5 13 6 4.5-6 4.5Z" fill="currentColor" strokeWidth="1.2" />
  </svg>
) : name === 'backstepDown' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="backstepDown">
    <path d="M12 22 2 12h5V3h10v9h5Z" fill="currentColor" />
  </svg>
) : name === 'enchantRune' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="enchantRune"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" />
    <path d="m12 6.3 1.6 4.1 4.1 1.6-4.1 1.6-1.6 4.1-1.6-4.1L6.3 12l4.1-1.6Z" fill="currentColor" strokeWidth=".7" />
    <path d="M4 4h2M4 4v2m16-2h-2m2 0v2M4 20h2m-2 0v-2m16 2h-2m2 0v-2" />
  </svg>
) : name === 'braceShield' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="braceShield"
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 21h18M5 20l3-6m11 6-3-6" stroke="#181618" strokeWidth="4.5" />
    <path d="M3 21h18M5 20l3-6m11 6-3-6" stroke="currentColor" strokeWidth="2.5" />
    <path d="M12 2 19 5v5c0 4-3 7-7 9-4-2-7-5-7-9V5z"
      fill="currentColor" stroke="#181618" strokeWidth="1.8" />
    <path d="m9 10 3-3 3 3m-6 4 3-3 3 3" stroke="#181618" strokeWidth="1.6" />
  </svg>
) : name === 'rippedCard' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="rippedCard"
    strokeLinecap="round" strokeLinejoin="round">
    <rect x="4.5" y="2.5" width="15" height="19" rx="2" fill="#f3d7a8" stroke="#332126" strokeWidth="2.4" />
    <path d="m13 2.8-3.5 5.6 4.4 2.7-4.1 4.2 3 2.5-2.2 3.4" fill="none" stroke="#9b1828" strokeWidth="3.2" />
    <path d="m13 2.8-3.5 5.6 4.4 2.7-4.1 4.2 3 2.5-2.2 3.4" fill="none" stroke="#ff5353" strokeWidth="1.45" />
  </svg>
) : name === 'cardReturn' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="cardReturn" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 4 3 8l4 4M3 8h10a6 6 0 0 1 0 12H8" />
    <path d="M14 3h4.7A2.3 2.3 0 0 1 21 5.3V9" opacity=".55" />
  </svg>
) : name === 'reflect' || name === 'thorns' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph={name} fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
    {name === 'reflect' ? <>
      <path d="m14 2 6 5v10l-6 5-3-3V5Z" fill="currentColor" fillOpacity=".3" />
      <path d="M14 6v6l3-3" stroke="#edf7ff" strokeWidth="1.5" />
      <path d="M13 16H3m0 0 4-4m-4 4 4 4" strokeWidth="2.4" />
    </> : <>
      <path d="M3 21c7-1 12-5 16-16" strokeWidth="2.8" />
      <path d="m7 20-3-8 6 4m3 0-2-9 6 4m-2 4 7-3-6 8m2-12 3-5-1 7" fill="currentColor" strokeWidth="1.4" />
    </>}
  </svg>
) : name === 'disruptSeal' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="disruptSeal" fill="currentColor">
    <path fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"
      d="M19.7 6.1C15.9 2.4 8.9 3.5 5 7.3 1.7 10.9 2.8 17.5 7.5 20.3c4.2 2.5 10.4 1.4 13-2.9 1.9-3.1 1.1-8.3-.8-11.3Z" />
    <path opacity=".45" fill="none" stroke="currentColor" strokeWidth=".55"
      d="M18.6 6.7C15 3.5 9.2 4.1 5.8 7.8c-3.5 3.8-2.3 9.2 2 11.6 4 2.4 8.8 1 11.6-2.6" />
    <path d="m4.1 3.9 1.8-.4 15 15.1.6 2-1.9-.1L3.1 5.2ZM18.6 2.6l2.4-.5.1 2L5.3 22.3l-1.9-.5.4-1.8Z" />
  </svg>
) : name === 'momentum' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="momentum" fill="currentColor">
    <path d="M10.9 2.6c.4-1 1.8-1 2.2 0l5.4 12.9c.4 1-.7 1.9-1.6 1.3L12 13.6l-4.9 3.2c-.9.6-2-.3-1.6-1.3Z" />
    <path d="M8 21.7v-2.3m4 1.1v-3m4 4.2v-2.3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
) : name === 'buffUp' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
    <path d="M12 2 2 12h5v9h10v-9h5Z" />
  </svg>
) : name === 'weaken' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="weaken" fill="currentColor">
    <path d="m8.5 2-2.3 3v8.3H3.4v2.4h3.7v3.1H5.6v2.3h5.8v-2.3H10v-3.1h3.6v-2.4h-2.8V5Z" />
    <path d="M17.6 2.2h2v2.3H22l-3.4 3.6-3.4-3.6h2.4Zm0 6.6h2v2.3H22l-3.4 3.6-3.4-3.6h2.4Zm0 6.6h2v2.3H22l-3.4 3.6-3.4-3.6h2.4Z" />
  </svg>
) : name === 'iceCube' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="iceCube">
    <path d="M12 2.8 21.2 7.1V17L12 21.4 2.8 17V7.1Z" fill="currentColor" />
    <path d="M12 4.2 19.7 7.8 12 11.5 4.3 7.8Z" fill="#fff" opacity=".8" />
    <path d="M12.7 12.6 19.8 9.2V16.1L12.7 19.5Z" fill="#104672" opacity=".50" />
    <path d="M5.6 11.6v3.7l3.7 1.8" fill="none" stroke="#e8faff" strokeLinecap="round" strokeWidth="1.3" />
  </svg>
) : name === 'cleanseSpark' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
    <path d="M10 1.5 12.4 8.6 19.5 11 12.4 13.4 10 20.5 7.6 13.4.5 11 7.6 8.6Z" />
    <path d="M19 13.5 20.3 17.2 24 18.5 20.3 19.8 19 23.5 17.7 19.8 14 18.5 17.7 17.2Z" />
  </svg>
) : name === 'longrangeArrow' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12h2m3 0h2m3 0h10m-5-5 5 5-5 5" />
  </svg>
) : name === 'strainedOrb' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="strainedOrb">
    <circle cx="12" cy="12" r="9.1" fill="#efb645" stroke="#542813" strokeWidth="2" />
    <path d="M7.8 12h8.4" stroke="#542813" strokeWidth="3" strokeLinecap="round" />
  </svg>
) : name === 'fatigueOrb' ? <FatigueOrb className={className} /> : name === 'cardX' ? <FatigueCard className={className} /> : name === 'accuracyEye' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round">
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
    <circle cx="12" cy="12" r="2.7" fill="currentColor" stroke="none" />
  </svg>
) : name === 'eyeOff' ? (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <EyeOffMark />
  </svg>
) : name === 'vomit' ? (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-glyph="vomit" fill="currentColor">
    <path fillRule="evenodd" d="M10 2a8 8 0 1 0 2.5 15.6c-.3-2 .7-4 2.8-5.2l2.3-1.3A8 8 0 0 0 10 2Zm-5 7 2.1-2 2 1-1 1.4-1-.5L6 10l-1-1Zm6.2-.8 1.7-1.2 2.1 1.4-.8 1.3-1.3-.8-1 .7-.7-1.4Zm-1.2 3.4c1.3-.8 3-.5 3.8.7-1.3.3-2.2 1.3-2.6 2.5-1.8-.2-2.5-2.2-1.2-3.2Z" />
    <path d="M13.5 14.6c1.2-1.3 2.9-.4 3.7.5.8.8 1.1 2.3 2.1 3.3.6.6 1.7.8 1.7 1.7 0 .6-.7 1.1-1.5 1.1-1.9 0-2.6-1.8-3.7-2.7-.8-.6-2.1-.6-2.6-1.7-.3-.7-.2-1.5.3-2.2ZM19 13c.8 0 1.4 1.2 1.4 1.8a1.4 1.4 0 0 1-2.8 0c0-.6.7-1.8 1.4-1.8ZM22 16c.7 0 1.1 1 1.1 1.5a1.1 1.1 0 0 1-2.2 0c0-.5.4-1.5 1.1-1.5Z" />
  </svg>
) : (
  <svg
    viewBox="0 0 512 512"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d={GAME_ICONS[name].path} />
  </svg>
);
