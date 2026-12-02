const STALLS = [
  { x: 290, y: 194, cloth: '#914f3e', pole: '#4b352a' },
  { x: 506, y: 199, cloth: '#596d63', pole: '#493a2c' },
];

/** The well and a pair of working stalls mark the village crossroads. */
export function VillageMarket() {
  return <g className="village-market-detail" strokeLinejoin="round">
    <path d="M345 221q13-10 35-12l51 1 23 11 16 22-8 15-28 10-65-1-27-10-10-15Z" fill="#655e4d" opacity=".28" />
    <path d="M345 218l29-11 53 1 26 11 14 19-8 16-27 10-61-1-27-10-10-15Z" fill="#b5a481" stroke="#74634d" strokeWidth="1.4" />
    <path d="M344 232l112-2m-120 9 127-1m-119 11 111 1m-87-40 2 11m-15 0 1 11m13 0 1 7m-17 0 2 11m18-1 2 13m30-53 2 12m-16 0 1 11m35-1 2 8m-16 0 1 11m15 0 2 13m13-43 2 9m3 9 1 11" fill="none" stroke="#786952" strokeOpacity=".55" />
    <g transform="translate(30 -15)">
    <ellipse cx="404" cy="238" rx="21" ry="10" fill="#5e5b4b" opacity=".42" />
    <path d="M381 228v9c0 12 38 12 38 0v-9Z" fill="#85765d" stroke="#514738" strokeWidth="1.5" />
    <ellipse cx="400" cy="228" rx="19" ry="8" fill="#b7a98a" stroke="#514738" strokeWidth="1.5" />
    <ellipse cx="400" cy="228" rx="13" ry="5" fill="#3d5857" />
    <path d="m385 236 11 3 13-1 8-3m-21 4v5m11-12v4m-19-6v5" fill="none" stroke="#554738" strokeWidth="1.1" />
    <path d="M385 231v-28m30 27v-27m-15 1v13" fill="none" stroke="#4b352a" strokeWidth="2.6" />
    <path d="m376 204 15-16 17 1 16 15-10 4h-29Z" fill="#75504a" stroke="#4b352a" strokeWidth="1.5" />
    <path d="m383 204 11-15m-6 17 12-17m-3 17 8-16m-23 10h36" fill="none" stroke="#bb9070" strokeWidth=".8" />
    </g>
    {STALLS.map(({ x, y, cloth, pole }, i) => <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
      <ellipse cx="3" cy="6" rx="23" ry="7" fill="#635745" opacity=".27" />
      <path d="M-17 4v-24m33 24v-24M-19 2h38v-10h-38Z" fill="#8a6b50" stroke={pole} strokeWidth="1.8" />
      <path d="m-23-18 7-12h31l8 12-5 4-6-2-6 2-6-2-6 2-6-2-6 2Z" fill={cloth} stroke={pole} strokeWidth="1.6" />
      <path d="m-13-30-4 12m14-12-2 12m11-12 2 12m5-12 5 12" fill="none" stroke="#d0af80" strokeWidth="2" opacity=".75" />
      <path d="M-17-8h34m-30 4h25" fill="none" stroke={pole} strokeWidth="1.2" />
      {i === 0 ? <path d="M-14-10l3-4 3 4m3 0 3-5 3 5m4 0 3-5 5 5Z" fill="#c49b5d" stroke={pole} strokeWidth="1" />
        : <path d="M-13-10v-5h6v5m5 0v-6h5v6m4 0v-5h6v5Z" fill="#bab08a" stroke={pole} strokeWidth="1" />}
    </g>)}
  </g>;
}
