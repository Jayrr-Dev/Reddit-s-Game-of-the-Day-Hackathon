// --- PROFILE PARTS ---
// Pieces of the Profile tab shared by the menu's Profile page and the
// character sheet opened mid-battle, so both read the same.
import { useState, type ReactNode } from 'react';
import portrait from '../../assets/table/portrait.webp';
import { Glyph, type GlyphName } from '../ui/Glyph';
import type { LifetimeStats } from '../../../shared/game/lifetimeStats';
import type { QuestProgressRow } from '../../../shared/game/activeRunQuestlines';
import type { ActiveQuestline } from '../../../shared/game/activeQuestlines';
import { itemQuantity, type ItemBag } from '../../../shared/game/items';
import type { RunStats } from '../../../shared/game/run';
import type { SheetVitals } from './CharacterSheet';
import './profileStats.css';
import { QUEST_GIVERS } from '../../content/questGivers';
import { getCard, type CardId } from '../../../shared/game/cards';
import { stackDeck } from '../../../shared/game/deckBuilder';
import { CardView } from './CardView';
import { CardZoom } from './CardZoom';
import { ProfileCurses } from './ProfileCurses';
import type { RunCurseView } from '../../../shared/game/runCurses';

// Faceted coins with a stamped diamond, readable at inventory-icon size.
export const GoldCoins = () => (
  <svg className="profile-gold-icon" viewBox="0 0 28 26" aria-hidden="true">
    <path d="M2 15c0-2.2 3.6-4 8-4s8 1.8 8 4v5c0 2.2-3.6 4-8 4s-8-1.8-8-4z" fill="#b87120" stroke="#48250e"/>
    <path d="M2 18c0 2.3 3.6 4 8 4s8-1.7 8-4M5 18v4m4-3v4m5-4v4" stroke="#7b4618" fill="none"/>
    <ellipse cx="10" cy="15" rx="8" ry="4" fill="#ffcf65" stroke="#48250e"/>
    <path d="M10 8a8 8 0 1 1 12.4 6.7l-2.4 1.2A8 8 0 0 1 10 8z" fill="#b87120" stroke="#48250e"/>
    <circle cx="18" cy="8.5" r="7.3" fill="#f8c04f" stroke="#48250e"/>
    <circle cx="18" cy="8.5" r="5.7" fill="#db8d29" stroke="#ffe8a4"/>
    <path d="m18 4.5 2.8 4-2.8 4-2.8-4z" fill="#ffdc75" stroke="#885019" strokeWidth=".65"/>
  </svg>
);


// --- PLAYER STRIP ---
/** Name, Gold, waves won and daily best in one row. */
export const ProfileStrip = ({ username, wins, gold, bestScore }: {
  username: string | null | undefined;
  wins: number;
  gold: number;
  bestScore?: number | undefined;
}) => (
  <section className="profile-strip">
    <div className="profile-identity">
      <img src={portrait} alt="Wraith" />
      <div><strong>{username ? 'u/' + username : 'Local player'}</strong><span>Wraith</span></div>
    </div>
    <div className="profile-gold" title="Gold earned from Campaign victories">
      <strong><GoldCoins />{gold.toLocaleString()}</strong>
      <span>Gold</span>
    </div>
    <div>
      <strong>{wins}</strong>
      <span>Waves won</span>
    </div>
    {bestScore !== undefined && (
      <div>
        <strong>{bestScore}</strong>
        <span>Daily best</span>
      </div>
    )}
  </section>
);

