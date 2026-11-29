import { useState, type ReactNode } from 'react';
import { Tooltip } from '../../ui/Tooltip';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import { STATUS_INFO } from '../../../../shared/game/describe';
import { effectTierOf } from '../../../lib/effectScale';
import { isLowHealth } from './playerHealth';

type PlayerHealthProps = { hp: number; maxHp: number; guard: number; hexDamage: number; incomingDamage: number; burnDamage: number; lethal: boolean; hits: readonly PlayerHitPop[]; energyTray?: ReactNode };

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
export function PlayerHealthBar({ hp, maxHp, guard, hexDamage, incomingDamage, burnDamage, lethal, hits, energyTray }: PlayerHealthProps) {
  const heal = useHealFill(hp, maxHp);
  const healStart = heal.healFrom / Math.max(1, maxHp) * 100;
  const percent = Math.max(0, Math.min(100, hp / Math.max(1, maxHp) * 100));
  const guardPercent = Math.max(0, Math.min(100, guard / Math.max(1, maxHp) * 100));
  // Loss starts at the right edge and follows turn order: Burn, enemies, then Hex.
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
    pendingBurn > 0 && `${pendingBurn} pending Burn damage`,
    threatenedHp > 0 && `${threatenedHp} projected enemy damage`,
    pendingHex > 0 && `${pendingHex} pending Hex damage`,
    lethal && 'ending the turn is lethal',
  ].filter(Boolean).join(', ');
  const shock = hits.findLast(hit => hit.kind === 'shockBurst' && hit.shockSpan);
  const shockSpan = shock?.shockSpan;
  const shockTier = effectTierOf(shock?.shockStacks ?? shock?.amount ?? 0);
  const lowHealth = isLowHealth(hp, maxHp);
  return <div className="table-player-health-frame">
    {energyTray}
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
      {shockSpan && shockSpan.end > shockSpan.start && (
        <span key={shock?.id} className="table-player-health-shock-loss"
          style={{ left: shockSpan.start + '%', width: (shockSpan.end - shockSpan.start) + '%' }} aria-hidden="true" />
      )}
      <span className="table-player-health-ticks" aria-hidden="true" />
      <span className="table-player-health-label" aria-hidden="true">{hp}/{maxHp}</span>
    </div>
    {shock && shockSpan && (
      <span key={shock.id} className="table-player-health-shock-strike" data-shock-tier={shockTier} style={{ left: (shockSpan.start + shockSpan.end) / 2 + '%' }} aria-hidden="true">
        <svg viewBox="0 0 40 84">
          <path d="M30 1 12 29 24 27 10 52 22 47 20 82M14 28 4 38M20 56 32 63" />
          {shockTier >= 1 && <path d="M19 17 27 15 35 22" />}
          {shockTier >= 2 && <path d="M11 45 4 49 3 62M21 43 29 38 36 41" />}
          {shockTier >= 3 && <path d="M26 10 37 7 40 11M22 64 36 71 37 78M17 66 9 77 1 75" />}
        </svg>
        <span>−{shock.amount}</span>
      </span>
    )}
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
