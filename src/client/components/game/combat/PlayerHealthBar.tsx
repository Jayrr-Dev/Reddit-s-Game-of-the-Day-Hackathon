import { useState, type CSSProperties, type ReactNode } from 'react';
import { Tooltip } from '../../ui/Tooltip';
import { healthOutcomeOf, type PlayerHitPop } from '../../../hooks/useHitPops';
import { STATUS_INFO } from '../../../../shared/game/describe';
import { HealthOutcomeLabel } from './HitNumbers';
import { BleedBurst } from './BleedBurst';
import { isLowHealth } from './playerHealth';

type PlayerHealthProps = { hp: number; maxHp: number; guard: number; hexDamage: number; incomingDamage: number; burnDamage: number; lethal: boolean; hits: readonly PlayerHitPop[]; frost?: number; handCount: number; handLimit: number; energyTray?: ReactNode };

/** Remember only the current gain; taking damage or changing max HP clears it. */
function useHealFill(hp: number, maxHp: number) {
  const [previous, setPrevious] = useState({ hp, maxHp, healFrom: hp, serial: 0 });
  if (previous.hp !== hp || previous.maxHp !== maxHp) {
    const healFrom = hp > previous.hp && maxHp === previous.maxHp ? previous.hp : hp;
    setPrevious({ hp, maxHp, healFrom, serial: previous.serial + 1 });
  }
  return previous;
}

