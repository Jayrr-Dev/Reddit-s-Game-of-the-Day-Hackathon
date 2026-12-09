import { dailyMapRegion, isDailyCity } from '../../../shared/game/rankedDailyRules';
import { locationDisplayName } from '../../lib/locationDisplayName';
import { runTomesLeft } from '../../../shared/game/runTomes';
import { storyPandoraArtifact } from '../../../shared/game/pandoraArtifacts';
import { runCurioArtifacts } from '../../../shared/game/storyCurioArtifacts';
import { activeRunCurses } from '../../../shared/game/runCurses';
import { STORY_POLISH_CONQUEST_VERSION, HELL_GIFTS_CONQUEST_VERSION, HELL_RELICS_CONQUEST_VERSION, LOCAL_ROUTE_CONQUEST_VERSION, LATEST_CONQUEST_VERSION, VACANT_CITY_BOSSES_CONQUEST_VERSION, type ConquestVersion } from '../../../shared/game/conquestAreas';
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { hashSeed, nextFloat } from '../../../shared/game/rng';
import { buildAreaBattles, conquestStops, hasAreaApproaches, CONQUEST_VERSION, type AreaApproach, isCampaignArchangelRegion, PURGATORY_ARENA_LORE, PURGATORY_ARENA_TITLE } from '../../../shared/game/conquestAreas';
import { areaTrailKey, currentAreaTrail, legendaryTollOfRun, runVitals } from '../../../shared/game/run';
import { areaVisitCount } from '../../../shared/game/areaMap';
import { STOPS_PER_REGION } from '../../../shared/game/rules';
import { regionChoices, type RegionChoice } from '../../../shared/game/regionRoutes';
import { regionIndexOf, routeOptions, type Stop } from '../../../shared/game/kingdom';
import { routeLocation } from './routeLocation';
import { STOP_COPY } from '../../content/lore';
import { useAtlasAmbience } from '../../lib/mapAudio';
import { useSinOpeningAmbience } from '../../lib/sinOpeningAmbience';
import { MAP_IMAGES, mapIndexOf } from './combat/Backdrop';
import kingsRoadArt from '../../assets/terrain/kings-road.webp';
import waysideRoadArt from '../../assets/terrain/wayside-road.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { Button } from '../ui/Button';
import { WorldMapExitDialog } from './WorldMapExitDialog';
import { AtlasArtifacts } from './AtlasArtifacts';
import { HellGiftScene } from './HellGiftScene';
import { runHellGiftHost, runHellGiftOffers } from '../../../shared/game/hellGiftRoll';
import { HELL_ARTIFACTS, hellGiftSeed, isHellArtifact, pickHellHost, type HellArtifactId } from '../../../shared/game/hellArtifacts';
import { HELL_HOSTS as HOSTS } from '../../content/sinScenes';
import { AtlasInk, AtlasLandmark, landmarkOf, ATLAS_HEIGHT, ATLAS_WIDTH, type AtlasLink, type AtlasPoint } from './KingdomAtlas';
import { ATLAS_REGIONS } from './AtlasRegions';
import { WorldAtlas } from './WorldAtlas';
import { LocalAreaMap } from './LocalAreaMap';
import { GildedVaultArrival } from './GildedVaultArrival';
import { readMapHandoff, useMapExpansionScope, type MapHandoff } from '../../lib/mapExpansion';
import { AtlasSettings, type AtlasRunControls } from './AtlasPlayerControls';
import { SandboxView, type AtlasTrainingVisit } from './SandboxView';
import { useIsAdmin } from '../../lib/adminRole';
import { bossArenaOf, secretBossArenaOf } from '../../content/bossArenas';
import { MapVisitIcon } from './MapVisitIcon';
import './conquestPrelude.css';
import { WraithMapPin } from './WraithMapPin';
import { RunHud } from './RunHud';
import { activeRunQuestlines } from '../../../shared/game/activeRunQuestlines';
import { BattleCharacterSheet } from './BattleCharacterSheet';
import { mapBackStep } from './mapBack';
import { playSound } from '../../lib/gameAudio';

// Existing sound-library terrain beds for each atlas chapter.
const ATLAS_AMBIENCE_SCENES: readonly string[] = [
  'Village Green', 'Snowfield', 'Deep Forest', 'Cathedral Nave', 'Dwarf Forge Hall',
  'Starfall Plateau', 'Dune Sea', 'Dragon Roost', 'Castle Gates',
];

