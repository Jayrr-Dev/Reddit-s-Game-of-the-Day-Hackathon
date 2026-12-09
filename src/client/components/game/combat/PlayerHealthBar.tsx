import { useLayoutEffect, useState, type CSSProperties } from 'react';
import { Tooltip } from '../../ui/Tooltip';
import { healthOutcomeOf, type PlayerHitPop } from '../../../hooks/useHitPops';
import { STATUS_INFO } from '../../../../shared/game/describe';
import { HealthOutcomeLabel } from './HitNumbers';
import { BleedBurst } from './BleedBurst';
import { GuardGainPops } from './GuardGainPops';
import { HEAL_FILL_MS, HEAL_PREVIEW_MS, isLowHealth, nextHealFill } from './playerHealth';

export type HealthRecoveryPreview = { amount: number; when: 'onPlay' | 'nextTurn' };

type PlayerHealthProps = { recoveryPreview?: HealthRecoveryPreview | undefined; hp: number; maxHp: number; guard: number; hexDamage: number; incomingDamage: number; burnDamage: number; lethal: boolean; hits: readonly PlayerHitPop[]; frost?: number };

/** Sync the animation before paint without delaying live meter labels. */
function useHealFill(hp: number, maxHp: number) {
  const [fill, setFill] = useState({ hp, maxHp, fromHp: hp, startedAt: 0, serial: 0 });
  useLayoutEffect(() => {
    const now = performance.now();
    setFill(previous => nextHealFill(previous, hp, maxHp, now));
  }, [hp, maxHp]);
  return fill;
}

/** Preview Burn in orange, incoming hits in light red, and Hex in purple. */
export function PlayerHealthBar({ hp, maxHp, guard, hexDamage, incomingDamage, burnDamage, lethal, hits, frost = 0, recoveryPreview }: PlayerHealthProps) {
  const heal = useHealFill(hp, maxHp);
  const healStart = Math.max(0, Math.min(100, heal.fromHp / Math.max(1, maxHp) * 100));
  const percent = Math.max(0, Math.min(100, hp / Math.max(1, maxHp) * 100));
  const showingHeal = heal.hp === hp && heal.maxHp === maxHp && percent > healStart;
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
  const forecast = Math.max(0, Math.min(maxHp - hp, recoveryPreview?.amount ?? 0));
  const recoveryLabel = forecast || recoveryPreview?.when === 'onPlay'
    ? '+' + forecast + ' HP ' + (recoveryPreview?.when === 'onPlay' ? 'on play' : 'next turn')
    : undefined;
  const healthText = [
    `${hp} of ${maxHp} HP`,
    recoveryLabel && (recoveryPreview?.when === 'nextTurn' ? forecast + ' HP scheduled next turn if the fight continues' : recoveryLabel),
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
      <MoveDirectionHint />
    </div>
    {hits.map(hit => {
      const word = healthOutcomeOf(hit);
      return word && <HealthOutcomeLabel key={hit.id} word={word} style={{ left: '75%', top: 0 }} slot={hit.labelSlot} />;
    })}
    {recoveryLabel && <span className="table-player-recovery-label" aria-hidden="true">{recoveryLabel}</span>}
    <div className="table-player-health" data-low-health={lowHealth || undefined} data-lethal={lethal || undefined} role="meter" aria-label="Player health"
      aria-valuemin={0} aria-valuenow={hp} aria-valuemax={maxHp} aria-valuetext={healthText}
      style={{ '--heal-hold': HEAL_PREVIEW_MS + 'ms', '--heal-fill-duration': HEAL_FILL_MS + 'ms' } as CSSProperties}>
      <span className="table-player-health-trail" style={{ width: percent + '%' }} aria-hidden="true" />
      <span key={showingHeal ? 'fill-' + heal.serial : 'steady'} className="table-player-health-fill" data-heal-fill={showingHeal || undefined}
        style={{ width: percent + '%', ...(showingHeal && { '--heal-clip-start': ((percent - healStart) / percent) * 100 + '%' }) } as CSSProperties} aria-hidden="true" />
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
      {forecast > 0 && <span className="table-player-health-forecast" data-recovery={recoveryPreview?.when}
        style={{ left: percent + '%', width: forecast / Math.max(1, maxHp) * 100 + '%' }} aria-hidden="true" />}
      {showingHeal && (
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

    {/* The anchor stays mounted at 0 Guard so the first gain from 0 still pops. */}
    <span className="table-guard-count">
      <GuardGainPops guard={guard} />
      {guard > 0 && (
        <Tooltip opensOn="click" content={{ title: STATUS_INFO.guard.label, description: STATUS_INFO.guard.description }}>
          <button type="button" className="hand-guard" aria-label={`Guard: ${guard}`}>
            <span>{guard}</span>
          </button>
        </Tooltip>
      )}
    </span>
  </div>;
}

// --- MOVE PREVIEW ---
/**
 * Chevrons over the HP line showing where a hovered or dragged Charge/Backstep card will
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
