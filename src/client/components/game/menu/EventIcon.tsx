/** Event-specific brass-seal glyphs that stay readable over a busy thumbnail. */
const EVENT_GLYPHS: Readonly<Record<string, readonly [string, string]>> = {
  'village-0': ['#d7ac71', 'M4 14 12 5l8 9v7H4z M9 21v-5h6v5 M17 11V6h3v8'],
  'village-1': ['#f1b47a', 'M3 8h18l-3 4-4 1v4h3v3H7v-3h3v-4L6 12z'],
  'campfire': ['#f6ae72', 'M12 3c1 4-4 6-2 10 2-1 3-3 4-5 4 4 5 9 2 11-3 3-8 1-9-2-2-4 1-8 5-14z M4 22l16-3 M20 22 4 19'],
  'hell-artifacts': ['#ee956f', 'M12 2 20 9l-3 10-5 3-5-3L4 9z M4 9l8 4 8-4 M12 13v9 M8 6l4 7 4-7'],
  'grave': ['#dfc1dd', 'M6 20V9l2-4 4-2 4 2 2 4v11 M3 21h18 M9 12h6 M12 9v7'],
  'altar': ['#e79583', 'M4 10h16l-2 4H6z M8 14v6m8-6v6 M3 21h18 M12 3c3 4 3 5 0 6-3-1-3-2 0-6z'],
  'pandora': ['#eeb273', 'M4 11l3-5h10l3 5v9H4z M4 11h16 M12 13l2 2-2 3-2-3z M8 6v5m8-5v5'],
  'vault-cache': ['#e7ba87', 'M4 11 2 13v7h20v-7l-2-2 M2 14h20 M7 12V4h7v8m3 0V7h3v5 M10 16h4v2h-4z'],
  'vault': ['#f0cc78', 'M3 21h18 M5 21V11l2-5 5-3 5 3 2 5v10 M8 21V10l4-4 4 4v11 M12 10v11 M10 14v2m4-2v2'],
  'greed-bargain': ['#e6c473', 'M4 21h14 M6 21V10l2-4 4-3 4 3 2 4v5 M12 15l4-3 6 6-6 4-4-3z M17 17v1'],
  'reliquary': ['#e3a4be', 'M3 8h18v11H3z M3 11h18 M6 8V5h12v3 M8 19v2m8-2v2 M12 12l2 2-2 3-2-3z'],
  'pilgrim-hearth': ['#f3ae81', 'M5 3q1 9 7 10 6-1 7-10 M12 10v4 M12 13l4 4-4 5-4-5z M12 16v3'],
  'druid-seed': ['#bdd58e', 'M12 21V11 M12 15c-6 0-8-4-8-8 5 0 8 3 8 8z M12 12c0-5 3-8 8-9 0 6-3 9-8 9z M8 21h8'],
  'star-fragment': ['#a9dbfb', 'M12 2l2 7 7 3-7 2-2 8-2-8-7-2 7-3z M19 4v4m-2-2h4'],
  'frostbound-benny': ['#b7e5ff', 'M12 2v20 M3.3 7l17.4 10 M3.3 17 20.7 7 M9 4l3 3 3-3 M9 20l3-3 3 3 M4 10l4-1-1-4 M20 14l-4 1 1 4 M4 14l4 1-1 4 M20 10l-4-1 1-4'],
  'sin-greed': ['#f0c36d', 'M5 8a7 7 0 0 1 14 0v7a7 7 0 0 1-14 0z M5 9c0 3 14 3 14 0 M5 13c0 3 14 3 14 0 M10 6h4'],
  'sin-sloth': ['#d2c4ae', 'M2 18l4-10 7-5 6 6 3 9-5 3H5z M6 8l4 8-5 5m5-5 9-7m-6-6 1 9 3 9'],
  'sin-envy': ['#a9db8e', 'M2 12c4-7 16-7 20 0-4 7-16 7-20 0z M12 8l2 4-2 4-2-4z M4 19l2-2m14 2-2-2'],
  'sin-lust': ['#eba1b8', 'M12 21C9 16 3 13 3 8c0-5 6-6 9-1 3-5 9-4 9 1 0 5-6 8-9 13z M8 13l3-3 2 4 3-3'],
  'sin-pride': ['#ebce88', 'M3 7l5 4 4-7 4 7 5-4-2 10H5z M5 20h14 M12 12v2'],
  'sin-gluttony': ['#f0a487', 'M3 15h18l-3 4H6z M5 21h14 M8 12c-2-2 2-3 1-5m4 5c-2-3 2-4 1-7m4 7c-1-2 2-3 1-5'],
  'sin-wrath': ['#f09381', 'M4 20 16 4l4-1-1 4-13 15z M7 15l4 4 M9 8 4 4l2 6 M14 17l5 5 2-2-6-5'],
};

export function EventIcon({ eventId }: { eventId: string }) {
  const glyph = EVENT_GLYPHS[eventId];
  if (!glyph) return null;
  const [color, path] = glyph;
  return <span className="dev-event-icon" aria-hidden="true" style={{ color }}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" focusable="false">
      <path d={path}/>
    </svg>
  </span>;
}