/** Map landmark art represents settlements, not their enemies. */
function CitySeal({ citadel = false, location = '' }: { citadel?: boolean; location?: string }) {
  const mark = /bridge|aqueduct/i.test(location) ? 'bridge' : /dungeon|mine|cave|undercroft/i.test(location)
    ? 'depths' : /grove|forest|reach/i.test(location) ? 'forest' : 'city';
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    {mark === 'bridge' ? <path d="M4 25V15h32v10M4 20h32M8 31V25q6-10 12 0q6-10 12 0v6M4 34q4-3 8 0q4 3 8 0q4-3 8 0q4 3 8 0" /> :
      mark === 'depths' ? <path d="M5 33V15L20 6l15 9v18H5Zm7 0v-9a8 8 0 1116 0v9M15 31l5-7 5 7" /> :
      mark === 'forest' ? <path d="M6 31h28M20 32V8m-8 19 8-16 8 16M9 31V18m-5 8 5-10 5 10m17 5V18m-5 8 5-10 5 10" /> :
      <path d="M5 32h30M8 32V19l5-6 5 6v13m4 0V13l5-7 5 7v19M11 23h4m10-5h4m-4 6h4" />}
    {mark === 'city' && citadel && <path d="M27 6V2l8 2-8 2M5 35h30M17 31v-8h6v8" />}
  </svg>;
}

