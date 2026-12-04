import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { campaignRegionBoss, STORY_POLISH_CONQUEST_VERSION, type ConquestVersion, PURGATORY_ARENA_LORE, PURGATORY_ARENA_TITLE } from '../../../shared/game/conquestAreas';
import { bossArenaOf } from '../../content/bossArenas';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { atlasRegionsFor } from './AtlasRegions';
import { RegionalEngraving } from './RegionalEngraving';
import { WorldGeography, WORLD_PLACES } from './WorldGeography';
import './worldAtlas.css';

export function WorldAtlas({ current, onBack, onVisit, onEnterCurrent, onPreviewRegion, controls, showBack = true, backLabel = 'Back to region', conquestVersion = STORY_POLISH_CONQUEST_VERSION }: {
  current: number; conquestVersion?: ConquestVersion | undefined; onBack: () => void; onVisit?: (region: number) => void; onEnterCurrent?: () => void; onPreviewRegion?: (region: number) => void; controls?: ReactNode; backLabel?: string; showBack?: boolean;
}) {
  const regions = atlasRegionsFor(conquestVersion);
  const [selected, setSelected] = useState<number>();
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus({ preventScroll: true }), []);
  const regionAction = (index: number) => index === current && onEnterCurrent
    ? onEnterCurrent : onVisit ? () => onVisit(index) : onPreviewRegion ? () => onPreviewRegion(index) : undefined;
  const openRegion = selected === undefined ? undefined : regionAction(selected);
  const entry = selected === undefined ? undefined : regions[selected];
  const point = selected === undefined ? undefined : WORLD_PLACES[selected];
  const boss = selected === undefined ? undefined : campaignRegionBoss(selected, conquestVersion);
  const arenaArt = boss ? bossArenaOf([boss])?.image : undefined;
  return <section className="world-atlas" id="full-world-atlas" aria-label="Full world map" onKeyDown={event => {
    if (event.key !== 'Escape' || (event.target instanceof Element && event.target.closest('dialog'))) return;
    event.stopPropagation();
    if (selected !== undefined) setSelected(undefined);
    else onBack();
  }} onPointerDown={event => {
    if (event.target instanceof Element && !event.target.closest('.world-node,.world-region-details,.atlas-settings-gear,dialog')) setSelected(undefined);
  }}>
    <WorldGeography current={current} />
    <AtlasCompass />
    {showBack && <button ref={back} type="button" className="world-atlas-back" onClick={onBack}>{backLabel}</button>}
    {controls}
    {regions.map((region, i) => {
      const [x,y] = WORLD_PLACES[i]!;
      const state = i === current ? 'current' : i < current ? 'conquered' : 'ahead';
      return <button key={region.angel} className="world-node" data-state={state} type="button"
        style={{left: (x/8)+'%',top: (y/5.2)+'%', '--world-seal': region.land[0], '--world-ink':region.ink} as CSSProperties}
        aria-label={region.name} aria-current={i === current ? 'step' : undefined}
        aria-expanded={selected === i} onClick={() => {
          const open = selected === i ? regionAction(i) : undefined;
          if (open) open();
          else setSelected(selected === i ? undefined : i);
        }}>
        <span className="world-node-seal"><svg viewBox="619 400 104 104" aria-hidden="true"><RegionalEngraving theme={region}/></svg>
          <b aria-hidden="true">{i+1}</b></span>
        <strong>{region.name}</strong>
        {i === current && <small>Current region</small>}
        {i === regions.length - 1 && i !== current && <small>Gate to Purgatory</small>}
      </button>;
    })}
    {entry && point && selected !== undefined && <aside className="world-region-details" role="group" aria-label="Region details"
      style={{'--region-x': Math.max(31,Math.min(69,point[0]/8))+'%', '--region-y': (point[1]/5.2)+'%'} as CSSProperties}
      data-above={point[1] >= 255 || undefined}>
      <button type="button" className="world-region-close" aria-label="Close region details" onClick={() => setSelected(undefined)}>×</button>
      {arenaArt && <ProgressiveImg className="world-region-art" src={arenaArt} alt="" />}
      <small>Region {selected+1} · {selected === current ? 'Current' : selected < current ? 'Conquered' : 'Ahead'}</small>
      <strong>{entry.name}</strong>
      <p>{entry.angel} · {entry.landmark}</p>
      {selected === regions.length-1 && <p><b>{PURGATORY_ARENA_TITLE}.</b> {PURGATORY_ARENA_LORE}</p>}
      {openRegion && <button type="button" className="world-visit-button" onClick={openRegion}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M19 9c0 4.5-7 9-7 9s-7-4.5-7-9a7 7 0 1 1 14 0ZM4 21h16"/><circle cx="12" cy="9" r="2.3"/></svg>{selected === current && onEnterCurrent ? 'Enter region' : onVisit ? 'Visit region' : 'View region'}</button>}
    </aside>}
  </section>;
}

/** Shared north mark for parchment maps. */
export function AtlasCompass() {
  return <div className="world-atlas-compass" aria-hidden="true">
      <span>N</span>
      <svg viewBox="0 0 46 46" aria-hidden="true">
        <circle cx="23" cy="23" r="17" fill="none" opacity=".5"/>
        <path d="m23 2 4 17 17 4-17 4-4 17-4-17-17-4 17-4Z" fill="none"/>
        <path d="m23 2 4 17-4 4-4-4Z m21 21-17 4-4-4Z m-21 21-4-17 4-4Z m-21-21 17-4 4 4Z" fill="currentColor"/>
      </svg>
    </div>;
}
