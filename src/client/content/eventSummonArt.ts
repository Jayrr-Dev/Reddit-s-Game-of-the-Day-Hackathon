import colossusBack from '../assets/heroes/regions/colossus-back.webp';
const silhouettes = {
  brambleFamiliar: '<path fill="#354129" d="m12 86 14-28 4-23 17 10 10-27 12 31 14-13 6 25 9 25-25-5-3 12-20-1-6-13-17 13z"/><path fill="#779048" d="m21 79 15-22 6 11 12-14 10 10 12-12 12 27-20-2-16 9-12-8z"/><path fill="#dbed8b" d="m37 61 10 2-4 5zm29 2 11-2-7 8z"/>',
  lanternWhelp: '<path fill="#30243a" d="m10 62 10-34 27 25 12-26 17 25 23-20 3 25-10 20-21 4-23 11-20-10z"/><path fill="#896274" d="m29 68 25-28 19 13 12 17-20 11-25 3z"/><path fill="#ffc56b" d="m52 67 13-1 6 5-12 8-10-3zm11-11 10 1-5 4z"/><path fill="#fef3bb" d="m55 71 6-4 5 3-6 6z"/>',
  chapelSentinel: '<path fill="#726a57" d="m20 92 8-25-9-15 24-16 3-17 15-5 13 11 2 16 19 13-10 18 4 20-26 2-12-14-11 14z"/><path fill="#ccb989" d="m38 49 18-7 18 10-8 29-10 9-12-13z"/><path stroke="#453728" d="M55 54v23m-8-14h16"/><path fill="#ece7be" d="m48 33 11 2 10-3-4 6-10 1z"/>',
  cinderHound: '<path fill="#442928" d="m10 76 13-18 20-1 15-15 10-19 11 16 16 4 9 15-16 7-8 19-12 2 3-17-19 10-11 14-11-3 7-14-16 13-8-2 8-16z"/><path fill="#a45132" d="m31 67 18-10 16-1 13-14 16 9-18 15-11 7-14-3-10 6z"/><path fill="#ffd189" d="m78 48 13-1-6 6zM29 69l13-4-4 6-7 3z"/>',
  cinderSutures: '<path fill="#4f332a" d="m20 72 9-20 27-10 28 11 9 18-13 16-45 1z"/><path fill="none" stroke="#bc594a" stroke-width="7" d="M27 67c10-22 51-23 58-7-15 13-41 10-46 20m12-19c13 3 23 11 34 19"/><path fill="#efe2b6" d="m42 49 39-27 5 4-40 30z"/>',
} as const;

export function eventSummonSvg(id: keyof typeof silhouettes, attributes = '') {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 104" ' + attributes + '><g stroke="#23181a" stroke-width="2.5" stroke-linejoin="round">' + silhouettes[id] + '</g></svg>';
}

export const eventSummonImage = (id: keyof typeof silhouettes | 'colossus') => id === 'colossus' ? colossusBack : 'data:image/svg+xml,' + encodeURIComponent(eventSummonSvg(id));
