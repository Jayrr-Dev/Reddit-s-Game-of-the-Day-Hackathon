import type { ReactNode } from 'react';

// --- ILLUSTRATIONS ---
const ink = '#26191a';
const gold = '#ecbd64';
const amber = '#93632f';
const highlight = '#ffdf9b';
const steel = '#9eb7c1';
const shadowSteel = '#52677b';
const parchment = '#dfbe88';
const red = '#bb4e56';

const motifs = {
  fight: <><path fill={shadowSteel} d="M10 5l7 3 15 21-5 4L8 13z"/><path fill={steel} d="m34 4 3 8-20 22-6-5 16-22z"/><path fill={highlight} d="m34 7-3 7-16 15 12-19z" stroke="none"/><path fill={amber} d="m10 26 9 8-2 3-4-3-4 4-4-4 4-5-2-2zM28 25l9 1-1 4-3 1 4 5-4 3-5-6-3-1z"/></>,
  merchant: <><path fill={amber} d="M9 12c0-3 5-5 11-5s11 2 11 5v15c0 4-5 6-11 6S9 31 9 27z"/><ellipse cx="20" cy="12" rx="11" ry="5" fill={gold}/><path d="M9 19c5 5 17 5 22 0M9 25c5 5 17 5 22 0" fill="none"/><circle cx="28" cy="27" r="10" fill={gold}/><circle cx="28" cy="27" r="7" fill={amber} stroke={highlight}/><path d="m28 22 3 5-3 5-3-5z" fill={highlight}/></>,
  exchange: <><path fill={gold} d="M7 17l11-9v5h16v6H18v5z"/><path fill={steel} d="m35 26-11 9v-5H8v-6h16v-5z"/><path stroke={highlight} d="M19 15h12M11 26h10" fill="none"/></>,
  sacrifice: <><path fill={parchment} d="m10 5 22 3 2 25-7 6-20-6z"/><path fill={red} d="M20 31c-6 2-8-4-6-7l5 2c-1-5 1-8 4-11-1 6 5 7 5 12 0 3-3 5-8 4z"/><path fill={highlight} d="M11 9l17 2-1 4-13-2z" stroke="none"/><path d="m29 35-2 4m-1-7 8 1" fill="none"/></>,
  heal: <><path fill={red} d="M20 35 7 23C-1 15 7 5 15 9l5 4 5-4c8-4 16 6 8 14z"/><path fill="#db7771" d="M20 29 10 20c-5-5 0-10 5-7l5 4 5-4c2-2 6 0 7 3z" stroke="none"/><path fill={highlight} d="M18 17h4v5h5v4h-5v5h-4v-5h-5v-4h5z"/></>,
  door: <><path fill={shadowSteel} d="M8 35V16C8 8 15 4 20 4s12 4 12 12v19z"/><path fill="#6f4237" d="M13 34V17c0-6 3-9 7-9s7 3 7 9v17z"/><path fill={amber} d="M27 11l-11 3v24l11-5z"/><path stroke={highlight} d="M24 22v2m-10 11h-4"/><path d="m21 15-1 17" fill="none"/></>,
  explore: <><path fill={amber} d="M22 26l4-5 12 11-4 5z"/><circle cx="17" cy="16" r="12" fill={gold}/><circle cx="17" cy="16" r="8.5" fill={shadowSteel}/><path fill={steel} d="M10 18c-1-6 5-10 10-8l4 3-3-1c-6 0-8 2-11 6z" stroke="none"/><path fill={highlight} d="m18 12 1 3 3 1-3 1-1 3-1-3-3-1 3-1z" stroke="none"/></>,
  forge: <><path fill={shadowSteel} d="M4 14h33v4l-8 3-5 6v4h7v4H9v-4h7v-4l-4-6L4 18z"/><path fill={steel} d="m4 14 5-4h25l3 4z"/><path d="M13 16h20m-8 16h4" stroke={highlight}/></>,
  magic: <><path fill={amber} d="m10 32 3-7 12-9 5 5-10 12-7 4z"/><path fill="#936cb1" d="m23 6 7-3 7 7-1 8-8 7-8-8z"/><path fill="#e3bcf4" d="m29 7-4 3-2 7 5 4 2-7 4-3z" stroke="none"/><path fill={highlight} d="m9 8 2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></>,
  card: <><path fill={amber} d="M7 10l19-6 8 27-19 5z"/><rect x="12" y="9" width="23" height="28" rx="3" fill={parchment}/><path fill="#7a4c44" d="M16 13h15v12H16z"/><path fill={gold} d="m24 15 4 4-4 4-4-4z" stroke="none"/><path d="M17 29h12M17 33h8" stroke={amber}/></>,
  stash: <><path fill="#653b35" d="M5 18c0-5 4-9 9-9h12c5 0 9 4 9 9v16H5z"/><path fill={amber} d="M5 18c0-5 4-9 9-9h12c5 0 9 4 9 9v5H5z"/><path d="M10 12v22m20-22v22M6 29h28" stroke={gold}/><path fill={gold} d="M16 19h8v8h-8z"/><path d="M20 22v2"/></>,
  key: <><path fill={gold} d="M19 16 35 31v6h-5v-4h-5v-4h-4l-8-8z"/><circle cx="14" cy="13" r="9" fill={amber}/><path fill={gold} d="M14 5a8 8 0 0 1 8 8h-4a4 4 0 0 0-8 0H6a8 8 0 0 1 8-8z" stroke="none"/><circle cx="14" cy="13" r="4" fill={ink}/></>,
  drink: <><path d="M24 13h8a4 4 0 0 1 4 4v6a6 6 0 0 1-6 6h-4v-5h4a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2h-6z" fill={amber}/><path d="M8 10h20l-2 24H10z" fill={gold}/><path d="M8 10c1-5 5-6 8-4 2-4 8-4 10 0 4-1 6 3 3 6-7 2-14 2-21 0Z" fill={parchment}/><path d="m14 16 1 13m7-13-1 13" stroke={amber}/></>,
  bell: <><path fill={gold} d="M18 7h4v5c6 1 9 5 9 12l4 6H5l4-6c0-7 3-11 9-12z"/><path d="M9 26h22M20 13c-5 3-6 6-6 11" stroke={highlight}/><path fill={amber} d="M16 30h8a4 4 0 0 1-8 0z"/><circle cx="20" cy="6" r="2" fill={gold}/></>,
  pledge: <><path fill={parchment} d="M11 6h21l-3 26-5 4H11z"/><path fill={gold} d="M10 6h23v5H10z"/><path d="M15 16h12m-12 4h11m-11 4h7" stroke={amber}/><path fill={red} d="m26 23 6 7-1 7-6-2-4 2-2-8z"/><circle cx="25" cy="29" r="3" fill="#e17b71"/></>,
  proceed: <><path fill={shadowSteel} d="M9 10h19l8 9-8 9H9z"/><path fill={gold} d="m21 13 7 6-7 6v-4H12v-4h9z"/><path d="M13 28v7M28 28v7M8 35h24" stroke={highlight}/></>,
} satisfies Record<string, ReactNode>;

