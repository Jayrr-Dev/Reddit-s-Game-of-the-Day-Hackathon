import { BENNY_ARM, BENNY_CORE, BENNY_FEET } from '../../../content/iceBennyArt';

type GolemPhase = 'idle' | 'windup' | 'impact';

/** A mirrored, shoulder-pivoted arm keeps the punch separate from the torso. */
function GolemArm() {
  return <g className="ice-golem-arm">
    <path fill="#83bad1" d="m31 31-10-8-11 11-5 17 8 8 11-2 9-14z" />
    <path fill="#cfedf4" d="m21 23-8-9-7 15 4 5 8 2 12-6z" />
    <path fill="#3d7798" d="m5 51 8-7 11 4-1 14-8 10-11-5z" />
    <path fill="#6ca8c6" d="m3 57 11-4 12 6 1 11-6 8-14 1-5-7z" />
    <path fill="#b8e5ef" d="m3 57 11-4 12 6-8 6-13-2z" />
    <path fill="#5691b0" d="m18 65 8-6 1 11-6 8-7-2z" />
    <path fill="#d5f4fa" stroke="none" d="m8 64 4 2-2 7-3-1zm6 2 3 1-2 7-2-1z" />
  </g>;
}

/** Rear view: crown, shoulder plates and a ridge of ice running down the spine. */
export function IceGolemFigure({ phase }: { phase: GolemPhase }) {
  return <svg className="ice-golem-figure" viewBox="0 0 96 96" aria-hidden="true" data-golem-phase={phase} data-hero-visual-box="">
    <ellipse cx="48" cy="86" rx="34" ry="5" fill="#163753" opacity=".43" />
    <g stroke="#214d6a" strokeWidth="1.25" strokeLinejoin="round">
      <path fill="#497e9e" d="m38 56-12 13-3 12 6 6h13l6-17 6 17h14l6-6-3-12-13-13z" />
      <path fill="#82b7cd" d="m25 76 11-6 9 4-3 13H29l-6-6zm27-2 9-4 11 6 2 5-6 6H54z" />
      <path fill="#315d7a" stroke="none" d="m34 76 4-2-2 11h-4zm24-2 4 2 1 9h-4z" />
      <g className="ice-golem-core">
        <path fill="#548da9" d="M30 33 38 20l10 2 12-2 9 13 1 15-10 16-12 6-13-6-9-15z" />
        <path fill="#96c9da" d="m30 33 9-7 9 8 10-9 11 8-3 14-18 8-17-9z" />
        <path fill="#37718f" d="m31 46 17 9 18-8-6 17-12 6-13-6z" />
        <path fill="#70a7ba" d="m34 25 10-4 9-2 9 4v8l-7 8-13 1-9-9z" />
        <path fill="#99c7d7" stroke="none" d="m36 26 8-5 9-2-3 9-8 8z" />
        <path fill="#427b9b" stroke="none" d="m53 19 9 4v8l-7 8-7-2 2-9z" />
        <path fill="#e1f5f7" d="m34 24 4-14 7 3 6-10 8 10 5 10-4 4-5-2-4 5-5-3-6 3-5-3z" />
        <path fill="#b3d7e2" stroke="none" d="m51 4 8 10 4 9-3 4-5-2-4 5 2-11z" />
        <path fill="#badbe7" d="m31 38 12 3-5 9-7-3zm33 0-12 3 5 9 7-3z" />
        <path fill="#b5e4ef" d="m47 35 6 5-5 8-5-7zm1 12 6 5-6 9-6-7zm0 13 4 5-4 5-4-5z" />
      </g>
      <GolemArm />
      <g transform="translate(96 0) scale(-1 1)"><GolemArm /></g>
    </g>
  </svg>;
}

/** Benny is a rolling ice boulder with small feet and two independently animated arms. */
export function IceBennyFigure({ phase }: { phase: GolemPhase }) {
  const facets = (parts: typeof BENNY_CORE) => parts.map(([fill, d]) => <path key={d} fill={fill} d={d} />);
  return <svg className="ice-golem-figure ice-benny-figure" viewBox="0 0 96 96" aria-hidden="true" data-golem-phase={phase} data-hero-visual-box="">
    <ellipse cx="48" cy="87" rx="33" ry="4" fill="#163753" opacity=".4" />
    <g stroke="#255573" strokeWidth="1.35" strokeLinejoin="round">
      {facets(BENNY_FEET)}
      <g className="ice-golem-core">{facets(BENNY_CORE)}</g>
      <g className="ice-golem-arm">{facets(BENNY_ARM)}</g>
      <g transform="translate(96 0) scale(-1 1)"><g className="ice-golem-arm">{facets(BENNY_ARM)}</g></g>
    </g>
  </svg>;
}