/** Preview Burn in orange, incoming hits in light red, and Hex in purple. */
export function PlayerHealthBar({ hp, maxHp, guard, hexDamage, incomingDamage, burnDamage, lethal, hits, frost = 0, handCount, handLimit, energyTray }: PlayerHealthProps) {
  const heal = useHealFill(hp, maxHp);
  const healStart = heal.healFrom / Math.max(1, maxHp) * 100;
  const percent = Math.max(0, Math.min(100, hp / Math.max(1, maxHp) * 100));
  const guardPercent = Math.max(0, Math.min(100, guard / Math.max(1, maxHp) * 100));
  // Group forecast damage by effect, including Hex triggered by upcoming enemy moves.
  const pendingBurn = Math.max(0, Math.min(hp, burnDamage));
  const afterBurn = hp - pendingBurn;
  const threatenedHp = Math.max(0, Math.min(afterBurn, incomingDamage));
  const afterAttacks = afterBurn - threatenedHp;
  const pendingHex = Math.min(afterAttacks, hexDamage);
  const burnStart = afterBurn / Math.max(1, maxHp) * 100;
  const attackStart = afterAttacks / Math.max(1, maxHp) * 100;
  const hexStart = (afterAttacks - pendingHex) / Math.max(1, maxHp) * 100;
  const healthText = [
    `${hp} of ${maxHp} HP`,
    guard > 0 && `${guard} Guard`,
    frost > 0 && `${frost} Frost`,
    pendingBurn > 0 && `${pendingBurn} pending Burn damage`,
    threatenedHp > 0 && `${threatenedHp} projected enemy damage`,
    pendingHex > 0 && `${pendingHex} pending Hex damage`,
    lethal && 'ending the turn is lethal',
  ].filter(Boolean).join(', ');
  const shocks = hits.filter(hit => hit.kind === 'shockBurst');
  const lowHealth = isLowHealth(hp, maxHp);
  return <div className="table-player-health-frame">
    <div className="table-player-resources">
      <span className="table-hand-count" role="img" aria-label={`${handCount} of ${handLimit} cards in hand`}>
        <svg aria-hidden="true" viewBox="0 0 24 20" fill="none" strokeLinejoin="round">
          <path d="M6 17 1.8 5.4a1.4 1.4 0 0 1 .8-1.8l6-2.1a1.4 1.4 0 0 1 1.8.8l4.2 11.6a1.4 1.4 0 0 1-.8 1.8l-6 2.1a1.4 1.4 0 0 1-1.8-.8Z" fill="#bda471" stroke="#241611" />
          <rect x="7" y="1.5" width="10" height="15" rx="1.5" fill="#d9c294" stroke="#241611" />
          <rect x="12" y="3" width="10" height="15" rx="1.5" transform="rotate(15 17 10.5)" fill="#fff1d6" stroke="#241611" />
          <path d="m17 7 2 3.5-2 3.5-2-3.5Z" transform="rotate(15 17 10.5)" fill="#7d3036" />
        </svg>
        <span aria-hidden="true">{handCount} / {handLimit}</span>
      </span>
      {energyTray}
      <MoveDirectionHint />
    </div>
    {hits.map(hit => {
      const word = healthOutcomeOf(hit);
      return word && <HealthOutcomeLabel key={hit.id} word={word} style={{ left: '75%', top: 0 }} slot={hit.labelSlot} />;
    })}
    <div className="table-player-health" data-low-health={lowHealth || undefined} data-lethal={lethal || undefined} role="meter" aria-label="Player health"
      aria-valuemin={0} aria-valuenow={hp} aria-valuemax={maxHp} aria-valuetext={healthText}>
      <span className="table-player-health-trail" style={{ width: percent + '%' }} aria-hidden="true" />
      <span className="table-player-health-fill" style={{ width: percent + '%' }} aria-hidden="true" />
      {guardPercent > 0 && (
        <span className="table-player-health-guard" data-overflow={guard > maxHp || undefined}
          style={{ width: guardPercent + '%' }} aria-hidden="true" />
      )}
      {pendingBurn > 0 && (
        <span className="table-player-health-burn" style={{ left: burnStart + '%', width: (percent - burnStart) + '%' }} aria-hidden="true" />
      )}
      {threatenedHp > 0 && (
        <span className="table-player-health-threat" style={{ left: attackStart + '%', width: (burnStart - attackStart) + '%' }} aria-hidden="true" />
      )}
      {pendingHex > 0 && (
        <span className="table-player-health-hex" style={{ left: hexStart + '%', width: (attackStart - hexStart) + '%' }} aria-hidden="true" />
      )}
      {heal.hp === hp && percent > healStart && (
        <span key={heal.serial} className="table-player-health-heal"
          style={{ left: healStart + '%', width: (percent - healStart) + '%' }} aria-hidden="true" />
      )}
      {shocks.map(({ id, shockSpan }) => shockSpan && shockSpan.end > shockSpan.start && (
        <span key={id} className="table-player-health-shock-loss"
          style={{ left: shockSpan.start + '%', width: (shockSpan.end - shockSpan.start) + '%' }} aria-hidden="true" />
      ))}
      {hits.map(({ id, hexSpan }) => hexSpan && hexSpan.end > hexSpan.start && (
        <span key={id} className="table-player-health-hex-loss"
          style={{ left: hexSpan.start + '%', width: (hexSpan.end - hexSpan.start) + '%' }} aria-hidden="true" />
      ))}
      <span className="table-player-health-ticks" aria-hidden="true" />
      <span className="table-player-health-label" aria-hidden="true">{hp}/{maxHp}</span>
    </div>
    {hits.filter(hit => hit.kind === 'hpPayment').map(hit => (
      <span key={hit.id} className="table-hp-payment" aria-hidden="true">
        <BleedBurst />
        <strong className="table-hp-payment-amount">−{hit.amount}</strong>
      </span>
    ))}
    {hits.map(({ id, amount, bleedSpan }) => {
      if (!bleedSpan || bleedSpan.end <= bleedSpan.start) return null;
      const anchor = (bleedSpan.start + bleedSpan.end) / 2;
      return <span key={id} className="table-hp-payment" data-player-bleed-burst
        style={{ left: 'clamp(10px, ' + anchor + '%, 100% - 10px)' }} aria-hidden="true">
        <BleedBurst />
        <strong className="table-hp-payment-amount">-{amount}</strong>
      </span>;
    })}
    {shocks.filter(shock => !shock.isQuiet).map(shock => {
      const span = shock.shockSpan;
      const anchor = span ? (span.start + span.end) / 2 : percent;
      return <span key={shock.id} className="table-player-health-shock-strike"
        style={{ left: 'clamp(8px, ' + anchor + '%, 100% - 8px)' }} aria-hidden="true">
        <span className="table-player-health-shock-number">-{shock.amount}</span>
      </span>;
    })}
    {guard > 0 && (
      <span className="table-guard-count">
        <Tooltip opensOn="click" content={{ title: STATUS_INFO.guard.label, description: STATUS_INFO.guard.description }}>
          <button type="button" className="hand-guard" aria-label={`Guard: ${guard}`}>
            <span>{guard}</span>
          </button>
        </Tooltip>
      </span>
    )}
  </div>;
}

// --- MOVE PREVIEW ---
/**
 * Chevrons beside the energy pips (over the HP line) showing where a hovered or dragged Charge/Backstep card will
 * move you. Always rendered; CSS shows the matching one while such a card is hovered (:has),
 * so no hover state has to be threaded through the hand.
 */
const MoveDirectionHint = () => (
  <span className="table-move-hint" aria-hidden="true">
    {(['charge', 'backStep'] as const).map(move => (
      <span key={move} className="table-move-hint-arrow" data-move-hint={move}>
        <span className="table-move-hint-chevrons">
          {[0, 1, 2].map(index => <svg key={index} viewBox="0 0 24 12" style={{ '--chevron': index } as CSSProperties}><path d="M2 11 12 2l10 9" /></svg>)}
        </span>
        <strong>{move === 'charge' ? 'Forward' : 'Back'}</strong>
      </span>
    ))}
  </span>
);