type Motif = keyof typeof motifs;

/** Prefer the action label; details are only for a generic choice such as an offering. */
function optionMotif(label: string, detail?: string): Motif {
  const action = label.toLowerCase();
  if (/\b(leave|skip|decline|back|walk away|not now|return|exit)\b/.test(action)) return 'door';
  if (/\b(bell|chime|clang)\b/.test(action)) return 'bell';
  if (/\b(end (his|her|their) life|strike down|put .* to the sword)\b/.test(action)) return 'fight';
  if (action === 'drink') return 'drink';
  if (/\b(spare|rest|heal|drink|recover|eat|mend)\b/.test(action)) return 'heal';
  if (/\b(fight|challenge|battle|face|attack|defy|slay|execute|ambush)\b/.test(action)) return 'fight';
  if (/\b(imbue|blessing|bless|spell|curse|invoke|channel|cast|ritual)\b/.test(action)) return 'magic';
  if (/\b(stash|cache|chest|supplies|reward|claim|collect)\b/.test(action)) return 'stash';
  if (/\b(destroy|surrender|burn|sacrifice|offer up|break|shatter|smash)\b/.test(action)) return 'sacrifice';
  if (/\b(buy|pay|browse|stock|purchase|coin|gold|wager|flip|spin|wish)\b/.test(action)) return 'merchant';
  if (/\b(trade|swap|barter|exchange)\b/.test(action)) return 'exchange';
  if (/\b(key|unlock|lock)\b/.test(action)) return 'key';
  if (/\b(card|deck|benny)\b/.test(action)) return 'card';
  if (/\b(go inside|enter|open)\b/.test(action)) return 'door';
  if (/\b(explore|look|listen|search|read|inspect|investigate|examine|follow|approach|touch|look around)\b/.test(action)) return 'explore';
  if (/\b(accept|quest|promise|agree|help|swear|take what he offers)\b/.test(action)) return 'pledge';
  if (/\b(continue|next|walk on|go on)\b/.test(action)) return 'proceed';
  if (/\bheal\b/i.test(detail ?? '')) return 'heal';
  return 'explore';
}

/** Compact, decorative parchment-and-metal artwork for encounter options. */
export function EventOptionIcon({ label, detail, icon }: { label: string; detail?: string | undefined; icon?: Motif }) {
  const motif = icon ?? optionMotif(label, detail);
  return <svg data-event-icon={motif} viewBox="0 0 40 40" width="32" height="32" fill="none" stroke={ink} strokeWidth="1.6"
    strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">
    {motifs[motif]}
  </svg>;
}
