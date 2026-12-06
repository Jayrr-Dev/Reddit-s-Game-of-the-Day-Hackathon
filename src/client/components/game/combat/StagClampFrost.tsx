import './stag-clamp-frost.css';

const shards = [
  '16,51 25,29 28,51 21,58', '24,41 34,15 37,38 31,50',
  '45,35 53,8 60,31 54,43', '64,39 77,17 76,44 68,51',
  '76,52 86,36 87,53 82,59', '17,63 27,55 31,64 24,73',
  '76,66 89,57 85,72 80,75',
] as const;

/** Ice forms around the player's portrait at the moment Antler Clamp's Frost lands. */
export const StagClampFrost = () => (
  <svg className="stag-clamp-frost" data-stag-clamp-frost="" viewBox="0 0 100 84" aria-hidden="true">
    <ellipse className="stag-clamp-frost__ring" cx="51" cy="48" rx="39" ry="24" />
    <g className="stag-clamp-frost__crystals">
      {shards.map(points => <polygon key={points} points={points} />)}
      <path d="M22 63 34 52 41 58 52 49 59 56 68 49 82 60 M35 52l-1-10m18 7 1-14m15 14 5-10" />
    </g>
  </svg>
);
