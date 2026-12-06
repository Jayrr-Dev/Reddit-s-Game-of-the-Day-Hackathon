import type { FortuneReward } from './fortuneRewards';

type Icon = FortuneReward['kind'] | 'blank';

/** Distinct engraved shapes that stay legible at wedge and reel sizes. */
export function FortuneIcon({ kind, x = 0, y = 0, size = 32 }: { kind: Icon; x?: number; y?: number; size?: number }) {
  return <svg className="fortune-icon" data-icon={kind} viewBox="0 0 32 32" x={x} y={y} width={size} height={size}
    aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'gold' && <>
      <circle cx="19" cy="12.5" r="8" fill="var(--fortune-icon-metal, #624221)"/><circle cx="19" cy="12.5" r="5.3"/>
      <path d="M19 9.4l2.2 3.1-2.2 3.1-2.2-3.1z" fill="currentColor"/>
      <path d="M13 19.6c0 2-2.2 3.6-5.2 3.6S3 21.6 3 19.6s2-3.4 4.8-3.4M3 19.6v7c0 2 2 3.1 4.8 3.1 3 0 5.2-1.1 5.2-3.1v-7M3 23c0 1.9 2 3.1 4.8 3.1 3 0 5.2-1.2 5.2-3.1" />
    </>}
    {kind === 'gear' && <>
      <path d="M16 3 5 8v7c0 6 4 10 11 14 7-4 11-8 11-14V8z" fill="var(--fortune-icon-metal, #624221)"/>
      <path d="M16 7l7 3v5c0 4-2.5 7.1-7 10-4.5-2.9-7-6-7-10v-5zM16 10v11m-4-6h8"/>
    </>}
    {kind === 'card' && <>
      <path d="m8 5 13-2 4 22-13 2z" fill="var(--fortune-icon-metal, #624221)"/>
      <rect x="4.5" y="8" width="16" height="22" rx="2" fill="var(--fortune-icon-metal, #624221)"/>
      <path d="M12.5 12c.4 4.2 1.5 5.4 5.5 7-4 1.4-5.1 2.7-5.5 7-.5-4.3-1.7-5.6-5.5-7 3.8-1.6 5-2.8 5.5-7Z" fill="currentColor" stroke="none"/>
    </>}
    {kind === 'curse' && <>
      <path d="M3 16c7-10 19-10 26 0-7 10-19 10-26 0z" fill="var(--fortune-icon-metal, #624221)"/>
      <path d="M16 10c-3 2-3 10 0 12 3-2 3-10 0-12z" fill="currentColor"/>
      <path d="M16 2v4m-8-3 2 4m14-4-2 4m-6 19v4m-8-1 2-4m14 4-2-4"/>
    </>}
    {kind === 'world' && <>
      <path d="M4 12 8 6h16l4 6v13H4z" fill="var(--fortune-icon-metal, #624221)"/>
      <path d="M4 14h24M9 7v18M23 7v18"/><rect x="13" y="12" width="6" height="7" rx="1" fill="var(--fortune-icon-metal, #624221)"/>
      <path d="M16 15v1"/>
    </>}
    {kind === 'hazard' && <path d="M3 7h26l-5 12-4-6-4 14-4-14-4 6z" fill="var(--fortune-icon-metal, #624221)"/>}
    {kind === 'blank' && <>
      <path d="M11 4a12 12 0 0 0-7 17m6 6a12 12 0 0 0 17-5m1-8A12 12 0 0 0 20 4M18 3l-6 11 7 2-5 13"/>
    </>}
  </svg>;
}