/** Preview the actual region's destinations without making later stops selectable. */
export function ConquestMap({
  stop: runStop = 1,
  region,
  route,
  worldSeed = 'atlas',
  options: runOptions,
  atlasOptions,
  runControls,
  gift,
  readOnly = false,
  previewRegion,
  previewToolbar,
  onPreviewArea,
  onReturnToCurrentArea,
  onChoose,
}: {
  stop?: number; region?: string; route?: RegionChoice | undefined; worldSeed?: string;
  options: readonly Stop[]; atlasOptions?: (stop: number) => readonly Stop[];
  runControls?: AtlasRunControls | undefined;
  gift?: MapHandoff['artifact'];
  readOnly?: boolean;
  previewRegion?: number | undefined;
  previewToolbar?: HTMLElement | null | undefined;
  onPreviewArea?: (preview?: { name: string; back: () => void }) => void;
  onReturnToCurrentArea?: () => void;
  onChoose: (option: number, approach?: AreaApproach) => void;
}) {
  const isAdmin = useIsAdmin();
  /** The ranked Daily plays one city; its map never zooms out to the region. */
  const isDailyRun = !readOnly && runControls?.run.rankedDaily !== undefined;
  const scope = useMapExpansionScope();
  const [opened] = useState(() => readOnly ? undefined : readMapHandoff(scope));
  const [browseRegion, setBrowseRegion] = useState(opened?.browseRegion);
  const [practice, setPractice] = useState<AtlasTrainingVisit & { at: number; option: number }>();
  const [practiced, setPracticed] = useState<ReadonlySet<string>>(() => new Set());
  const viewRegion = previewRegion ?? browseRegion;
  const exploring = viewRegion !== undefined;
  const stop = exploring ? viewRegion * STOPS_PER_REGION + 1 : runStop;
  const viewRoute = exploring ? undefined : route;
  const mapVersion = !runControls ? LATEST_CONQUEST_VERSION : exploring ? runControls.run.conquestVersion ?? STORY_POLISH_CONQUEST_VERSION
    : runControls?.run.conquestVersion ?? VACANT_CITY_BOSSES_CONQUEST_VERSION;
  const options = exploring ? conquestStops(worldSeed, stop, viewRoute, mapVersion) : runOptions;
  const map = useRef<HTMLDivElement>(null);
  const returnScroll = useRef<number | undefined>(undefined);
  const [localOpen, setLocalOpen] = useState(opened?.local === true || isDailyRun);
  const [vaultArrival, setVaultArrival] = useState(false);
  const [confirmWorldExit, setConfirmWorldExit] = useState(false);
  const activeMarker = useRef<HTMLButtonElement>(null);
  const selectedMarker = useRef<HTMLButtonElement>(null);
  const [popover, setPopover] = useState<{left: number; edge: number; side: 'above' | 'below' | 'left' | 'right'; caret: number}>();
  const positionPopover = useCallback((marker: HTMLButtonElement) => {
    const container = map.current?.parentElement?.getBoundingClientRect();
    if (!container) return;
    const anchor = marker.getBoundingClientRect();
    const icon = marker.querySelector('.atlas-landmark')?.getBoundingClientRect() ?? anchor;
    const margin = 8;
    const gap = 10;
    const width = Math.min(252, container.width - margin * 2);
    const height = Math.min(253, container.height - margin * 2);
    const within = (n: number, max: number) => Math.max(margin, Math.min(n, max - margin));
    const midpoint = icon.left + icon.width / 2 - container.left;
    const iconY = icon.top + icon.height / 2 - container.top;
    const right = icon.right - container.left + gap;
    const leftSide = icon.left - container.left - width - gap;
    let next: NonNullable<typeof popover>;
    if (right + width <= container.width - margin || leftSide >= margin) {
      const edge = within(iconY - height / 2, container.height - height);
      next = {
        left: right + width <= container.width - margin ? right : leftSide,
        edge,
        side: right + width <= container.width - margin ? 'right' : 'left',
        caret: within(iconY - edge, height),
      };
    } else {
      const left = within(midpoint - width / 2, container.width - width);
      const above = anchor.top - container.top >= height + gap || iconY > container.height / 2;
      const distance = above ? container.bottom - anchor.top : anchor.bottom - container.top;
      next = { left, edge: within(distance + gap, container.height - height),
        side: above ? 'above' : 'below', caret: within(midpoint - left, width) };
    }
    setPopover(previous => previous?.left === next.left && previous.edge === next.edge &&
      previous.side === next.side && previous.caret === next.caret ? previous : next);
  }, []);
  // Daily Run (Sam, 2026-12-08): open straight on the day's one area, never the region map.
  const [selected, setSelected] = useState(opened?.selected ?? (isDailyRun ? { at: runStop, option: Math.max(0, runOptions.findIndex(option => option.site?.kind === 'capital')) } : undefined));
  const [showWorld, setShowWorld] = useState(opened?.world === true);
  const [mapToolbar, setMapToolbar] = useState<HTMLSpanElement | null>(null);
  const [sheet, setSheet] = useState<'profile' | 'deck'>();
  const mapHandoff: MapHandoff = { local: localOpen, world: showWorld,
    ...(selected && { selected }), ...(gift && { artifact: gift }), ...(browseRegion !== undefined && { browseRegion }) };
  const worldTrigger = useRef<HTMLButtonElement>(null);
  const regionIndex = regionIndexOf(stop);
  const firstStop = regionIndex * STOPS_PER_REGION + 1;
  const isCampaign = options.some(option => option.site);
  const currentSecret = options.some(option => option.site?.kind === 'secret' && !option.site.secretLocked);
  const atlasSeed = [worldSeed, regionIndex, viewRoute ?? 0].join(':');
  const theme = ATLAS_REGIONS[regionIndex] ?? ATLAS_REGIONS[0]!;
  const isSummit = isCampaign && theme.terrain === 'summit';
  const summitGate = { x: 423, y: 196 };
  const origin = { x: 355, y: 825 };
  const locationOf = (node: Stop, at: number, option: number) => node.site ?? (node.kind === 'greed-bargain'
    ? { name: 'The Gilded Vault', flavour: STOP_COPY[node.kind].blurb }
    : routeLocation(at, option, node.kind, viewRoute));
  const rows = Array.from({ length: STOPS_PER_REGION }, (_, index) => {
    const at = firstStop + index;
    const nodes = at === stop ? options : (exploring ? undefined : atlasOptions?.(at)) ??
      (isCampaign ? conquestStops(worldSeed, at, viewRoute, mapVersion) : routeOptions(worldSeed, at));
    const mainOptions = nodes.filter(entry => entry.site?.kind !== 'secret').length;
    return {
      at,
      nodes: nodes.flatMap((node, option) => {
        const secret = node.site?.kind === 'secret';
        if (secret && at !== stop && (currentSecret || index !== 2)) return [];
        const [jitter] = nextFloat(hashSeed(atlasSeed + ':marker:' + index + ':' + option));
        const center = secret ? 395 : mainOptions === 1 ? 418 : 238 + 302 * option / (mainOptions - 1);
        const location = locationOf(node, at, option);
        // Leave space below the two-line regional heading for the castle roof.
        const y = secret ? 764 - index * 144
          : node.site?.kind === 'capital' ? isSummit ? 73 : 740 - index * 144
          : 710 - index * 144;
        return [{ node, option, location,
          point: { x: center + (jitter - .5) * 43 + index * 6, y },
          mark: landmarkOf(location.name, node.site?.kind ?? (node.kind === 'champion' ? 'capital' : undefined)),
        }];
      }),
    };
  });
  // The optional lair sits between the two city bosses, even when it is
  // offered at a different stop. Its stop index still controls eligibility.
  const cityRow = rows.find(row => row.nodes.filter(({ node }) => node.site?.cityBoss).length === 2);
  const cityPair = cityRow?.nodes.filter(({ node }) => node.site?.cityBoss);
  const [leftCity, rightCity] = cityPair ?? [];
  const secret = rows.flatMap(row => row.nodes.map(marker => ({ at: row.at, marker })))
    .find(({ marker }) => marker.node.site?.kind === 'secret');
  const approaches = rows.find(row => cityRow && row.at === cityRow.at - 1)?.nodes
    .filter(({ node }) => node.site?.kind !== 'secret') ?? [];
  const hasSecretDetour = !!(leftCity && rightCity && secret && approaches.length);
  const mapHistory = exploring ? undefined : runControls?.run.mapHistory;
  const secretRoutedLinks: AtlasLink[] = [];
  if (hasSecretDetour && leftCity && rightCity && secret) {
    const center = { x: (leftCity.point.x + rightCity.point.x) / 2, y: (leftCity.point.y + rightCity.point.y) / 2 };
    secret.marker.point = center;
    const state: AtlasLink['state'] = secret.marker.node.site?.secretLocked || secret.at > stop ? 'future' : secret.at < stop ? 'past' : 'open';
    if (!secret.marker.node.site?.secretLocked) {
      const tookDetour = mapHistory?.[secret.at] === secret.marker.option;
      secretRoutedLinks.push(...approaches.map(({ point, option }): AtlasLink => ({ from: point, to: center, state, detour: true,
        travelled: tookDetour && cityRow?.at === secret.at + 1 && mapHistory?.[secret.at - 1] === option })));
      for (const { point, option } of [leftCity, rightCity]) secretRoutedLinks.push({ from: center, to: point, state, detour: true,
        travelled: tookDetour && cityRow?.at === secret.at + 1 && mapHistory?.[secret.at + 1] === option });
    }
  }
  const links = rows.flatMap((row, i): AtlasLink[] => {
    const previous = i === 0 ? [{ point: origin, taken: true }] : rows[i - 1]!.nodes.filter(({node}) => node.site?.kind !== 'secret').map(({ point, option }) => ({ point, taken: mapHistory?.[row.at - 1] === option }));
    const taken = (option: number) => mapHistory?.[row.at] === option;
    const state: AtlasLink['state'] = row.at === stop ? 'open' : row.at > stop ? 'future' : 'past';
    if (isSummit && i === STOPS_PER_REGION - 1) return [
      ...previous.map(({point:from, taken: fromTaken}) => ({from, to: summitGate, state, travelled: fromTaken && row.nodes.some(({option}) => taken(option))})),
      ...row.nodes.map(({point:to, option}) => ({from: summitGate, to, state, travelled: taken(option)})),
    ];
    const destinations = row.nodes.filter(({ node }) => node.site?.kind !== 'secret' || (!hasSecretDetour && !node.site.secretLocked));
    return previous.flatMap(({point:from, taken: fromTaken}) => destinations.map(({point:to, option}) => ({from,to,state,travelled: fromTaken && taken(option)})));
  });
  links.push(...secretRoutedLinks);
  const active = selected ? rows[selected.at - firstStop]?.nodes.find(node => node.option === selected.option) : undefined;
  const currentLocation = exploring ? undefined : runControls?.run.mapLocation;
  const currentMarker = currentLocation ? rows.find(row => row.at === currentLocation.stop)?.nodes.find(node => node.option === currentLocation.option) : undefined;
  const lockedSecret = active?.node.site?.secretLocked === true;
  const canTravel = !readOnly && !lockedSecret && !exploring && selected?.at === stop;
  // Outside the current region, regular players can see the atlas but not drill into area maps.
  const canBrowseAreas = !exploring || isAdmin;
  const canPreviewPractice = !readOnly && isAdmin;
  const canPractice = canPreviewPractice && Boolean(active?.node.site) && !canTravel;
  /** Visits use the selected site's final encounter, without sending a run action. */
  const practiceAt = () => {
    const site = active?.node.site;
    if (!canPractice || !site || !selected) return;
    const wave = buildAreaBattles(site, worldSeed, selected.at, selected.option, mapVersion).at(-1)?.waves.at(-1);
    if (!wave) return;
    setPractice({ at: selected.at, option: selected.option, name: isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : locationDisplayName(site.name),
      map: site.map, heroes: wave.heroIds, bossArena: site.kind === 'capital' || site.kind === 'dragon' || !!site.cityBoss,
      ...(site.cityBoss && { citySiteName: site.name, cityBossId: site.cityBoss }) });
  };
  const arena = active?.node.site?.secretBoss ? secretBossArenaOf(active.node.site.secretBoss)
    : active?.node.site?.kind === 'capital' ? bossArenaOf(active.node.heroIds) : undefined;
  const terrainName = active?.node.site?.map ?? active?.location.name;
  const locationArt = arena?.image ?? MAP_IMAGES[mapIndexOf(terrainName)];
  const site = active?.node.site;
  useAtlasAmbience(showWorld ? 'River Bridge' : ATLAS_AMBIENCE_SCENES[regionIndex] ?? 'Village Green',
    !practice && !vaultArrival && !(canBrowseAreas && localOpen && site && selected));
  const localBattles = canBrowseAreas && site && selected ? buildAreaBattles(site, worldSeed, selected.at, selected.option,
    mapVersion, undefined, undefined, isDailyRun && runControls ? isDailyCity(runControls.run) : false) : undefined;
  const currentArea = currentLocation?.stop === selected?.at && currentLocation?.option === selected?.option
    && runControls?.run.area?.site.name === site?.name ? runControls?.run.area : undefined;
  // The atlas is an overlay. Opening the live location should dismiss it,
  // not build a second, non-interactive copy of the current area.
  const returnToLiveArea = readOnly && currentArea ? onReturnToCurrentArea : undefined;
  const history = selected && !exploring && runControls
    ? currentArea ? currentAreaTrail(runControls.run) : runControls.run.areaTrails?.[areaTrailKey(selected.at, selected.option)]
    : undefined;
  const lastWin = history?.exited ? history.battle : history ? runControls?.run.goldVictories
    .filter(win => win.stop === selected?.at).at(-1)?.battle : undefined;
  const practiceCleared = !!selected && practiced.has(selected.at + ':' + selected.option);
  const branching = !!site && hasAreaApproaches(site) && (runControls?.run.conquestVersion ?? CONQUEST_VERSION) >= 3;
  const visits = site && localBattles?.reduce((total, battle) => total + areaVisitCount(site, battle), 0);
  const typeLabel = (node: Stop) => node.site?.kind === 'capital'
    ? isCampaignArchangelRegion(regionIndex, mapVersion) ? 'Final Boss' : 'Region Boss'
    : node.site?.kind === 'secret' ? node.site.secretLocked ? 'Secret Boss · Locked' : 'Secret Boss'
    : node.site?.kind === 'dragon' ? 'Area Boss' : node.site?.cityBoss ? 'City Boss' : undefined;
  useLayoutEffect(() => {
    const scroller = map.current;
    if (!scroller) return;
    scroller.scrollTop = returnScroll.current ?? (stop === firstStop
      ? scroller.scrollHeight
      : Math.max(0, (activeMarker.current?.offsetTop ?? 0) - scroller.clientHeight * .56));
    returnScroll.current = undefined;
    scroller.focus({ preventScroll: true });
  }, [firstStop, stop, practice, localOpen]);

  const hasActiveDestination = Boolean(active);
  useLayoutEffect(() => {
    if (!hasActiveDestination) return;
    const update = () => {
      if (selectedMarker.current) positionPopover(selectedMarker.current);
    };
    const scrollArea = map.current;
    scrollArea?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      scrollArea?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [hasActiveDestination, positionPopover, localOpen]);

  const popoverStyle: (CSSProperties & { '--atlas-caret': string }) | undefined = popover && {
    left: popover.left,
    '--atlas-caret': popover.caret + 'px',
    ...(popover.side === 'above' ? { bottom: popover.edge } : { top: popover.edge }),
  };
  const position = ({x,y}: AtlasPoint) => ({ left: (100 * x / ATLAS_WIDTH) + '%', top: (100 * y / ATLAS_HEIGHT) + '%' });
  const goToRegion = () => {
    onPreviewArea?.();
    setLocalOpen(false);
    setSelected(undefined);
    setShowWorld(false);
  };
  const returnToCurrentRegion = () => {
    setBrowseRegion(undefined);
    goToRegion();
  };
  const goToWorld = () => {
    onPreviewArea?.();
    setLocalOpen(false);
    setSelected(undefined);
    setShowWorld(true);
  };
  const browseToRegion = (index: number) => {
    setBrowseRegion(index);
    goToRegion();
    requestAnimationFrame(() => map.current?.focus({ preventScroll: true }));
  };
  const carriedArtifacts = runControls?.run.artifacts;
  const visibleArtifacts = carriedArtifacts?.length ? carriedArtifacts : isHellArtifact(gift) ? [gift] : undefined;
  const standaloneArtifacts = (runControls?.run.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION;
  // MAP BACK ARROW: shared area -> region -> world -> main menu chain.
  const mapBack = mapBackStep(showWorld || isDailyRun ? 'world' : localOpen ? 'area' : 'region');
  const withHud = (content: ReactNode, location?: string) => {
    if (!runControls || readOnly) return content;
    const vitals = runVitals(runControls.run, isHellArtifact(gift) ? gift : undefined);
    return (
      <div className="run-board relative flex h-full w-full flex-col overflow-hidden">
        <RunHud run={runControls.run} vitals={vitals} location={location}
          onMapBack={{ region: goToRegion, world: goToWorld, 'main-menu': () => setConfirmWorldExit(true) }[mapBack.to]}
          mapBackLabel={mapBack.label} mapSettings={mapHandoff}
          onAbandonDaily={runControls.run.rankedDaily ? () => runControls.onAction({ type: 'abandon' }) : undefined}
          onOpenCharacter={() => setSheet('deck')} onOpenProfile={() => setSheet('profile')} mapToolsRef={setMapToolbar} />
        <div className="run-map-content" inert={sheet !== undefined}>{content}</div>
        {confirmWorldExit && <WorldMapExitDialog onCancel={() => setConfirmWorldExit(false)} onExit={runControls.onMainMenu} />}
        {sheet && <BattleCharacterSheet run={runControls.run} allowRepack initialPage={sheet} runTomes={runTomesLeft(runControls.run)} runQuests={activeRunQuestlines(runControls.run)} runStats={runControls.run.stats} deck={runControls.run.deck}
          artifacts={visibleArtifacts} curioArtifacts={runCurioArtifacts(runControls.run)} pandoraArtifact={storyPandoraArtifact(runControls.run.pandoraEffect)} curses={activeRunCurses(runControls.run)} standaloneArtifacts={standaloneArtifacts} character={runControls.run.character}
          vitals={vitals}
          onAction={runControls.onAction} onClose={() => setSheet(undefined)} />}
      </div>
    );
  };
  if (isAdmin && practice) return <SandboxView atlasVisit={practice} onVisitCleared={() => {
    const key = practice.at + ':' + practice.option;
    setPracticed(previous => previous.has(key) ? previous : new Set(previous).add(key));
  }} onExit={() => setPractice(undefined)} />;
  if (vaultArrival && canTravel && active && site?.secretBoss === 'greed') return <GildedVaultArrival
    onEnter={() => onChoose(active.option)}
    onLeave={() => { setVaultArrival(false); setLocalOpen(false); setSelected(undefined); }} />;
  if (canBrowseAreas && localOpen && active && site && localBattles) return withHud(<LocalAreaMap paletteRegion={runControls && !readOnly ? dailyMapRegion(runControls.run) : undefined} site={site} battles={currentArea?.battles ?? localBattles}
    clearedThrough={lastWin} trail={history} restRoom={history?.restRoom} practiceCleared={practiceCleared} mapShops bonusShopRegion={runControls?.run.bonusShopRegion}
    mapToolbar={readOnly ? previewToolbar : mapToolbar}
    {...(selected && { branchSeed: { dailyKey: runControls && !exploring ? runControls.run.dailyKey : worldSeed, stop: selected.at,
      attempt: runControls && !exploring ? runControls.run.attempt : 0,
      version: history?.branchRules ?? (runControls && !exploring
        ? runControls.run.localMaps && (selected.at >= runStop || runControls.run.localRouteStops?.includes(selected.at))
          ? runControls.run.conquestVersion === undefined || runControls.run.conquestVersion < LOCAL_ROUTE_CONQUEST_VERSION
            ? LOCAL_ROUTE_CONQUEST_VERSION : runControls.run.conquestVersion
          : runControls.run.conquestVersion
        : mapVersion), rulesVersion: runControls && !exploring ? runControls.run.conquestVersion : mapVersion, shortTrials: runControls?.run.shortBattleTrials } })}
    mapHandoff={mapHandoff} branching={branching}
    {...(canTravel && branching && { onApproach: (approach: AreaApproach) => onChoose(active.option, approach) })}
    {...(canTravel && !branching && { passage: { label: 'Enter area', kind: 'enter', onProceed: () => {
      if (site.secretBoss === 'greed') setVaultArrival(true);
      else onChoose(active.option);
    } } })}
    heading={isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : locationDisplayName(site.name)}
    onBack={goToRegion}>
    {canTravel || currentArea ? null : canPractice ? <Button variant="menuPrimary" onClick={practiceAt}>Visit in practice</Button>
      : <small className="local-area-inspection">{lastWin !== undefined ? 'Story progress' : selected && selected.at < stop ? 'Already passed' : readOnly || exploring ? 'Map preview' : 'Not yet reachable'}</small>}
  </LocalAreaMap>, isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : locationDisplayName(site.name));
  return withHud(<section className="conquest-map map-fullbleed prelude-enter" aria-label={exploring ? theme.name + (canPreviewPractice ? ' practice map' : ' map preview') : region ? region + ' map' : 'Story map'}
    onPointerDownCapture={event => {
      if (active && event.target instanceof Element && !event.target.closest('.atlas-destination-popover, .atlas-destination, .atlas-inspectable, .atlas-settings-gear, dialog')) setSelected(undefined);
    }}
    onKeyDown={event => {
      if (event.key === 'Escape' && selected !== undefined && !(event.target instanceof Element && event.target.closest('dialog'))) {
        setSelected(undefined);
        selectedMarker.current?.focus({ preventScroll: true });
      }
    }}>
    {browseRegion !== undefined && !showWorld && <div className="atlas-ascent atlas-browse-back"><button type="button" onClick={goToWorld}>Back to world map</button></div>}
    {!runControls && !readOnly && isCampaign && <div className="atlas-ascent atlas-map-actions" hidden={showWorld}>
      <button ref={worldTrigger} type="button" aria-controls="full-world-atlas" onClick={() => {
        setSelected(undefined);
        setShowWorld(true);
      }}>World map</button>
    </div>}
    {!readOnly && !runControls && isCampaign && !showWorld && <AtlasSettings view={mapHandoff} />}
    {runControls && !readOnly && !exploring && !showWorld && <AtlasArtifacts legendaryTollOf={legendaryTollOfRun(runControls.run)} standalone={standaloneArtifacts} artifacts={visibleArtifacts} curio={runCurioArtifacts(runControls.run)} pandoraArtifact={storyPandoraArtifact(runControls.run.pandoraEffect)} />}
    {showWorld && <WorldAtlas current={regionIndexOf(runStop)} conquestVersion={mapVersion} showBack={!runControls}
      {...(!runControls && { controls: <AtlasSettings view={mapHandoff} /> })}
      {...(!readOnly && (runControls || isCampaign) && { onEnterCurrent: () => {
        returnToCurrentRegion();
        requestAnimationFrame(() => map.current?.focus({ preventScroll: true }));
      } })}
      {...(!readOnly && (isAdmin ? { onVisit: browseToRegion } : { onPreviewRegion: browseToRegion }))}
      onBack={() => {
      if (runControls && !readOnly) { setConfirmWorldExit(true); return; }
      setShowWorld(false);
      requestAnimationFrame(() => worldTrigger.current?.focus({ preventScroll: true }));
    }} />}
    <div className="conquest-map-scroll atlas-scrollbar-hidden" style={{ backgroundColor: theme.sea }} ref={map} tabIndex={showWorld ? -1 : 0} inert={showWorld} aria-hidden={showWorld || undefined} aria-label="Scrollable kingdom map">
      <div className="conquest-map-atlas">
        <AtlasInk seed={atlasSeed} links={links} regionIndex={regionIndex} />
        {!exploring && <WraithMapPin x={(currentMarker?.point.x ?? origin.x) / ATLAS_WIDTH * 100}
          y={(currentMarker?.point.y ?? origin.y) / ATLAS_HEIGHT * 100}
          label={currentMarker ? locationDisplayName(currentMarker.location.name) : (firstStop === 1 ? 'The Crossing' : 'Into the region')}/>}
        {isCampaign && !isSummit && <div className="atlas-regional-note" style={position({x: 421, y: 44})}><strong>{theme.name}</strong><small>{theme.landmark}</small></div>}
        {isSummit && <div className="atlas-city atlas-gateway" style={position(summitGate)}>
          <AtlasLandmark mark="crossing" /><strong>Gate to Purgatory</strong><small>World Summit</small>
        </div>}
        {rows.map(row => row.nodes.map(({ node, option, location, point, mark }) => {
          const name = isSummit && node.site?.kind === 'capital' ? PURGATORY_ARENA_TITLE : locationDisplayName(location.name);
          // Once the villain has entered a stop on this row, the row's other towns are no longer open.
          const passedBy = currentLocation?.stop === row.at && currentLocation.option !== option;
          const available = !node.site?.secretLocked && !exploring && row.at === stop && !passedBy;
          const inspected = selected?.at === row.at && selected.option === option;
          return <button type="button" key={row.at + ':' + option}
            className={available ? 'atlas-destination' : 'atlas-city atlas-inspectable'}
            data-state={available ? 'open' : row.at < stop || passedBy ? 'past' : 'future'}
            aria-label={name} aria-expanded={inspected} aria-pressed={inspected}
            ref={available && option === 0 ? activeMarker : undefined} style={position(point)}
            onClick={event => {
              selectedMarker.current = event.currentTarget;
              positionPopover(event.currentTarget);
              setSelected(current => current?.at === row.at && current.option === option ? undefined : {at: row.at, option});
            }}>
            <AtlasLandmark mark={mark} /><strong>{name}</strong>
            {typeLabel(node) && <small className="region-boss-label"><MapVisitIcon kind="boss" />{typeLabel(node)}</small>}
          </button>;
        }))}
        <div className="atlas-origin" style={position(origin)}>
          <AtlasLandmark mark="crossing"/><strong>{firstStop === 1 ? 'The Crossing' : 'Into the region'}</strong>
          {firstStop === 1 && <small>A Sin rises here</small>}
        </div>
      </div>
    </div>
    {active && popover && <div className="atlas-destination-popover fantasy-float" role="group" aria-label="Destination details"
      data-side={popover.side}
      style={popoverStyle}>
      <div className="atlas-popover-content">
        <button type="button" className="atlas-popover-close" aria-label="Dismiss destination details" onClick={() => {
          setSelected(undefined);
          selectedMarker.current?.focus({ preventScroll: true });
        }}>×</button>
        {locationArt && <ProgressiveImg className="atlas-popover-art" src={locationArt} alt="" />}
        <span className="atlas-popover-kind">{typeLabel(active.node) ?? 'Battle route'}</span>
        <strong>{isSummit && active.node.site?.kind === 'capital' ? PURGATORY_ARENA_TITLE : locationDisplayName(active.location.name)}</strong>
        <p>{isSummit && active.node.site?.kind === 'capital' ? PURGATORY_ARENA_LORE : active.location.flavour}</p>
        {localBattles && <small>{localBattles.length} {localBattles.length === 1 ? 'battle' : 'battles'} · {visits} {visits === 1 ? 'stop' : 'stops'}</small>}
        {lockedSecret && !canPractice ? null : site && !canBrowseAreas ? <span className="atlas-location-state">Area maps are only available in your current region.</span> : site ? <Button variant="menuPrimary" data-own-sound onClick={() => {
          // Entering an area plays the same cue as starting a new run.
          if (returnToLiveArea) { returnToLiveArea(); return; }
          playSound('conquestStart', 1, .7);
          returnScroll.current = map.current?.scrollTop;
          onPreviewArea?.({ name: isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : locationDisplayName(site.name), back: goToRegion });
          setLocalOpen(true);
        }}>{returnToLiveArea ? 'Return to current area' : 'Open area map'}</Button>
          : canTravel ? <Button variant="menuPrimary" onClick={() => onChoose(active.option)}>Travel here</Button>
          : canPractice ? <Button variant="menuPrimary" onClick={practiceAt}>Visit in practice</Button>
          : <span className="atlas-location-state">{selected && selected.at < stop ? 'Already passed' : 'Not yet reachable'}</span>}
      </div>
    </div>}
  </section>, showWorld ? 'World map' : theme.name);
}

/** The next pair opens only after the current region is conquered. */
export function RegionCrossroads({ stop, conquered, campaign, summary, onChoose }: {
  stop: number; conquered: string; campaign?: boolean | ConquestVersion; onChoose: (option: RegionChoice) => void;
  /** The run so far, shown under the Conquered banner: "12 waves · 30 foes defeated · 2,880 points". */
  summary?: readonly string[];
}) {
  const [selected, setSelected] = useState<RegionChoice>();
  const index = regionIndexOf(stop);
  const choices = regionChoices(index, campaign);
  return <section className="conquest-map region-crossroads prelude-enter" aria-label="Choose the next region">
    <header>
      <p>{conquered} conquered</p>
      <h1>Choose the next region</h1>
      {summary && summary.length > 0 && <p className="region-conquered-summary">{summary.join(' · ')}</p>}
    </header>
    <div className="conquest-map-scroll region-crossroads-scroll" tabIndex={0}>
      <div className="region-choices">
        {choices.map((option, i) => {
          const choice = i === 0 ? 0 : 1;
          const road = (name: string) => name.toLowerCase().replace(/[\u2019']/g, '').trim() === 'kings road';
          const isKingsRoad = road(option.name) || road(option.map);
          const image = isKingsRoad ? kingsRoadArt : MAP_IMAGES[mapIndexOf(option.map)] ?? waysideRoadArt;
          return <button type="button" className="region-choice" key={option.name} aria-pressed={selected === choice} onClick={() => setSelected(choice)}>
            <ProgressiveImg src={image} alt="" onError={event => {
              if (!event.currentTarget.src.endsWith(waysideRoadArt)) event.currentTarget.src = waysideRoadArt;
            }} />
            <span><small>{campaign ? ATLAS_REGIONS[index]?.name : 'Region ' + (index + 1)}</small><strong>{option.name}</strong><small>{campaign ? ATLAS_REGIONS[index]?.angel : option.map}</small></span>
          </button>;
        })}
        <svg viewBox="0 0 600 80" preserveAspectRatio="none" className="region-route-lines" aria-hidden="true">
          <path d="M150 0Q150 45 300 75M450 0Q450 45 300 75" />
        </svg>
        <div className="region-conquered"><CitySeal citadel /><span>{conquered}</span><small>Conquered</small></div>
      </div>
    </div>
    <footer>
      <span>{selected === undefined ? 'Two regions are now open' : choices[selected].name}</span>
      <Button variant="menuPrimary" disabled={selected === undefined} onClick={() => selected !== undefined && onChoose(selected)}>Travel to region</Button>
    </footer>
  </section>;
}

/** One seeded meeting per run. The artifact leaves Hell with the player if chosen. */
export function ConquestPrelude({ seed, options, worldSeed, atlasOptions, runControls, onChoose }: {
  seed: string; options: readonly Stop[]; worldSeed?: string; atlasOptions?: (stop: number) => readonly Stop[];
  runControls?: AtlasRunControls | undefined;
  onChoose: (option: number, artifact?: HellArtifactId, approach?: AreaApproach, rerolled?: boolean) => void;
}) {
  const saveKey = 'villain-arc:conquest-gift:' + seed;
  const rerollKey = saveKey + ':reroll';
  const scope = useMapExpansionScope();
  const [accepted, setAccepted] = useState<HellArtifactId | 'accepted' | undefined>(() => {
    const carried = readMapHandoff(scope)?.artifact;
    if (carried) return carried;
    try {
      const saved = sessionStorage.getItem(saveKey);
      return isHellArtifact(saved) || saved === 'accepted' ? saved : undefined;
    } catch { return undefined; }
  });
  const [selected, setSelected] = useState<HellArtifactId>();
  // Remember the one reroll for this visit so a reload shows the same (rerolled) gifts.
  const [rerolled, setRerolled] = useState(() => { try { return sessionStorage.getItem(rerollKey) === '1'; } catch { return false; } });
  const run = runControls?.run;
  const themed = run && (run.conquestVersion ?? 0) >= HELL_GIFTS_CONQUEST_VERSION;
  const sceneSeed = themed ? hellGiftSeed(run) : seed;
  const host = HOSTS.find(entry => entry.id === (themed ? runHellGiftHost(run, rerolled) : pickHellHost(sceneSeed)))!;
  useSinOpeningAmbience(host.id, !accepted);
  const standalone = (run?.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION;
  const offers = themed
    ? runHellGiftOffers(run, rerolled)
    : HELL_ARTIFACTS;
  if (accepted && (accepted === 'accepted' || offers.some(offer => offer.id === accepted))) return <ConquestMap gift={accepted} runControls={runControls} options={options} {...(run && { stop: run.stop })} {...(worldSeed && {worldSeed})} {...(atlasOptions && {atlasOptions})}
    onChoose={(option, approach) => onChoose(option, isHellArtifact(accepted) ? accepted : undefined, approach, themed && rerolled)} />;
  return <HellGiftScene host={host} sceneSeed={sceneSeed} offers={offers} themed={Boolean(themed)}
    standalone={standalone} selected={selected} onSelect={setSelected}
    legendaryTollOf={run && legendaryTollOfRun(run)}
    {...(themed && { rerollUsed: rerolled, onReroll: () => {
      try { sessionStorage.setItem(rerollKey, '1'); } catch { /* storage is optional */ }
      setSelected(undefined);
      setRerolled(true);
    } })}
    onAccept={id => {
      try { sessionStorage.setItem(saveKey, id); } catch { /* storage is optional */ }
      setAccepted(id);
    }} />;
}
