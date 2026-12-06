// --- ICONOGRAPHY ---
// Full-size and miniature shapes are distinct even at the size of a battlefield chip.
const EMBER = '<path fill="#641e28" d="M27 27 59 20 76 29l4 44-15 13-29 1-17-13z"/><path fill="#bc5532" d="m28 30 24-5 17 9 3 34-10 10-24 2-13-10z"/><path fill="#fbc560" d="m30 35 5-8 4 49-6-4zM67 35l5-3 5 33-6 7z"/><path fill="#734b31" d="M24 45l50-6 2 6-53 7zM23 66l54-5 1 6-53 6z"/><path fill="#ffed95" d="m51 44 4 8 7 1-6 6 1 9-7-5-8 4 1-7-5-5 8-2z" stroke="none"/>';
const RIME = '<path fill="#274967" d="m33 23 20-7 22 12 7 32-15 22-23 5-20-12-8-27z"/><path fill="#678cb8" d="m33 29 20-9 17 9 7 31-15 19-18 2-17-10-5-24z"/><path fill="#a9e1ee" d="m36 30 17-7-4 35-20 10-6-17zm13 28 24 4-12 16-16 2z" stroke="none"/><path d="M50 34v34M34 43l31 16M34 60l30-17" stroke="#edfaff" stroke-width="3"/><path fill="#b08662" d="M37 22l1-11 23-3 4 13-12-2z"/>';
const STORM = '<path fill="#392f50" d="M28 77 34 29l17-11 18 9 9 50-10 9H38z"/><path fill="#cc9963" d="m27 63 52-1 2 14-14 10H39L24 75zM32 31l4-9 18-11 18 11 4 9z"/><path fill="#5c569c" d="m39 34 26-1 6 28H35z"/><path fill="#ffe5a4" d="M53 32 41 50l11-2-6 20 19-26-13 2z" stroke="none"/><path d="M43 19V9l9-4 9 4v10" fill="none" stroke="#b88e65" stroke-width="4"/>';
const SOOT = '<path d="M50 33c-20-6 10-7-4-17q-6-8 4-11M59 33c18-9-2-10 3-18" fill="none" stroke="#b7bb91" stroke-width="4"/><path fill="#516052" d="m26 57 12-16 14-7 15 6 12 17-1 16-14 9H39L25 72z"/><path fill="#a4a07d" d="m24 56 55-1 1 11-56 2z"/><path fill="#867150" d="M38 82h24l6 7H32z"/><path d="M41 49l3-4m7 3 1-5m8 6-2-5M40 72l6 4m11 0 6-4" stroke="#deddad" stroke-width="2"/>';
const PIP = '<path fill="#693429" d="m51 16 8 9-2 21-13-4 1-18z"/><path fill="#a22f38" d="M47 35 69 45l5 24-13 17-23-1-11-19 6-19z"/><path fill="#e06a41" d="m48 39 16 11-11 9-22 7 6-19z" stroke="none"/><path fill="#ffdb7b" d="m50 52 6 7-2 5 5 6-7 8-9-3-1-8 5-4z" stroke="none"/>';
const BEAD = '<path fill="#a27540" d="m46 31 4-12c5-11 18-7 17 1l-10 14z"/><path fill="#345e81" d="m44 30 24 6 7 23-9 20-19 8-19-13-2-24z"/><path fill="#a9eaf4" d="m43 35 22 5-15 18-20 14 1-22z"/><path fill="#6ba8d2" d="m68 43 3 16-8 17-16 7-12-7 15-15z"/><path fill="#eafffb" d="m48 45 3 6 7 1-6 3 1 7-5-4-6 3 2-6-4-4 6-1z" stroke="none"/>';
const AMPOULE = '<path fill="#aa8661" d="m55 13 18 8-7 18-18-8z"/><path fill="#293e3e" d="m46 28 22 9-7 17 3 12-12 20-19 1-12-13 7-20 13-9z"/><path fill="#708778" d="m46 34 17 6-5 12-25 11 1-8 11-8z"/><path fill="#bab87b" d="m32 62 10 2 19-7-2 14-11 11H35l-9-9z"/><path d="m38 74 9-4m6-2 2-4" stroke="#e6e1ae" stroke-width="2"/>';

const illustrations: Readonly<Partial<Record<string, readonly [string, string]>>> = {
  emberCask: [EMBER, '#bd563e'], rimeGlobe: [RIME, '#7293b8'], stormLantern: [STORM, '#9e7daf'],
  sootcapCenser: [SOOT, '#879571'], cinderPip: [PIP, '#d06a48'], frostBead: [BEAD, '#6da9bd'], duskAmpoule: [AMPOULE, '#8b9673'],
};

export function bombArtOf(id: string, isCard = false): string | undefined {
  if (isCard && id === 'stormLantern') return;
  const entry = illustrations[id];
  if (!entry) return;
  const [art, tint] = entry;
  const matte = isCard ? '<defs><radialGradient id="paper"><stop stop-color="#eed4a1"/><stop offset="1" stop-color="#986849"/></radialGradient></defs><rect width="320" height="144" fill="url(#paper)"/><ellipse cx="160" cy="70" rx="62" ry="47" fill="' + tint + '" opacity=".32"/><ellipse cx="160" cy="123" rx="49" ry="5" fill="#57322a" opacity=".36"/>' : '';
  const body = '<g stroke="#342322" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"' + (isCard ? ' transform="translate(96,8) scale(1.30)"' : '') + '>' + art + '</g>';
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (isCard ? '0 0 320 144' : '0 0 100 100') + '">' + matte + body + '</svg>');
}
