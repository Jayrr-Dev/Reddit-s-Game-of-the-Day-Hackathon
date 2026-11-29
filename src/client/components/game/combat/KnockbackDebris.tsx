import './combat-fx.css';

/** A short dust ring and chips of stone at the landing point. */
export const KnockbackDebris = () => (
  <svg aria-hidden="true" className="knockback-debris" viewBox="0 0 128 68">
    <g className="knockback-dust" fill="#d5b48c">
      <ellipse cx="64" cy="53" rx="37" ry="6" />
      <path d="M27 54q8-14 19-9 9-11 21-4 11-5 22 3 11-2 14 9Z" opacity=".65" />
    </g>
    <g className="knockback-stones" stroke="#3c2c20" strokeWidth="1.05" strokeLinejoin="round">
      <path d="m53 50 5-5 6 3-2 6-6 1Z" fill="#c5a17c" />
      <path d="m59 48 3-6 7 1 1 5-5 4Z" fill="#91765e" />
      <path d="m64 51 5-3 5 3-2 6-5 1Z" fill="#e0b98b" />
      <path d="m68 47 2-5 6 1 3 5-5 3Z" fill="#c5a17c" />
      <path d="m56 53 5-2 2 4-5 3Z" fill="#e0b98b" />
      <path d="m73 53 5-3 4 4-3 4-5-1Z" fill="#a58468" />
    </g>
  </svg>
);
