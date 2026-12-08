import type { ReactNode } from 'react';
import type { RANKED_DAILY_BLESSINGS } from '../../../shared/game/rankedDailyBoons';

/** Small enamel emblems: the halo and feathers identify Heaven, the centre identifies the boon. */
type BlessingId = keyof typeof RANKED_DAILY_BLESSINGS;
const ivory = '#f9edcc';
const gold = '#dbab5c';
const dark = '#54371d';
const pearl = '#c9e7ec';

const emblems: Record<BlessingId, ReactNode> = {
  'blessing-melee': <>
    <path d="m36 20 6 8-2 17h-8l-2-17 6-8Z" fill={ivory} stroke={dark} />
    <path d="M36 29v13" stroke={gold} />
    <path d="M27 46h18l-3 5h-4v8l-2 2-2-2v-8h-4z" fill={gold} stroke={dark} />
  </>,
  'blessing-ranged': <>
    <path d="M25 25c19 1 26 20 12 34l-1-7c9-9 5-18-8-20z" fill={gold} stroke={dark} />
    <path d="m27 29 1 15 10 11m-7-13 12-9" fill="none" stroke={ivory} />
    <path d="m50 28-4 9-6-7zM32 42l-7 1-6 6 8-1z" fill={ivory} stroke={dark} />
  </>,
  'blessing-magic': <>
    <path d="M36 34c-5-5-12-6-18-3v22c7-2 12 0 18 4 6-4 11-6 18-4V31c-6-3-13-2-18 3Z" fill={ivory} stroke={dark} />
    <path d="M36 34v20m-12-15c2 0 4 1 7 2m-7 5 7 2m17-9c-2 0-4 1-7 2m7 5-7 2" fill="none" stroke={gold} />
    <path d="m36 20 2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill={gold} stroke="none" />
  </>,
  'blessing-affliction': <>
    <path d="M26 55c3-7 6-11 14-16 5-3 6-8 5-14 9 9 4 18-2 23-6 5-9 8-10 13z" fill={gold} stroke={dark} />
    <path d="m39 41 4-11-8 3-6-5-1 8-7 3 8 3 1 8z" fill={ivory} stroke={dark} />
    <path d="m34 38 1 5m-4-2 6-2" fill="none" stroke="#8a6f8d" />
  </>,
  'blessing-guard': <>
    <path d="m36 22 15 7v14c0 7-7 13-15 17-8-4-15-10-15-17V29z" fill={gold} stroke={dark} />
    <path d="m36 28 10 4v10c0 5-4 9-10 13-6-4-10-8-10-13V32z" fill={ivory} stroke="none" />
    <path d="M31 39h10m-5-5v15" fill="none" stroke="#8d6038" />
  </>,
  'blessing-ward': <>
    <path d="m36 23 11 9 4 15-7 10H28l-7-10 4-15z" fill={gold} stroke={dark} />
    <path d="m36 25 6 11-2 15-4 5-5-5-1-15z" fill={ivory} stroke={dark} />
    <path d="m26 34 4 2m12 0 4-2m-22 13 7 4m9 0 8-4" fill="none" stroke={dark} />
  </>,
  'blessing-healing': <>
    <path d="M36 22c-5 9-14 15-14 23a14 14 0 0 0 28 0c0-8-9-14-14-23Z" fill={pearl} stroke={dark} />
    <path d="M36 53 29 46c-4-5 2-10 7-5 5-5 11 0 7 5z" fill={ivory} stroke={dark} />
    <path d="M31 35c-3 3-4 5-4 7" fill="none" stroke={ivory} />
  </>,
  'blessing-accuracy': <>
    <path d="M17 42c7-9 13-13 19-13s12 4 19 13c-7 9-13 13-19 13s-12-4-19-13Z" fill={ivory} stroke={dark} />
    <circle cx="36" cy="42" r="7" fill={gold} stroke={dark} />
    <path d="m36 37 1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill={dark} stroke="none" />
    <path d="M36 24v-3m0 39v2" fill="none" stroke={gold} />
  </>,
};

export function DailyBlessingIcon({ id }: { id: string }) {
  if (!Object.hasOwn(emblems, id)) return null;
  return <svg className="daily-blessing-icon" data-blessing-icon={id} viewBox="0 0 72 72" aria-hidden="true" focusable="false">
    <ellipse cx="36" cy="15" rx="12" ry="4" fill="none" stroke={gold} strokeWidth="2.6" />
    <path d="M30 15c3-3 9-3 12 0" fill="none" stroke={ivory} strokeWidth="1.3" strokeLinecap="round" />
    <g fill={ivory} stroke={gold} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M23 55C11 53 6 43 5 32c5 5 9 7 13 7-4-4-5-10-5-14 7 8 12 11 16 13l1 13Z" />
      <path d="M49 55c12-2 17-12 18-23-5 5-9 7-13 7 4-4 5-10 5-14-7 8-12 11-16 13l-1 13Z" />
    </g>
    <path d="M9 41c4 4 8 6 13 7m-10 0 9 4m42-11c-4 4-8 6-13 7m10 0-9 4" fill="none" stroke={gold} strokeWidth="1.4" strokeLinecap="round" />
    <g strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{emblems[id as BlessingId]}</g>
  </svg>;
}
