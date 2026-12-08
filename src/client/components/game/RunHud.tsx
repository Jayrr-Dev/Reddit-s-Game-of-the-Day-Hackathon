import { dailyModeName } from '../../../shared/game/features';
import { areaPhaseLocationOf, locationDisplayName } from '../../lib/locationDisplayName';
// ===================================================================
// RUN HUD
// The strip along the top during a run: where you are in the kingdom,
// your HP between fights, deck size and the score so far.
// ===================================================================

import { regionOfRun } from '../../../shared/game/regionRoutes';
import { STOPS_PER_REGION } from '../../../shared/game/rules';
import { computeScore, runVitals, sinCurioGold, type RunState } from '../../../shared/game/run';
import { endlessWaveNumber } from '../../../shared/game/endless';
import { Glyph } from '../ui/Glyph';
import { AtlasSettings } from './AtlasPlayerControls';
import type { MapHandoff } from '../../lib/mapExpansion';
import { GoldAmount } from './GoldAmount';
import { activeShrineOfferings } from '../../../shared/game/shrineBlessing';
import portrait from '../../assets/table/portrait.webp';
import './runHud.css';

/** Shows region, progress through it, HP, deck and score. */
export const RunHud = ({ run, vitals, onOpenCharacter, onOpenProfile, onReturnFromEndless, onAbandonDaily, mapToolsRef, onMapBack, mapBackLabel = 'Back', mapSettings, location, inert }:  {
  run: RunState; vitals?: ReturnType<typeof runVitals>; inert?: boolean; onOpenCharacter: () => void; onOpenProfile?: () => void; onReturnFromEndless?: () => void;
  onAbandonDaily?: (() => void) | undefined;
  mapSettings?: MapHandoff | undefined; onMapBack?: () => void; mapBackLabel?: string; location?: string | undefined;
  mapToolsRef?: (el: HTMLSpanElement | null) => void;
}) => {
  const stepInRegion = ((run.stop - 1) % STOPS_PER_REGION) + 1;
  const { hp, maxHp } = vitals ?? runVitals(run);
  const locationName = locationDisplayName(location ?? (onReturnFromEndless ? dailyModeName() : areaPhaseLocationOf(run.phase.kind, run.area) ?? regionOfRun(run)));
  return (
    <header inert={inert} className="run-hud flex w-full items-center justify-between gap-2 border-b border-edge px-3 py-1 text-xs">
      <div className="run-hud-location flex min-w-0 items-center gap-2">
        {onMapBack && <button type="button" className="run-hud-back" aria-label={mapBackLabel} title={mapBackLabel} onClick={onMapBack}><Glyph name="back" /></button>}
        <span className="run-hud-location-name truncate font-display text-sm font-bold text-accent">{locationName}</span>
        {mapToolsRef && <span className="run-hud-map-tools" ref={mapToolsRef} />}
        <span className="run-hud-progress text-ink-muted">
          {!onReturnFromEndless && <span className="run-hud-stop" aria-label={`Stop ${stepInRegion} of ${STOPS_PER_REGION}`} title={`Stop ${stepInRegion} of ${STOPS_PER_REGION}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M17.5 9a5.5 5.5 0 0 0-11 0c0 4.2 5.5 9.7 5.5 9.7s5.5-5.5 5.5-9.7Z"/><circle cx="12" cy="9" r="1.6"/>
            </svg><span aria-hidden="true">{stepInRegion}/{STOPS_PER_REGION}</span>
          </span>}
          <span aria-label={'Wave ' + (onReturnFromEndless ? endlessWaveNumber(run) : run.stop)} title={'Wave ' + (onReturnFromEndless ? endlessWaveNumber(run) : run.stop)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M4 20V6h5v5h5v5h6v4Z"/></svg>
            <span aria-hidden="true">{onReturnFromEndless ? endlessWaveNumber(run) : run.stop}</span>
          </span>
        </span>
      </div>
      <div className="run-hud-vitals flex shrink-0 items-center gap-2">
        {onReturnFromEndless && <button type="button" aria-label={dailyModeName() + ' menu'} title={dailyModeName() + ' menu'} className="text-accent" onClick={onReturnFromEndless}><Glyph name="back" className="size-5" /></button>}
        {!mapSettings && <button type="button" aria-label={'Character sheet, ' + run.deck.length + ' cards'} title="Character sheet" className="run-hud-deck" onClick={onOpenCharacter}>
          <Glyph name="cards" className="run-hud-glyph" />
          <span aria-hidden="true">{run.deck.length}</span>
        </button>}
        {onOpenProfile && <button type="button" className="run-hud-profile" aria-label={`Open profile, level ${run.character.level}`} title={`Profile · Level ${run.character.level}`} onClick={onOpenProfile}>
          <img src={portrait} alt="" />
          <span className="run-hud-level" aria-hidden="true">{run.character.level}</span>
        </button>}
        {/* HP SITS BEFORE GOLD (Sam, 2026-12-07) */}
        <span className="run-hud-stat text-hp" aria-label={'Health: ' + hp + ' of ' + maxHp}>
          <Glyph name="heart" className="run-hud-metric-glyph" />
          {hp}/{maxHp}
        </span>
        {!onReturnFromEndless && <span className="run-hud-stat run-hud-gold" title="Run gold"><GoldAmount amount={sinCurioGold(run)}/></span>}
        {!!run.shrineBlessedFights && <span className="run-hud-stat text-accent" title={'+25% damage for ' + run.shrineBlessedFights + ' more fights'} aria-label={'+25% damage for ' + run.shrineBlessedFights + ' more fights'}>
          <Glyph name="sword" className="run-hud-metric-glyph" />{run.shrineBlessedFights}
        </span>}
        {activeShrineOfferings(run).map(offer => <ShrineOfferingChip key={offer.sourceId} {...offer} />)}
        <span className="run-hud-stat run-hud-score" aria-label={onReturnFromEndless ? run.stats.wavesCleared + ' waves cleared' : computeScore(run.stats) + ' points'}>
          <Glyph name="crown" className="run-hud-metric-glyph" />
          {onReturnFromEndless ? run.stats.wavesCleared : computeScore(run.stats)}<small>{onReturnFromEndless ? 'cleared' : 'pts'}</small>
        </span>
        {mapSettings && <AtlasSettings className="run-hud-settings" view={mapSettings} onAbandonDaily={onAbandonDaily} />}
      </div>
    </header>
  );
};

// --- SHRINE OFFERING CHIP ---
const OFFERING_GLYPH = { Damage: 'sword', Healing: 'heart', Guard: 'shield' } as const;

/** A paid shrine blessing still running: its stat glyph and battles left. */
function ShrineOfferingChip({ word, percent, fights }: { word: keyof typeof OFFERING_GLYPH; percent: number; fights: number }) {
  const label = '+' + percent + '% ' + word + ' for ' + fights + ' more fights';
  return <span className="run-hud-stat text-accent" title={label} aria-label={label}>
    <Glyph name={OFFERING_GLYPH[word]} className="run-hud-metric-glyph" />{fights}
  </span>;
}
