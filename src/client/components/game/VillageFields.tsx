const beds = [
  { x: 111, y: 336, rotation: -10, soil: '#75634c', crop: '#82935b' },
  { x: 685, y: 327, rotation: 12, soil: '#82694a', crop: '#a6a060' },
];

/** Earth furrows and clustered seedlings read as crops rather than map hatching. */
export function VillageFields() {
  return <g className="village-fields">
    {beds.map(({ x, y, rotation, soil, crop }) => <g key={x} transform={`translate(${x} ${y}) rotate(${rotation})`}>
      <path d="M-48-21Q-39-26-8-25L40-22 46-15 48 15 43 22 9 24-43 20-48 11Z"
        fill={soil} stroke="#6b5841" strokeWidth="1.3" />
      {[0, 1, 2, 3, 4].map(row => {
        const dy = -16 + row * 8;
        return <g key={row}>
          <path d={`M-40 ${dy}q36 -4 81 0`} fill="none" stroke="#514534" strokeWidth="2.8" opacity=".8" />
          {Array.from({length: 9}, (_, col) => {
            const dx = -38 + col * 9.4;
            const bend = col > 1 && col < 7 ? -1.6 : 0;
            return <path key={col} d={`M${dx} ${dy+bend}q-3-1-3-3 3 0 3 3 1-3 4-3-1 3-4 3Z`} fill={crop} stroke="#4d5639" strokeWidth=".5" />;
          })}
        </g>;
      })}
      <path d="M-47 23q27 8 90 3" fill="none" stroke="#b39a68" strokeWidth="2" opacity=".72" />
    </g>)}
  </g>;
}
