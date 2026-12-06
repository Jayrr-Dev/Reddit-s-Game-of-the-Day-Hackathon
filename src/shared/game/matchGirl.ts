export const MATCH_GIRL_ID = 'little-match-girl';
export const MATCH_GIRL_TITLE = 'The Little Match Girl';
export const MATCH_GIRL_CLUES = [
  { art: 'little-match-girl-clue', text: 'A spent match lies between two stones. Small footprints lead away.' },
  { art: 'little-match-girl-stall', text: 'The stall is empty. A bundle of kindling lies under the awning.' },
  { art: 'little-match-girl-shrine', text: 'Three matchsticks lie beside a cold lantern.' },
  { art: 'little-match-girl-woods', text: 'The tracks pass a wall where someone brushed off the snow.' },
  { art: 'little-match-girl-crossing', text: 'A thin trail of smoke rises beyond the bank.' },
] as const;

export const MATCH_GIRL_ENDINGS = {
  awake: { art: 'little-match-girl', text: 'Hold your hand there. See? It only needed a little help. Take the rest before the wind comes back.' },
  asleep: { art: 'little-match-girl-asleep', text: 'Snow dusts her hood. Her face is pale and still. A little box lies open beside her.' },
} as const;

export type MatchGirlEnding = keyof typeof MATCH_GIRL_ENDINGS;
export type MatchGirlChoice = 'follow' | 'stop' | 'hold' | 'steal' | 'take' | 'seal' | 'dismiss';
export type MatchGirlTrail = { visit: number; length: number; ending?: MatchGirlEnding; status: 'following' | 'stopped' | 'completed' };
