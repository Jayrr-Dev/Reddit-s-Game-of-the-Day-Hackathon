import { useMemo } from 'react';
import { summarizeDecksetPower } from '../../../../shared/balance/decksetPowerSummary';
import { DECKSET_SCALING_RANK } from '../../../../shared/balance/decksetCostCurve';
import type { CardId } from '../../../../shared/game/cards';

type PowerSummary = ReturnType<typeof summarizeDecksetPower>;

// Chart units are independent of the tile or dialog width.
const WIDTH = 240;
const HEIGHT = 100;
const PAD = 4;

/** Draws the ranked card line and the flat 100% target line. */
function PowerLine({ power }: { power: PowerSummary }) {
  const { rows, scale } = power;
  const y = (value: number) => HEIGHT - PAD - value / scale * (HEIGHT - 2 * PAD);
  const points = rows.map((row, index) => ({
    ...row,
    x: rows.length === 1 ? WIDTH / 2 : PAD + index / (rows.length - 1) * (WIDTH - 2 * PAD),
    y: y(row.percent),
    scaledY: y(row.scaledPercent),
  }));
  return (
    <span className="deckset-power-line">
      <span className="deckset-power-scale" aria-hidden="true">
        <span>{scale}%</span>
        <span className="deckset-power-target" style={{ top: y(100) + '%' }}>100%</span>
        <span>{y(100) < 87 ? '0%' : ''}</span>
      </span>
      <svg aria-hidden="true" viewBox={'0 0 ' + WIDTH + ' ' + HEIGHT} preserveAspectRatio="none">
        <line className="deckset-power-reference" x1={0} x2={WIDTH} y1={y(100)} y2={y(100)} vectorEffect="non-scaling-stroke" />
        <polyline className="deckset-power-path" points={points.map(point => point.x + ',' + point.y).join(' ')} vectorEffect="non-scaling-stroke" />
        <polyline className="deckset-power-path deckset-power-scaled-path" points={points.map(point => point.x + ',' + point.scaledY).join(' ')} vectorEffect="non-scaling-stroke" />
        {points.map((point, index) =>
          <circle key={point.id + '-' + index} cx={point.x} cy={point.y} r={1.65} className="deckset-power-dot">
            <title>{point.name}: base {point.percent}%, rank {DECKSET_SCALING_RANK} {point.scaledPercent}%</title>
          </circle>
        )}
      </svg>
    </span>
  );
}

/** Puts the overall weighted curve fit before the visual. */
function PowerHeader({ power }: { power: PowerSummary }) {
  const { counts, percent, scaledPercent } = power;
  return (
    <>
      <strong title="Total estimated benefit divided by total play cost. Not a win-rate estimate.">Overall: {percent}% of curve</strong>
      <span className="deckset-power-scaled">Rank {DECKSET_SCALING_RANK}: {scaledPercent}%</span>
      <span className="deckset-power-counts">
        <span>{counts.below} below</span><span>{counts.on} on</span><span>{counts.above} above</span>
      </span>
    </>
  );
}

/** Footer with the overall fit and compact distribution for a deckset tile. */
export function DecksetPowerSummary({ cards }: { cards: readonly CardId[] }) {
  const power = useMemo(() => summarizeDecksetPower(cards), [cards]);
  if (power.percent === null) return null;
  return (
    <span className="deckset-power-summary deckset-power-footer">
      <PowerHeader power={power} />
      <span className="deckset-power-distribution" aria-hidden="true">
        {(['below', 'on', 'above'] as const).map(position => (
          <span key={position} data-curve-position={position} style={{ flexGrow: power.counts[position] }} />
        ))}
      </span>
    </span>
  );
}

/** Shows the ranked line and the per-card bars in the same order. */
export function DecksetPowerGraph({ cards }: { cards: readonly CardId[] }) {
  const power = useMemo(() => summarizeDecksetPower(cards), [cards]);
  if (power.percent === null) return null;
  return (
    <div className="deckset-power-graph" aria-label="Card power relative to the cost curve">
      <div className="deckset-power-summary"><PowerHeader power={power} /></div>
      <p className="deckset-power-note">Gold: base power. Blue: power at rank {DECKSET_SCALING_RANK} in each trait. Dashed: 100% target.</p>
      <PowerLine power={power} />
      <p className="deckset-power-note deckset-power-order">Cards ranked strongest to weakest</p>
      <ol className="deckset-power-rows" aria-label="Per-card power compared with the 100% target">
        {power.rows.map((row, index) => {
          const point = row.percent * 100 / power.scale;
          const reference = 10000 / power.scale;
          return (
            <li className="deckset-power-row" key={row.id + '-' + index}>
              <span className="deckset-power-card-name">{index + 1}. {row.name}</span>
              <span className="deckset-power-bar-track" aria-hidden="true">
                <span className="deckset-power-bar-target" style={{ left: reference + '%' }} />
                <span className="deckset-power-bar" data-curve-position={row.position}
                  style={{ left: Math.min(point, reference) + '%', width: Math.abs(point - reference) + '%' }} />
              </span>
              <strong>{row.percent}% <span className="deckset-power-scaled" title={'Rank ' + DECKSET_SCALING_RANK}>{row.scaledPercent}%</span></strong>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
