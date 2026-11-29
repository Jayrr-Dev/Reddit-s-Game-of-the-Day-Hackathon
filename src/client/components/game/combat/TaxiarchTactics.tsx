import { plannedHeroMove } from '../../../../shared/game/combat';
import { strideOfTaxiarch, TAXIARCH_STRIDE } from '../../../../shared/game/mikhaelCampaign';
import type { HeroUnit } from '../../../../shared/game/types';
import './taxiarchTactics.css';

const ROW_NAME = ['First line', 'Second line', 'Third line'];
const COLUMN_NAME = ['left', 'centre', 'right'];

/** The halo and terrain tell players how to interrupt the phase. */
export function TaxiarchTactics({ unit, playerLine }: { unit: HeroUnit; playerLine: number }) {
  const halo = unit.taxiarch;
  if (!halo || unit.hp <= 0) return null;
  const stride = plannedHeroMove(unit, [unit])?.move.name === TAXIARCH_STRIDE;
  return (
    <div className="taxiarch-tactics" aria-live="polite">
      {halo.landingCol !== undefined && <div className="taxiarch-storm" aria-hidden="true">
        <svg viewBox="0 0 500 200" preserveAspectRatio="none">
          <path d="M250 22 L205 51 L216 74 L132 106 L143 131 L40 192" />
          <path d="M250 22 L299 52 L289 72 L365 105 L351 133 L460 192" />
          <path d="M250 22 L230 62 L254 83 L238 124 L250 192" />
        </svg>
      </div>}
      <div className="taxiarch-tactical-labels">
        <span className="taxiarch-halo-label" title={halo.rings
          ? 'Magic deals half damage. Hex and Malaise are blocked. Break rings with 30 physical or 60 magic damage per hit.'
          : 'Magic deals 50% more until the Halo returns.'}>
          {halo.rings ? 'Halo ' + '◆'.repeat(halo.rings) + '◇'.repeat(3 - halo.rings) : halo.exposed ? 'Exposed ' + halo.exposed : 'Recasting Halo'}
        </span>
        {halo.wings > 0 && <span title="The first attack each turn misses. Pin ends the Wings.">Wings {halo.wings}</span>}
        <span>You: {ROW_NAME[playerLine]}</span>
        {stride && <span>Stride {strideOfTaxiarch(unit) < unit.col ? '←' : '→'}</span>}
        {halo.star && <span>{ROW_NAME[halo.star.row]} marked · Deflect with Range</span>}
        {!halo.star && halo.scorched && <span>{ROW_NAME[halo.scorched.row]} burning</span>}
        {halo.landingCol !== undefined && <span>Skybreak landing: {COLUMN_NAME[halo.landingCol]}</span>}
      </div>
      {halo.rubbleCol !== undefined && <span className="taxiarch-rubble" data-column={halo.rubbleCol} role="img" aria-label={'Star rubble in ' + COLUMN_NAME[halo.rubbleCol] + ' column'} title="Shift Skybreak onto the Star Rubble." />}
    </div>
  );
}
