/** Small map vignettes: stronger silhouettes with details that still read at map scale. */
export function CurioLandmark({ type, x, y, scale = 1, closed }: {
  type: 'healer' | 'cache' | 'cairn'; x: number; y: number; scale?: number; closed?: boolean | undefined;
}) {
  return <g className="village-payoff" data-closed={closed || undefined} transform={`translate(${x} ${y}) scale(${scale})`}
    fill="none" stroke="#4b382a" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="2" cy="0" rx={type === 'cairn' ? 18 : 27} ry="5" fill="#4f5840" opacity=".36" stroke="none" />
    {type === 'cache' ? <>
      <path d="M-20-20h34V-2h-34Z" fill="#b7976d" />
      <path d="M14-20l9-7v16L14-2Z" fill="#7c6349" />
      <path d="M-24-20l9-14h30l10 7-10 8Z" fill="#835341" />
      <path d="M-15-33l9 7h30m-40-3 31 0m-35 4h33" stroke="#be9068" strokeWidth=".75" />
      <path d="M-18-16H13m-31 11H13m5-13v12M-12-18v13" stroke="#755136" strokeWidth=".7" />
      <path d="M-7-2v-14H8v14Z" fill="#5d4837" />
      <path d="M-6-3v-7h13v7Z" fill="#9a6943" strokeWidth=".7" />
      <path d="M-6-8H7m-10-2v7m7-7v7" stroke="#deb876" strokeWidth=".65" />
      <circle cx=".5" cy="-7" r="1" fill="#e6bb67" strokeWidth=".55" />
    </> : type === 'healer' ? <>
      <path d="M-21-19h37V-2h-37Z" fill="#cab391" />
      <path d="M16-19l8-6v16l-8 7Z" fill="#968466" />
      <path d="M-26-19-11-34 10-33 27-25l-10 7Z" fill="#5f775f" />
      <path d="m-11-33 13 10 25-2m-44-3 34 0m-40 5h39" stroke="#a0a180" strokeWidth=".77" />
      <path d="M-18-16h31m-31 10h31m-25-10v11m22-11v11" stroke="#9f8766" strokeWidth=".7" />
      <path d="M-18-13h7v6h-7Zm13 11v-11q4-5 8 0v11Z" fill="#62533d" />
      <path d="M12-14h10v8H12Z" fill="#dec18d" strokeWidth=".7" />
      <path d="M14-8q1-5 6-5-1 5-6 5Zm0 0 4-3" fill="#708e66" stroke="#4b623d" strokeWidth=".6" />
    </> : <>
      <path d="M-13-3-9-9H8l7 6-6 3H-9Z" fill="#897a67" />
      <path d="M-10-9-6-15h11l4 6-4 2H-7Z" fill="#a39980" />
      <path d="M-6-15-3-21h6l4 6-4 1H-4Z" fill="#b8ad93" />
      <path d="M11-6h7v5h-7Z" fill="#bb8f58" />
      <path d="M14-6q-3-3 1-6 3 4-1 6Z" fill="#f2c47c" strokeWidth=".65" />
    </>}
  </g>;
}
