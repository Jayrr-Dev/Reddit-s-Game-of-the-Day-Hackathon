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
import { useCrowdedFlag } from '../../hooks/useCrowdedFlag';
import portrait from '../../assets/table/portrait.webp';
import './runHud.css';

/** Shows region, progress through it, HP, deck and score. */
export const RunHud = ({ run, vitals, onOpenCharacter, onOpenProfile, onReturnFromEndless, onOpenWorldMap, onOpenRegionMap, mapToolsRef, onMainMenu, onMapBack, mapBackLabel = 'Back', mapSettings, location, inert }:  {
  run: RunState; vitals?: ReturnType<typeof runVitals>; inert?: boolean; onOpenCharacter: () => void; onOpenProfile?: () => void; onReturnFromEndless?: () => void;
  mapSettings?: MapHandoff | undefined; onMainMenu?: (() => void) | undefined; onMapBack?: () => void; mapBackLabel?: string; location?: string | undefined;
  onOpenWorldMap?: () => void; onOpenRegionMap?: () => void; mapToolsRef?: (el: HTMLSpanElement | null) => void;
}) => {
  const stepInRegion = ((run.stop - 1) % STOPS_PER_REGION) + 1;
  const { hp, maxHp } = vitals ?? runVitals(run);
  const locationName = locationDisplayName(location ?? (onReturnFromEndless ? 'Daily Run' : areaPhaseLocationOf(run.phase.kind, run.area) ?? regionOfRun(run)));
  // Home, World map and Region map are shortcuts; they hide when the bar runs out of room.
  const hudRef = useCrowdedFlag<HTMLElement>('.run-hud-location, .run-hud-location-name', locationName);
  return (
    <header ref={hudRef} inert={inert} className="run-hud flex w-full items-center justify-between gap-2 border-b border-edge px-3 py-1 text-xs">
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
        {onReturnFromEndless && <button type="button" aria-label="Daily Run menu" title="Daily Run menu" className="text-accent" onClick={onReturnFromEndless}><Glyph name="back" className="size-5" /></button>}
        {onMainMenu && <button type="button" className="run-hud-world" aria-label="Main menu" title="Main menu" onClick={onMainMenu}>
          <svg viewBox="0 0 24 24" className="run-hud-glyph" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 11 9-7 9 7M6 10v10h12V10m-8 10v-6h4v6" /></svg>
        </button>}
        {onOpenWorldMap && <button type="button" className="run-hud-world" aria-label="World map" title="World map" onClick={onOpenWorldMap}>
          <svg viewBox="0 0 24 24" className="run-hud-glyph" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="12" cy="12" r="8.8"/><ellipse cx="12" cy="12" rx="4.1" ry="8.8"/>
            <path d="M3.5 12h17M5.5 7.5h13m-13 9h13"/>
          </svg>
        </button>}
        {onOpenRegionMap && <button type="button" className="run-hud-world run-hud-region" aria-label="Region map" title="Region map" onClick={onOpenRegionMap}>
          <svg viewBox="0 0 24 24" className="run-hud-glyph" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Zm6-2v16m6-14v16"/><path d="m5 15 3-4 4 3 5-5 2 1"/>
          </svg>
          {location === 'World map' && <span className="run-hud-region-label" aria-hidden="true">Region</span>}
        </button>}
        {!mapSettings && <button type="button" aria-label={'Character sheet, ' + run.deck.length + ' cards'} title="Character sheet" className="run-hud-deck" onClick={onOpenCharacter}>
          <Glyph name="cards" className="run-hud-glyph" />
          <span aria-hidden="true">{run.deck.length}</span>
        </button>}
        {onOpenProfile && <button type="button" className="run-hud-profile" aria-label={`Open profile, level ${run.character.level}`} title={`Profile · Level ${run.character.level}`} onClick={onOpenProfile}>
          <img src={portrait} alt="" />
          <span className="run-hud-level" aria-hidden="true">{run.character.level}</span>
        </button>}
        {!onReturnFromEndless && <span className="run-hud-stat run-hud-gold" title="Run gold"><GoldAmount amount={sinCurioGold(run)}/></span>}
        {!!run.shrineBlessedFights && <span className="run-hud-stat text-accent" title={'+25% damage for ' + run.shrineBlessedFights + ' more fights'} aria-label={'+25% damage for ' + run.shrineBlessedFights + ' more fights'}>
          <Glyph name="sword" className="run-hud-metric-glyph" />{run.shrineBlessedFights}
        </span>}
        <span className="run-hud-stat text-hp" aria-label={'Health: ' + hp + ' of ' + maxHp}>
          <Glyph name="heart" className="run-hud-metric-glyph" />
          {hp}/{maxHp}
        </span>
        <span className="run-hud-stat run-hud-score" aria-label={onReturnFromEndless ? run.stats.wavesCleared + ' waves cleared' : computeScore(run.stats) + ' points'}>
          <Glyph name="crown" className="run-hud-metric-glyph" />
          {onReturnFromEndless ? run.stats.wavesCleared : computeScore(run.stats)}<small>{onReturnFromEndless ? 'cleared' : 'pts'}</small>
        </span>
        {mapSettings && <AtlasSettings className="run-hud-settings" view={mapSettings} />}
      </div>
    </header>
  );
};
