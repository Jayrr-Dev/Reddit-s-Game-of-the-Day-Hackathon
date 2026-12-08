// ===================================================================
// INTRO VIEW
// The title screen, laid out like a mobile game's main menu and sized
// to the 512 px inline post (top to bottom):
//   KeyArt + logo   the scene fills the top, the logo sits over it
//   Badges          date top left; streak and
//                   today's best top right (kept off the menu so
//                   they never cover the ranked note on a narrow post)
//   Menu            wide action buttons with separate utility icons
//   Ranked note     whether the next run counts
// The rules and the leaderboard open as sheets over the menu.
// ===================================================================

import { dailyModeName, rankedDailyModeName, rankedDailyOn, storyModeName } from '../../../shared/game/features';
import { FullScreenButton } from './FullScreenButton';
import { expandForPlay } from '../../lib/expandOnPlay';
import { lazy, Suspense, useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { getVolume, playDoorFor, subscribeVolume } from '../../lib/gameAudio';
import { TITLE_AMBIENCE, useMapAudio } from '../../lib/mapAudio';
import { GAME_TITLE } from '../../../shared/constants/game';
import { formatDailyKey, getDailyKey } from '../../../shared/utils/dailyKey';
import type { InitResponse, LeaderboardEntry } from '../../../shared/types/api';
import {
  LOGO_SUBTITLE,
} from '../../content/lore';
import titleWordmark from '../../assets/ui/villain-run-lord-of-sin.webp';
import fireWordmark from '../../assets/ui/lord-of-sin-fire.webp';
import './introWordmark.css';
import { CombatRulesSlides } from './CombatRulesSlides';
import { LeaderboardTabs } from './LeaderboardTabs';
import { Button } from '../ui/Button';
import { Glyph, type GlyphName } from '../ui/Glyph';
import { Tooltip } from '../ui/Tooltip';
import { KeyArt } from './menu/KeyArt';
import { CAST_ASPECT, HOOD_SHARE, LOGO_MAX_SHARE, LOGO_SHARE, TitleCast } from './menu/TitleCast';
import { useMenuOverlap } from '../../hooks/useMenuOverlap';
import { SceneEmbers } from './menu/SceneEmbers';
import { useGameSettings } from '../../hooks/useGameSettings';
import { SettingsDialog } from './menu/SettingsDialog';
import { MenuPanel } from './menu/MenuPanel';
import { ProfileView } from './ProfileView';
import { GoldCoins } from './profileParts';
import { apiClient } from '../../lib/apiClient';
import { progressionFromWins } from '../../../shared/game/character';
import type { RingProgress } from '../../../shared/game/character';
import { preloadMetatronBackdrop } from './menu/metatronBackdrop';
import { useIsAdmin } from '../../lib/adminRole';

const FirstFight = lazy(() => import('./FirstFight').then(module => ({ default: module.FirstFight })));
const loadMetatronShop = () => import('./menu/MetatronShop');
const warmMetatronShop = () => { void preloadMetatronBackdrop(); void loadMetatronShop().catch(() => {}); };
const MetatronShop = lazy(() => loadMetatronShop().then(module => ({ default: module.MetatronShop })));
const DevPanel = lazy(() => import('./menu/DevPanel').then(module => ({ default: module.DevPanel })));

// --- TYPES ---
export type IntroViewProps = {
  onEnterPlayerView?: () => void;
  onExitPlayerView?: (openDev?: boolean) => void;
  openDevOnReturn?: boolean;
  onDevClosed?: () => void;
  profileRings?: RingProgress | undefined;
  data: InitResponse;
  entries: LeaderboardEntry[];
  dailyRunEntries: LeaderboardEntry[];
  canResume: boolean;
  isStarting: boolean;
  conquestEnabled: boolean;
  publicStoryEnabled: boolean;
  onConquestChange: (enabled: boolean) => void;
  endlessRun: boolean;
  onEndlessRunChange: (enabled: boolean) => void;
  onStart: () => void;
  onEndless?: () => void;
  /** Ranked Daily Run button (above Story Mode); absent when the mode is off or the player is signed out. */
  rankedDaily?: { played: boolean; onOpen: () => void };
  /** The run in the Story slot is today's ranked Daily Run. */
  resumingRankedDaily?: boolean;
  /** Opens the target-dummy practice fight (testing aid). */
  onPractice: () => void;
};

// --- CONSTANTS ---
/** Shows the Illusion Training practice button (a testing aid; turn off for launch if wanted). */
const SHOW_PRACTICE = true;

/** Which sheet (if any) covers the menu. */
type Sheet = 'profile' | 'none' | 'tutorial' | 'rules' | 'board' | 'shop' | 'dev';

/**
 * HOME BADGE TOOLTIPS: what each corner counter means, in plain words,
 * shown on hover (or a long press on a phone).
 */
const STAT_BADGE_INFO = {
  streak: {
    title: 'Streak',
    description: 'Days in a row you have cleared an ' + dailyModeName() + ' wave or finished a Story run. Play tomorrow to keep it going.',
  },
  todaysBest: {
    title: "Today's best",
    description: 'Your best score today. You score for every wave cleared, hero slain and region conquered.',
  },
} as const satisfies Record<string, { title: string; description: string }>;

// --- HELPERS ---
/** Explains whether the next run counts for the leaderboard; null hides the note. */
const rankedNote = (data: InitResponse, canResume: boolean): string | null => {
  if (!data.username) return 'Log in to put your run on the board.';
  if (canResume)
    return 'Pick up where you left off.';
  if (data.localPreview) return 'Local preview. Runs are unranked.';
  if (rankedDailyOn()) return data.hasStartedRankedRun ? 'Replays are practice. Your first run today is on the board.' : 'Only your first ' + rankedDailyModeName() + ' today is ranked.';
  return data.hasStartedRankedRun
    ? null
    : 'Your first run today is ranked. Make it count.';
};

// --- SUBCOMPONENTS ---
/** A round stat badge: an icon with a number, explained on hover. */
const StatBadge = ({
  glyph,
  value,
  info,
}: {
  glyph: GlyphName;
  value: string | number;
  info: { title: string; description: string };
}) => (
  <Tooltip content={info}>
    <div
      aria-label={`${info.title}: ${value}`}
      className="flex items-center gap-1 rounded-full bg-surface-sunken/85 py-1 pl-1.5 pr-2.5 text-xs font-bold text-ink ring-1 ring-accent/50"
    >
      <Glyph name={glyph} className="size-4 text-accent" />
      {value}
    </div>
  </Tooltip>
);

/** The transparent wordmark is decorative; keep the name and subtitle as real text for assistive tech. */
const Logo = () => (
  <div className="intro-wordmark">
    <h1><span className="sr-only">{GAME_TITLE}</span><img data-title-wordmark src={titleWordmark} alt="" fetchPriority="high" /></h1>
    <p className="intro-wordmark-subtitle"><span className="sr-only">{LOGO_SUBTITLE}</span><img src={fireWordmark} alt="" />
      {/* FIERY SHIMMER: a heat glint masked to the letters (see introWordmark.css) */}
      <span className="intro-wordmark-shimmer" aria-hidden="true" style={{ '--wordmark': `url(${fireWordmark})` } as CSSProperties} /></p>
    <span className="intro-wordmark-embers" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></span>
  </div>
);

/**
 * The logo and the cast framed as one block (TITLE STAGE). The block keeps a
 * fixed shape and scales as a unit to the space between the top of the
 * screen and the menu, so the villain's hood sits just under "Lord of Sin"
 * and the line-up's feet just above the buttons on every screen size. The
 * logo keeps its bottom on that hood line but grows into any free sky
 * above, up to the width that clears the castle (Sam's call). menuOverlap is how
 * far the menu reaches up into the hero, kept clear below the cast.
 */
const STAGE_SHAPE = {
  '--cast-aspect': CAST_ASPECT,
  '--hood-share': HOOD_SHARE,
  '--logo-share': LOGO_SHARE,
  '--logo-max-share': LOGO_MAX_SHARE,
} as CSSProperties;
const TitleStage = ({ menuOverlap }: { menuOverlap: number }) => (
  <div className="title-frame" style={{ paddingBottom: menuOverlap }}>
    <div className="title-frame-space" style={STAGE_SHAPE}>
      <Logo />
      <div className="title-stage">
        <TitleCast />
      </div>
    </div>
  </div>
);

/** The scene, the framed logo and cast over it, and the corner badges. */
const Hero = ({ data, menuOverlap }: { data: InitResponse; menuOverlap: number }) => (
  <div className="relative min-h-0 flex-1 overflow-hidden [container-type:size]">
    <div className="absolute inset-0">
      <KeyArt />
    </div>
    <TitleStage menuOverlap={menuOverlap} />
    {/* FADE THE SCENE INTO THE MENU */}
    <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-surface" />
    {/* DATE (TOP LEFT) */}
    <div className="absolute left-2 top-4 flex flex-col items-start gap-1.5">
      <p className="pl-1 text-[10px] font-semibold text-white">
        {formatDailyKey(data.dailyKey)}
      </p>
      {data.localPreview && <p className="pl-1 text-[10px] font-semibold text-white">Local preview</p>}
      {data.appVersion && <p className="pl-1 text-[10px] font-semibold text-white" aria-label={'Build ' + data.appVersion}>v{data.appVersion}</p>}
    </div>
    <div className="absolute right-2 top-4 flex flex-col items-end gap-1.5">
      <StatBadge glyph="flame" value={data.streak.current} info={STAT_BADGE_INFO.streak} />
      <StatBadge
        glyph="skull"
        value={data.bestScoreToday ?? '–'}
        info={STAT_BADGE_INFO.todaysBest}
      />
    </div>
  </div>
);

// --- COMPONENT ---
/** Renders the title screen and its two sheets. */
export const IntroView = ({
  profileRings,
  data,
  entries,
  dailyRunEntries,
  canResume,
  isStarting,
  conquestEnabled,
  publicStoryEnabled,
  onConquestChange,
  endlessRun,
  onEndlessRunChange,
  onStart,
  onEndless,
  rankedDaily,
  resumingRankedDaily = false,
  onPractice,
  onEnterPlayerView,
  onExitPlayerView,
  openDevOnReturn,
  onDevClosed,
}: IntroViewProps) => {
  const isAdmin = useIsAdmin();
  const [sheet, setSheet] = useState<Sheet>(() => (isAdmin || onExitPlayerView) && openDevOnReturn ? 'dev' : 'none');
  const [playerTotals, setPlayerTotals] = useState({ wins: data.lifetimeWins ?? 0, xpStartWins: data.xpStartWins, bonusXp: data.bonusXp ?? 0, gold: data.gold ?? 0, pandoraFreeDay: data.pandoraFreeDay });
  const level = progressionFromWins(playerTotals.wins, false, playerTotals.xpStartWins, playerTotals.bonusXp).level;
  useEffect(() => {
    if (sheet !== 'none' || !data.accountId) return;
    let current = true;
    let request = 0;
    const refresh = async () => {
      const generation = ++request;
      try {
        const result = await apiClient.profile();
        if (current && request === generation) setPlayerTotals({
          wins: result.wins ?? data.lifetimeWins ?? 0, xpStartWins: result.xpStartWins ?? data.xpStartWins,
          bonusXp: result.bonusXp ?? data.bonusXp ?? 0, gold: result.gold ?? data.gold ?? 0,
          pandoraFreeDay: result.pandoraFreeDay,
        });
      } catch { /* Keep the last known totals if refresh fails. */ }
    };
    void refresh();
    const dayMs = 24 * 60 * 60 * 1000;
    const midnight = window.setTimeout(refresh, dayMs - Date.now() % dayMs + 1000);
    window.addEventListener('focus', refresh);
    return () => { current = false; window.clearTimeout(midnight); window.removeEventListener('focus', refresh); };
  }, [data.accountId, data.lifetimeWins, data.xpStartWins, data.bonusXp, data.gold, sheet]);
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  const settings = useGameSettings(true);
  const inShop = sheet === 'shop';
  useMapAudio({
    mapId: inShop ? 'Gateway of Souls' : 'Home', active: sheet !== 'tutorial' && sheet !== 'dev', bossActive: false,
    musicOverride: inShop ? undefined : settings.introMusicUrl,
    // The title plays its own ambient bed under the music; the shop keeps its hearth.
    ambienceOverride: inShop ? undefined : TITLE_AMBIENCE,
    musicVolume: !inShop && settings.introMusicMuted ? 0 : musicVolume / 100,
    sfxVolume: sfxVolume / 100,
  });
  const closeSheet = () => {
    if (sheet === 'dev') onDevClosed?.();
    setSheet('none');
  };
  const { artRef, menuRef, menuOverlap } = useMenuOverlap();
  const freePandora = playerTotals.pandoraFreeDay === getDailyKey();
  const note = conquestEnabled ? rankedNote(data, canResume) : null;
  if (sheet === 'profile') return <ProfileView data={data} rings={profileRings} onClose={closeSheet} />;
  if (sheet === 'tutorial') return <FirstFight accountId={data.accountId} onExit={closeSheet} onRules={() => setSheet('rules')} />;

  return (
    <main className="home-menu relative flex h-full flex-col overflow-hidden bg-surface">
      <div ref={artRef} className="home-menu-art relative flex min-h-0 flex-1">
        <Hero data={data} menuOverlap={menuOverlap} />
      </div>
      <div className="home-menu-actions relative flex shrink-0 justify-center px-14 pb-6">
        {/* MENU */}
        <nav ref={menuRef} className="flex w-full max-w-60 flex-col items-center gap-2">
          {note && <p className="text-center text-[10px] leading-tight text-ink-muted">{note}</p>}
          {/* Status ribbon like the shop's "Free" (Sam, 2026-12-08): Ready until today's ranked run is done, then a check.
              This button only shows when no Daily run is in progress, so "played" here means the ranked run is over. */}
          {rankedDaily && !resumingRankedDaily && <Button variant="menuPrimary" className="home-shop-button" disabled={isStarting} onClick={rankedDaily.onOpen}
            aria-label={rankedDailyModeName() + (rankedDaily.played ? ', done today' : ', ready')}>
            {rankedDailyModeName()}
            <span className="pandora-free-ribbon daily-ready-ribbon" aria-hidden="true">{rankedDaily.played ? '\u2713\uFE0E' : 'Ready'}</span>
          </Button>}
          <Button variant="menuPrimary" onClick={event => { if (!expandForPlay(event, 'story')) onStart(); }} disabled={isStarting || !conquestEnabled} data-own-sound={!canResume ? true : undefined}>
            {!conquestEnabled ? storyModeName() + ' · Locked' : resumingRankedDaily ? 'Resume ' + rankedDailyModeName() : canResume ? 'Resume ' + storyModeName() : storyModeName()}
          </Button>
          {onEndless && <Button variant="menuPrimary" onClick={event => { if (!expandForPlay(event, 'daily')) onEndless(); }}>{dailyModeName()}</Button>}
          <div className="grid w-full grid-cols-2 gap-2">
            <Button variant="menu" onClick={() => setSheet('profile')}>Profile</Button>
            <Button variant="menu" className="home-shop-button" data-own-sound aria-label={freePandora ? "Shop, free Pandora's Box" : undefined}
              onPointerEnter={warmMetatronShop} onFocus={warmMetatronShop}
              onClick={() => { warmMetatronShop(); playDoorFor('Open Shop Door'); setSheet('shop'); }}>
              Shop{freePandora && <span className="pandora-free-ribbon" aria-hidden="true">Free</span>}
            </Button>
          </div>
          {SHOW_PRACTICE && (
            <Button variant="menu" onClick={onPractice}>
              Illusion Training
            </Button>
          )}
          <FullScreenButton />
        </nav>
      </div>
      {/* EMBERS DRIFTING ACROSS THE WHOLE SCREEN */}
      <SceneEmbers />
      <aside aria-label="Menu shortcuts" className="absolute bottom-2 right-2 z-10 flex flex-col gap-1">
        <button type="button" className="home-utility-icon" aria-label="Leaderboard" title="Leaderboard" onClick={() => setSheet('board')}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 3h8v7a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-4 2h8m-6-2h4"/>
          </svg>
        </button>
        <button type="button" className="home-utility-icon" aria-label="How to play" title="How to play" onClick={() => setSheet('tutorial')}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3h12a1 1 0 0 1 1 1v15H7a2 2 0 0 0-2 2V5a2 2 0 0 1 2-2Zm13 16v2H7a2 2 0 0 1 0-4h12M10 8a2 2 0 1 1 3 1.73c-.68.4-1 .82-1 1.52m0 2h.01"/>
          </svg>
        </button>
        <FullScreenButton iconOnly />
        <SettingsDialog>{settings.controls}
          {onExitPlayerView && <button type="button" className="mt-2 border-t border-edge pt-2 text-left text-xs text-accent"
            onClick={() => onExitPlayerView()}>Return to Admin View</button>}
        </SettingsDialog>
        {(isAdmin || onExitPlayerView) && <button type="button" className="home-utility-icon" aria-label="Developer tools" title="Developer tools"
          onClick={() => setSheet('dev')}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.5 4.8 17 8.3l-1.5-1.5L19 3.3a5.2 5.2 0 0 0-6.7 6.7l-8.2 8.2a1.7 1.7 0 0 0 2.4 2.4l8.2-8.2a5.2 5.2 0 0 0 5.8-7.6Z"/>
          </svg>
        </button>}
      </aside>
      {sheet === 'none' && <aside className="home-player-badge" aria-label="Player summary">
        <strong>{data.username ? 'u/' + data.username : 'Local player'}</strong>
        <span>Level {level}</span>
        <span className="home-player-gold"><GoldCoins /> <span>{playerTotals.gold.toLocaleString()} Gold</span></span>
      </aside>}
      {sheet === 'shop' && <Suspense fallback={<MenuPanel title="Shop" onClose={closeSheet}><p role="status">Opening the shop…</p></MenuPanel>}><MetatronShop onClose={closeSheet} /></Suspense>}
      {sheet === 'dev' && (isAdmin || onExitPlayerView) && <Suspense fallback={<MenuPanel title="Developer tools" onClose={closeSheet}><p role="status">Loading developer tools…</p></MenuPanel>}><DevPanel onClose={closeSheet} conquestEnabled={publicStoryEnabled} onConquestChange={onConquestChange} endlessRun={endlessRun} onEndlessRunChange={onEndlessRunChange} playerView={!!onExitPlayerView} onPlayerViewChange={on => { if (on) onEnterPlayerView?.(); else onExitPlayerView?.(true); }} /></Suspense>}
      {sheet === 'rules' && (
        <MenuPanel title="Combat Rules" backLabel="Back to How to Play" onClose={() => setSheet('tutorial')} wide>
          <CombatRulesSlides />
        </MenuPanel>
      )}
      {sheet === 'board' && (
        <MenuPanel title="Today's tyrants" onClose={closeSheet} wide hideTitle>
          <div className="leaderboard-sheet">
            <h2 className="font-display font-black uppercase tracking-widest text-accent">Today's tyrants</h2>
            <LeaderboardTabs storyEntries={entries} dailyRunEntries={dailyRunEntries} currentUsername={data.username} showStory={conquestEnabled} showDailyRun={endlessRun} />
          </div>
        </MenuPanel>
      )}
    </main>
  );
};
