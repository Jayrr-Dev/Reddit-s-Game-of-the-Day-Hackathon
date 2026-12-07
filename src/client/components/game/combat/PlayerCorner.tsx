// ===================================================================
// PLAYER CORNER
// The bottom-left corner: the villain's hooded portrait inside a ring
// that drains with HP. Hits
// from the heroes shake the portrait, make the villain flinch and stack
// up above it; their marks land on the whole screen (see PovImpact),
// while gains and debuffs glow on the portrait (ImpactOverlay). The red
// eyes blink now and then.
// ===================================================================

import { useContext, type ReactNode } from 'react';
import { PlayerName } from '../../../lib/playerName';
import { isLowHealth } from './playerHealth';
import type { Combatant } from '../../../../shared/game/types';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import { VILLAIN_ANCHOR_ATTR } from '../../../hooks/useCardDrag';
import { HitStack } from './HitNumbers';
import { UnitBurn } from './BurnEffect';
import { ShockAura } from './ShockAura';
import { FrostAura } from './FrostAura';
import { StagClampFrost } from './StagClampFrost';
import { HexAura } from './HexAura';
import { ScrambleScribble } from './ScrambleScribble';
import { ImpactOverlay } from './ImpactOverlay';
import { Glyph } from '../../ui/Glyph';

// --- CONSTANTS ---
/** Short power label, e.g. 12.4K. */
const COMPACT_POWER = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

// --- COMPONENT ---
/** Renders the portrait, health ring, and effects. */
export const PlayerCorner = ({
  player,
  level,
  buildPower,
  lethal,
  hits,
  stagClampFrost,
  onOpenCharacter,
  onTargetSelf,
  selfTargetLocked,
  history,
}: {
  player: Combatant;
  level: number;
  /** Admin only: estimated power of the current build (undefined hides it). */
  buildPower?: number | undefined;
  lethal: boolean;
  hits: readonly PlayerHitPop[];
  stagClampFrost: boolean;
  onOpenCharacter: () => void;
  onTargetSelf?: (() => void) | undefined;
  selfTargetLocked?: boolean;
  history?: ReactNode;
}) => {
  const username = useContext(PlayerName);
  const degrees = Math.max(0, (player.hp / player.maxHp) * 360);
  const isDead = player.hp <= 0;
  const low = isLowHealth(player.hp, player.maxHp);
  const warning = isDead ? 'Defeated' : lethal ? 'Ending the turn now is lethal' : low ? 'Low health' : '';
  // Keyed on the newest hit, so the portrait shakes once per hit.
  const latestHitId = hits.findLast((hit) => hit.kind === 'hit')?.id ?? -1;
  const burnHitId = hits.findLast(hit => hit.tick === 'burn' && hit.amount > 0)?.id ?? null;
  const hexHitId = hits.findLast(hit => hit.tick === 'hex' && hit.amount > 0)?.id ?? null;
  return (
    <div className="relative shrink-0">
      {history}
      <div
        className="relative size-14 shrink-0"
        {...{ [VILLAIN_ANCHOR_ATTR]: true }}
      >
        <div
          key={latestHitId}
          className={`size-full rounded-full p-[3px] shadow-lg ${latestHitId >= 0 ? 'animate-shake' : ''}`}
          style={{
            background: `conic-gradient(var(--color-hp) ${degrees}deg, var(--color-surface-sunken) 0)`,
          }}
        >
          <svg
            viewBox="0 0 40 40"
            className={`size-full origin-bottom rounded-full bg-surface-raised ${latestHitId >= 0 ? 'animate-flinch' : ''}`}
            aria-hidden="true"
          >
            <path
              d="M6 40c1-11 7-16 14-16s13 5 14 16z"
              className="fill-card-curse"
            />
            <path
              d="M11 20c0-9 4-15 9-15s9 6 9 15l-3 5H14z"
              className="fill-surface-sunken"
            />
            {/* EYES: blink now and then (see villain-blink) */}
            <g className="origin-center animate-villain-blink [transform-box:fill-box]">
              <circle cx="17" cy="18" r="1.4" className="fill-hp" />
              <circle cx="23" cy="18" r="1.4" className="fill-hp" />
            </g>
          </svg>
        </div>
        <div className="player-identity">
          {username && <span className="player-reddit-name" title={username}>u/{username}</span>}
          <span className="portrait-level-row">
            <span className="portrait-level">Lv {level}</span>
            {buildPower !== undefined && (
              <span className="portrait-level" title={'Estimated power of this build: ' + buildPower.toLocaleString('en-US')}>
                {COMPACT_POWER.format(buildPower)}
              </span>
            )}
          </span>
        </div>
        {/* THE HEX SIGIL TURNS OVER YOU WHILE YOU ARE HEXED */}
        <UnitBurn stacks={player.statuses.burn} hitId={burnHitId} dying={isDead} />
        {!isDead && player.statuses.shock > 0 && <ShockAura stacks={player.statuses.shock} />}
        <HexAura hex={isDead ? 0 : player.statuses.hex} hitId={hexHitId} />
        <FrostAura frost={player.statuses.frost} />
        {stagClampFrost && <StagClampFrost />}
        {player.statuses.scramble > 0 && <ScrambleScribble className="left-1/2 -top-[10%] w-[90%]" />}
        {/* HIT MARKS, ARROWS AND GLOWS OVER THE PORTRAIT */}
        <ImpactOverlay pops={hits.filter((hit) => hit.kind !== 'hit' && hit.kind !== 'shockBurst' && hit.kind !== 'momentum' && hit.kind !== 'hpPayment')} />
        {(isDead || lethal) && (
          <span className="player-portrait-skull" data-state={isDead ? 'dead' : 'lethal'} aria-hidden="true">
            <Glyph name="skull" className="size-[76%]" />
          </span>
        )}
        <button
          type="button"
          className={`absolute inset-0 rounded-full ${onTargetSelf ? 'cursor-crosshair ring-2 ring-accent' : ''} ${selfTargetLocked ? 'shadow-[0_0_18px_var(--color-accent)]' : ''}`}
          onClick={onTargetSelf ?? onOpenCharacter}
          data-self-target={onTargetSelf ? (selfTargetLocked ? 'locked' : 'available') : undefined}
          title={onTargetSelf ? 'Play card on yourself' : 'Character sheet'}
          aria-label={onTargetSelf ? 'Play card on yourself' : `Open character sheet, health ${player.hp} of ${player.maxHp}, level ${level}${warning ? ', ' + warning : ''}`}
        />
        {/* GAINS PILE UP AT THE PORTRAIT'S TOP RIGHT, EACH FLOATING OFF
            LEFT, UP OR RIGHT AT RANDOM (hits pop on the screen, see
            PovImpact) */}
        <div className="pointer-events-none absolute bottom-[70%] left-[85%] z-40">
          <HitStack
            hits={hits.filter((hit) => hit.kind !== 'hit' && hit.kind !== 'shockBurst' && hit.kind !== 'momentum')}
            align="start"
            isDrifting
          />
        </div>
      </div>
    </div>
  );
};
