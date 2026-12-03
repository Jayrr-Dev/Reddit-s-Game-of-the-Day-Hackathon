import { LEGENDARY_GIFT_DRAW_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { CRIMSON_BLEED_CONQUEST_VERSION, GREED_REWARDS_CONQUEST_VERSION, HELL_DOUBLE_POOL_CONQUEST_VERSION, HELL_GIFTS_CONQUEST_VERSION, HELL_RELICS_CONQUEST_VERSION, LOCAL_ROUTE_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, type ConquestVersion } from '../../../shared/game/conquestAreas';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { hashSeed, nextFloat } from '../../../shared/game/rng';
import { buildAreaBattles, conquestStops, hasAreaApproaches, CONQUEST_VERSION, type AreaApproach, GRANDANGEL_BOSSES, PURGATORY_ARENA_LORE, PURGATORY_ARENA_TITLE } from '../../../shared/game/conquestAreas';
import { areaTrailKey, currentAreaTrail } from '../../../shared/game/run';
import { areaVisitCount } from '../../../shared/game/areaMap';
import { STOPS_PER_REGION } from '../../../shared/game/rules';
import { regionChoices, type RegionChoice } from '../../../shared/game/regionRoutes';
import { regionIndexOf, routeOptions, type Stop } from '../../../shared/game/kingdom';
import { routeLocation } from './routeLocation';
import { STOP_COPY } from '../../content/lore';
import { useAtlasAmbience } from '../../lib/mapAudio';
import { useSinOpeningAmbience } from '../../lib/sinOpeningAmbience';
import { MAP_IMAGES, MAP_NAMES } from './combat/Backdrop';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { Button } from '../ui/Button';
import { WorldMapExitDialog } from './WorldMapExitDialog';
import { AtlasArtifacts } from './AtlasArtifacts';
import { HellGiftOffers } from './HellGiftOffers';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import { SpeechBubble } from '../ui/SpeechBubble';
import { SPEECH_EXIT_MS, TypedSpeechText, typedSpeechDuration } from '../ui/TypedSpeechText';
import { HELL_ARTIFACTS, hellGiftOffers, hellGiftSeed, isHellArtifact, pickHellHost, type HellArtifactId } from '../../../shared/game/hellArtifacts';
import { HELL_HOSTS as HOSTS, openingLairPlate } from '../../content/sinScenes';
import { hellOpeningFollowUp, hellOpeningImpatientLine, hellOpeningLine } from '../../../shared/game/sinOpeningDialogue';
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
import { SinLairMotion } from './SinLairMotion';
import { SinRoomArt } from './SinRoomArt';
import './conquestPrelude.css';
import { WraithMapPin } from './WraithMapPin';
import { RunHud } from './RunHud';
import { BattleCharacterSheet } from './BattleCharacterSheet';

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
  onChoose: (option: number, approach?: AreaApproach) => void;
}) {
  const isAdmin = useIsAdmin();
  const scope = useMapExpansionScope();
  const [opened] = useState(() => readOnly ? undefined : readMapHandoff(scope));
  const [browseRegion, setBrowseRegion] = useState(opened?.browseRegion);
  const [practice, setPractice] = useState<AtlasTrainingVisit & { at: number; option: number }>();
  const [practiced, setPracticed] = useState<ReadonlySet<string>>(() => new Set());
  const viewRegion = previewRegion ?? browseRegion;
  const exploring = viewRegion !== undefined;
  const stop = exploring ? viewRegion * STOPS_PER_REGION + 1 : runStop;
  const viewRoute = exploring ? undefined : route;
  const options = exploring ? conquestStops(worldSeed, stop, viewRoute) : runOptions;
  const map = useRef<HTMLDivElement>(null);
  const returnScroll = useRef<number | undefined>(undefined);
  const [localOpen, setLocalOpen] = useState(opened?.local === true);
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
  const [selected, setSelected] = useState(opened?.selected);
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
      (isCampaign ? conquestStops(worldSeed, at, viewRoute) : routeOptions(worldSeed, at));
    const mainOptions = nodes.filter(entry => entry.site?.kind !== 'secret').length;
    return {
      at,
      nodes: nodes.flatMap((node, option) => {
        const secret = node.site?.kind === 'secret';
        if (secret && at !== stop && (currentSecret || index !== 2)) return [];
        const [jitter] = nextFloat(hashSeed(atlasSeed + ':marker:' + index + ':' + option));
        const center = secret ? 395 : mainOptions === 1 ? 418 : 238 + 302 * option / (mainOptions - 1);
        const location = locationOf(node, at, option);
        return [{ node, option, location,
          point: { x: center + (jitter - .5) * 43 + index * 6, y: secret ? 764 - index * 144 : isSummit && node.site?.kind === 'capital' ? 73 : 710 - index * 144 },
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
    const wave = buildAreaBattles(site, worldSeed, selected.at, selected.option, runControls?.run.conquestVersion).at(-1)?.waves.at(-1);
    if (!wave) return;
    setPractice({ at: selected.at, option: selected.option, name: isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : site.name,
      map: site.map, heroes: wave.heroIds, bossArena: site.kind === 'capital' || site.kind === 'dragon' });
  };
  const arena = active?.node.site?.secretBoss ? secretBossArenaOf(active.node.site.secretBoss)
    : active?.node.site?.kind === 'capital' ? bossArenaOf(active.node.heroIds) : undefined;
  const terrainName = active?.node.site?.map ?? active?.location.name;
  const locationArt = arena?.image ?? MAP_IMAGES[MAP_NAMES.findIndex(name => name === terrainName)];
  const site = active?.node.site;
  useAtlasAmbience(showWorld ? 'River Bridge' : ATLAS_AMBIENCE_SCENES[regionIndex] ?? 'Village Green',
    !practice && !vaultArrival && !(canBrowseAreas && localOpen && site && selected));
  const localBattles = canBrowseAreas && site && selected ? buildAreaBattles(site, worldSeed, selected.at, selected.option,
    exploring ? MAP_VISITS_CONQUEST_VERSION : runControls?.run.conquestVersion ?? MAP_VISITS_CONQUEST_VERSION) : undefined;
  const currentArea = currentLocation?.stop === selected?.at && currentLocation?.option === selected?.option
    && runControls?.run.area?.site.name === site?.name ? runControls?.run.area : undefined;
  const history = selected && !exploring && runControls
    ? currentArea ? currentAreaTrail(runControls.run) : runControls.run.areaTrails?.[areaTrailKey(selected.at, selected.option)]
    : undefined;
  const lastWin = history?.exited ? history.battle : history ? runControls?.run.goldVictories
    .filter(win => win.stop === selected?.at).at(-1)?.battle : undefined;
  const practiceCleared = !!selected && practiced.has(selected.at + ':' + selected.option);
  const branching = !!site && hasAreaApproaches(site) && (runControls?.run.conquestVersion ?? CONQUEST_VERSION) >= 3;
  const visits = site && localBattles?.reduce((total, battle) => total + areaVisitCount(site, battle), 0);
  const typeLabel = (node: Stop) => node.site?.kind === 'capital'
    ? regionIndex >= GRANDANGEL_BOSSES.length ? 'Final Boss' : 'Region Boss'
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
  const withHud = (content: ReactNode, location?: string) => !runControls || readOnly ? content : (
    <div className="run-board relative flex h-full w-full flex-col overflow-hidden">
      <RunHud run={runControls.run} location={location} onMainMenu={runControls.onMainMenu}
        onMapBack={showWorld ? () => setConfirmWorldExit(true) : localOpen ? goToRegion : goToWorld}
        mapBackLabel={showWorld ? 'Back to main menu' : localOpen ? 'Back to region' : 'Back to world map'}
        onOpenCharacter={() => setSheet('deck')} onOpenProfile={() => setSheet('profile')}
        onOpenWorldMap={goToWorld} onOpenRegionMap={returnToCurrentRegion} mapToolsRef={setMapToolbar} />
      <div className="run-map-content" inert={sheet !== undefined}>{content}</div>
      {confirmWorldExit && <WorldMapExitDialog onCancel={() => setConfirmWorldExit(false)} onExit={runControls.onMainMenu} />}
      {sheet && <BattleCharacterSheet initialPage={sheet} runStats={runControls.run.stats} deck={runControls.run.deck}
        artifacts={visibleArtifacts} standaloneArtifacts={standaloneArtifacts} character={runControls.run.character}
        vitals={{ hp: runControls.run.hp, maxHp: runControls.run.maxHp }}
        onAction={runControls.onAction} onClose={() => setSheet(undefined)} />}
    </div>
  );
  if (isAdmin && practice) return <SandboxView atlasVisit={practice} onVisitCleared={() => {
    const key = practice.at + ':' + practice.option;
    setPracticed(previous => previous.has(key) ? previous : new Set(previous).add(key));
  }} onExit={() => setPractice(undefined)} />;
  if (vaultArrival && canTravel && active && site?.secretBoss === 'greed') return <GildedVaultArrival
    onEnter={() => onChoose(active.option)}
    onLeave={() => { setVaultArrival(false); setLocalOpen(false); setSelected(undefined); }} />;
  if (canBrowseAreas && localOpen && active && site && localBattles) return withHud(<LocalAreaMap site={site} battles={currentArea?.battles ?? localBattles}
    clearedThrough={lastWin} trail={history} restRoom={history?.restRoom} practiceCleared={practiceCleared} mapShops bonusShopRegion={runControls?.run.bonusShopRegion}
    mapToolbar={readOnly ? previewToolbar : mapToolbar}
    {...(selected && { branchSeed: { dailyKey: runControls && !exploring ? runControls.run.dailyKey : worldSeed, stop: selected.at,
      attempt: runControls && !exploring ? runControls.run.attempt : 0,
      version: history?.branchRules ?? (runControls && !exploring
        ? runControls.run.localMaps && (selected.at >= runStop || runControls.run.localRouteStops?.includes(selected.at))
          ? runControls.run.conquestVersion === undefined || runControls.run.conquestVersion < LOCAL_ROUTE_CONQUEST_VERSION
            ? LOCAL_ROUTE_CONQUEST_VERSION : runControls.run.conquestVersion
          : runControls.run.conquestVersion
        : MAP_VISITS_CONQUEST_VERSION) } })}
    mapHandoff={mapHandoff} branching={branching}
    {...(canTravel && branching && { onApproach: (approach: AreaApproach) => onChoose(active.option, approach) })}
    {...(canTravel && !branching && { passage: { label: 'Enter area', kind: 'enter', onProceed: () => {
      if (site.secretBoss === 'greed') setVaultArrival(true);
      else onChoose(active.option);
    } } })}
    heading={isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : site.name}
    onBack={goToRegion}>
    {canTravel ? null : canPractice ? <Button variant="menuPrimary" onClick={practiceAt}>Visit in practice</Button>
      : <small className="local-area-inspection">{lastWin !== undefined ? 'Story progress' : selected && selected.at < stop ? 'Already passed' : readOnly || exploring ? 'Map preview' : 'Not yet reachable'}</small>}
  </LocalAreaMap>, isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : site.name);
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
    {!readOnly && (isCampaign || runControls) && !showWorld && <AtlasSettings view={mapHandoff} />}
    {runControls && !readOnly && !exploring && !showWorld && <AtlasArtifacts legendaryDrawTrade={(runControls.run.conquestVersion ?? 0) >= LEGENDARY_GIFT_DRAW_CONQUEST_VERSION} standalone={standaloneArtifacts} artifacts={visibleArtifacts} />}
    {showWorld && <WorldAtlas current={regionIndexOf(runStop)} showBack={!runControls}
      controls={<AtlasSettings view={mapHandoff} />}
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
          label={currentMarker?.location.name ?? (firstStop === 1 ? 'The Crossing' : 'Into the region')}/>}
        {isCampaign && !isSummit && <div className="atlas-regional-note" style={position({x: 421, y: 44})}><strong>{theme.name}</strong><small>{theme.landmark}</small></div>}
        {isSummit && <div className="atlas-city atlas-gateway" style={position(summitGate)}>
          <AtlasLandmark mark="crossing" /><strong>Gate to Purgatory</strong><small>World Summit</small>
        </div>}
        {rows.map(row => row.nodes.map(({ node, option, location, point, mark }) => {
          const name = isSummit && node.site?.kind === 'capital' ? PURGATORY_ARENA_TITLE : location.name;
          const available = !node.site?.secretLocked && !exploring && row.at === stop;
          const inspected = selected?.at === row.at && selected.option === option;
          return <button type="button" key={row.at + ':' + option}
            className={available ? 'atlas-destination' : 'atlas-city atlas-inspectable'}
            data-state={available ? 'open' : row.at < stop ? 'past' : 'future'}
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
        <strong>{isSummit && active.node.site?.kind === 'capital' ? PURGATORY_ARENA_TITLE : active.location.name}</strong>
        <p>{isSummit && active.node.site?.kind === 'capital' ? PURGATORY_ARENA_LORE : active.location.flavour}</p>
        {localBattles && <small>{localBattles.length} {localBattles.length === 1 ? 'battle' : 'battles'} · {visits} {visits === 1 ? 'stop' : 'stops'}</small>}
        {lockedSecret && !canPractice ? null : site && !canBrowseAreas ? <span className="atlas-location-state">Area maps are only available in your current region.</span> : site ? <Button variant="menuPrimary" onClick={() => {
          returnScroll.current = map.current?.scrollTop;
          onPreviewArea?.({ name: isSummit && site.kind === 'capital' ? PURGATORY_ARENA_TITLE : site.name, back: goToRegion });
          setLocalOpen(true);
        }}>Open area map</Button>
          : canTravel ? <Button variant="menuPrimary" onClick={() => onChoose(active.option)}>Travel here</Button>
          : canPractice ? <Button variant="menuPrimary" onClick={practiceAt}>Visit in practice</Button>
          : <span className="atlas-location-state">{selected && selected.at < stop ? 'Already passed' : 'Not yet reachable'}</span>}
      </div>
    </div>}
  </section>, showWorld ? 'World map' : theme.name);
}

/** The next pair opens only after the current region is conquered. */
export function RegionCrossroads({ stop, conquered, campaign, onChoose }: {
  stop: number; conquered: string; campaign?: boolean | ConquestVersion; onChoose: (option: RegionChoice) => void;
}) {
  const [selected, setSelected] = useState<RegionChoice>();
  const index = regionIndexOf(stop);
  const choices = regionChoices(index, campaign);
  return <section className="conquest-map region-crossroads prelude-enter" aria-label="Choose the next region">
    <header>
      <p>{conquered} conquered</p>
      <h1>Choose the next region</h1>
    </header>
    <div className="conquest-map-scroll region-crossroads-scroll" tabIndex={0}>
      <div className="region-choices">
        {choices.map((option, i) => {
          const choice = i === 0 ? 0 : 1;
          const image = MAP_IMAGES[MAP_NAMES.findIndex(name => name === option.map)];
          return <button type="button" className="region-choice" key={option.name} aria-pressed={selected === choice} onClick={() => setSelected(choice)}>
            {image && <ProgressiveImg src={image} alt="" />}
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
  onChoose: (option: number, artifact?: HellArtifactId, approach?: AreaApproach) => void;
}) {
  const saveKey = 'villain-arc:conquest-gift:' + seed;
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
  const run = runControls?.run;
  const themed = run && (run.conquestVersion ?? 0) >= HELL_GIFTS_CONQUEST_VERSION;
  const sceneSeed = themed ? hellGiftSeed(run) : seed;
  const host = HOSTS.find(entry => entry.id === pickHellHost(sceneSeed))!;
  useSinOpeningAmbience(host.id, !accepted);
  const expandedGreed = (run?.conquestVersion ?? 0) >= GREED_REWARDS_CONQUEST_VERSION;
  const standalone = (run?.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION;
  const openingLine = hellOpeningLine(host.id, sceneSeed, host.line, standalone);
  const offers = themed
    ? hellGiftOffers(sceneSeed, run.character.inventory.map(item => item.id), run.deck, expandedGreed, standalone, (run.conquestVersion ?? 0) >= HELL_DOUBLE_POOL_CONQUEST_VERSION, (run.conquestVersion ?? 0) >= CRIMSON_BLEED_CONQUEST_VERSION, (run.conquestVersion ?? 0) >= 21)
    : HELL_ARTIFACTS;
  const chosen = offers.find(offer => offer.id === selected);
  const showingLair = !accepted || (accepted !== 'accepted' && !offers.some(offer => offer.id === accepted));
  const sceneKey = host.id + ':' + sceneSeed;
  const followUpLine = hellOpeningFollowUp(host.id);
  const [linger, setLinger] = useState<{ scene: string; beat: 0 | 1 | 2; leaving?: boolean }>();
  useEffect(() => {
    if (!showingLair) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const exitMs = reducedMotion ? 0 : SPEECH_EXIT_MS;
    const quietMs = 7_000;
    const readableMs = (line: string) => (reducedMotion ? 0 : typedSpeechDuration(line))
      + 26_000 + Math.max(0, line.length - 65) * 76;
    const firstFadeAt = readableMs(openingLine);
    const loreAt = firstFadeAt + exitMs + quietMs;
    const loreFadeAt = loreAt + readableMs(followUpLine);
    const transitions = [[firstFadeAt, 0, 1], [loreFadeAt, 1, 2]] as const;
    const timers = transitions.flatMap(([at, previous, next]) => [
      window.setTimeout(() => setLinger({ scene: sceneKey, beat: previous, leaving: true }), at),
      window.setTimeout(() => setLinger({ scene: sceneKey, beat: next }), at + exitMs + quietMs),
    ]);
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [sceneKey, showingLair, openingLine, followUpLine]);
  const leavingSpeech = linger?.scene === sceneKey && linger.leaving;
  const visibleSpeech = linger?.scene !== sceneKey || linger.beat === 0 ? openingLine : linger.beat === 1
    ? followUpLine
    : hellOpeningImpatientLine(host.id, sceneSeed);
  if (accepted && (accepted === 'accepted' || offers.some(offer => offer.id === accepted))) return <ConquestMap gift={accepted} runControls={runControls} options={options} {...(worldSeed && {worldSeed})} {...(atlasOptions && {atlasOptions})}
    onChoose={(option, approach) => onChoose(option, isHellArtifact(accepted) ? accepted : undefined, approach)} />;
  return <section className="sin-prelude prelude-enter" aria-label="A meeting before revival"
    data-label-side="right" data-source-side={host.side} style={{ '--sin-lair': 'url("' + host.backdrop + '")', '--sin-focus': host.focus } as CSSProperties}>
    <div className="sin-prelude-content">
      {openingLairPlate(host.id)
        ? <div className="sin-opening-layer"><SinRoomArt sin={host.id} opening openingVoiceSide="left" openingLine={visibleSpeech} openingLeaving={leavingSpeech} /></div>
        : <SinLairMotion host={host.name} art={host.backdrop} />}
      <div className="sin-lair-art" aria-hidden="true" />
      <div className="sin-host-voice">
        <header className="sin-host-name"><h1>{host.name}</h1><p>{host.lair}</p></header>
        {!openingLairPlate(host.id) && <SpeechBubble className="sin-line sin-speech-desktop" tail="left" data-speech-leaving={leavingSpeech || undefined} aria-hidden={leavingSpeech || undefined}><TypedSpeechText key={visibleSpeech} text={visibleSpeech} /></SpeechBubble>}
      </div>
      {!openingLairPlate(host.id) && <SpeechBubble className="sin-speech-mobile" tail="right" data-speech-leaving={leavingSpeech || undefined} aria-hidden={leavingSpeech || undefined}><TypedSpeechText key={visibleSpeech} text={visibleSpeech} /></SpeechBubble>}
      <div className="sin-artifacts">
        <header><h2>Artifacts from Hell</h2><p>Take one in to the world</p></header>
        <HellGiftOffers legendaryDrawTrade={(run?.conquestVersion ?? 0) >= LEGENDARY_GIFT_DRAW_CONQUEST_VERSION} offers={offers} themed={Boolean(themed)} standalone={standalone} selected={selected} onSelect={setSelected} />
        <Button className="sin-artifact-action" variant="menuPrimary" disabled={!chosen} onClick={() => {
          if (!chosen) return;
          try { sessionStorage.setItem(saveKey, chosen.id); } catch { /* storage is optional */ }
          setAccepted(chosen.id);
        }}>{standalone && chosen && hellCurseRule(chosen.id) ? 'Bring curse' : standalone && chosen && ('cards' in chosen || 'card' in chosen) ? 'Bring card' : 'Bring artifact'}</Button>
      </div>
    </div>
  </section>;
}