export type StoryTotals = LifetimeStats;
type ProfileMetric = { label:string; icon:GlyphName; value:string|number; tone?:string };
function MetricPanel({ title, rows, detail }: { title:string; rows:readonly ProfileMetric[]; detail?:string }) {
  return <section className="profile-stat-panel" aria-label={title}>
    <header><h3>{title}</h3>{detail && <small>{detail}</small>}</header>
    {rows.length ? <dl>{rows.map(row => <div key={row.label}>
      <dt><Glyph name={row.icon} className={row.tone ?? 'text-accent'} />{row.label}</dt><dd>{typeof row.value === 'number' ? row.value.toLocaleString() : row.value}</dd>
    </div>)}</dl> : <p>Totals will appear after you finish a tracked Story run.</p>}
  </section>;
}
export function ProfileStats({ level, vitals, cards, run, totals, curses, practice = false }: {
  level: number; vitals?:SheetVitals | undefined; cards:number; run?:RunStats | undefined; totals?:StoryTotals | undefined; practice?:boolean;
  /** Story runs only: the run's active curses (the box is hidden when undefined). */
  curses?: readonly RunCurseView[] | undefined;
}) {
  const current:ProfileMetric[] = [
    {label:'Level',icon:'crown',value:level},
    ...(vitals ? [{label:'HP',icon:'heart' as const,value:vitals.hp+'/'+vitals.maxHp,tone:'text-hp'}] : []),
    ...(vitals?.guard !== undefined ? [{label:'Guard',icon:'shield' as const,value:vitals.guard,tone:'text-guard'}] : []),
    ...(vitals?.energy !== undefined ? [{label:'Energy',icon:'bolt' as const,value:vitals.energy,tone:'text-energy'}] : []),
    {label:'Deck size',icon:'cards',value:cards},
  ];
  return <div className="profile-stats-grid">
    <MetricPanel title="Current stats" rows={current} />
    {run && <MetricPanel title={practice ? 'This practice' : 'This run'} rows={[
      {label:'Enemies defeated',icon:'skull',value:run.heroesSlain},
      {label:'Waves cleared',icon:'sword',value:run.wavesCleared},
      {label:'Regions conquered',icon:'shield',value:run.regionsConquered},
      {label:'Turns played',icon:'arrowhead',value:run.turns},
    ]} />}
    <MetricPanel title="Story totals" {...(totals && {detail:'Tracked since '+totals.trackedSince})} rows={totals ? [
      {label:'Runs completed',icon:'crown',value:totals.storyRunsCompleted},
      {label:'Enemies defeated',icon:'skull',value:totals.enemiesKilled},
      {label:'Waves cleared',icon:'sword',value:totals.wavesCleared},
      {label:'Regions conquered',icon:'shield',value:totals.regionsConquered},
    ] : []} />
    {curses && <ProfileCurses curses={curses} />}
  </div>;
}

// --- QUEST LOG ---
export function ProfileQuestlines({ quests, items, runQuests = [] }: {
  quests: readonly ActiveQuestline[]; items: ItemBag; runQuests?: readonly QuestProgressRow[] | undefined;
}) {
  const rows = [...runQuests, ...quests.map(quest => ({ ...quest, current: itemQuantity(items, quest.itemId) }))];
  return <section className="profile-stat-panel" aria-label="Active Questlines">
    <header><h3>Active Questlines</h3></header>
    {rows.length === 0 ? <p>No active questlines.</p> : <dl>{rows.map(quest => {
      const count = Math.max(0, Math.min(quest.current, quest.target));
      const giver = quest.giver && QUEST_GIVERS[quest.giver];
      return <div key={quest.id} data-quest-giver={quest.giver}>
        {giver && <span className="profile-quest-giver" aria-hidden="true">
          {giver.art && <img src={giver.art} alt="" style={{ objectPosition: giver.focus, transformOrigin: giver.focus, transform: `scale(${giver.zoom})` }} />}
        </span>}
        <dt className="profile-quest-objective"><strong>{quest.title}</strong>
          {giver && <span className="profile-quest-giver-name">From {giver.name}</span>}
          <small>{quest.objective}</small></dt>
        <dd className="profile-quest-progress">
          <span>{count} / {quest.target}</span>
          {quest.target > 0 && (quest.target <= 10
            ? <span className="profile-quest-notches" aria-hidden="true">
                {Array.from({ length: quest.target }, (_, index) =>
                  <span key={index} data-earned={index < count} />)}
              </span>
            : <span className="profile-quest-track" aria-hidden="true">
                <span style={{ width: count / quest.target * 100 + '%' }} />
              </span>)}
          {count >= quest.target && <small>{'turnInHint' in quest ? quest.turnInHint ?? 'Ready to turn in' : 'Ready to turn in'}</small>}
        </dd>
      </div>;
    })}</dl>}
  </section>;
}

// --- DECK LIST ---
/** A titled deck shown as real cards, one per name, with an xN count. */
export const ProfileDeck = ({ title, note, cards, usesSpent, children, compact = false }: {
  title: string;
  note: string;
  cards: readonly CardId[];
  usesSpent?: import('../../../shared/game/types').UsesSpent | undefined;
  compact?: boolean;
  /** Controls between the note and the cards (the starter picker). */
  children?: ReactNode;
}) => {
  const [inspected, setInspected] = useState<CardId>();
  return <section className="profile-decks">
    <h2>{title}</h2>
    <p>{note}</p>
    {children}
    <div className={`profile-decklist${compact ? ' profile-decklist--compact' : ''}`}>
      {stackDeck(cards).map(({ id, count }) => (
        <div key={id} className="profile-deck-card" role={compact ? 'group' : 'img'} aria-label={`${getCard(id).name} x${count}`}>
          {compact ? <CardView cardId={id} size="offer" usesSpent={usesSpent?.[id] ?? 0} label={`Inspect ${getCard(id).name}`} onClick={() => setInspected(id)} /> : (
            <div inert aria-hidden="true"><CardView cardId={id} size="offer" /></div>
          )}
          <b className="profile-deck-count">x{count}</b>
        </div>
      ))}
    </div>
    {inspected && <CardZoom id={inspected} usesSpent={usesSpent?.[inspected] ?? 0} onClose={() => setInspected(undefined)} />}
  </section>;
};
