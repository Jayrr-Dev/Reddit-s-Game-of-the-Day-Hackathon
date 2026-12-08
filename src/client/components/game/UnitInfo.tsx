// ===================================================================
// UNIT INFO
// The body of a unit's info window on the Units tab, in three tabs:
// Sprite (its art, large), Moveset (its moves in the order it cycles
// them) and Stats (rank, HP, line and traits). Every word comes from the
// hero catalog through describeHeroMoveList and describeUnitStats.
// Admins also get stat fields on the Stats tab (UnitStatEditor).
// ===================================================================

import { useReducer, type ReactNode } from 'react';
import { describeHeroMoveList, hasSignatureIntent } from '../../../shared/game/describe';
import { getHero, type HeroId } from '../../../shared/game/heroes';
import { regionalSpriteOf } from '../../content/regionalSprites';
import type { HeroAction } from '../../content/heroLooks';
import { useMoveShowcase } from '../../hooks/useMoveShowcase';
import { describeUnitStats } from '../../../shared/game/sandbox';
import { RichText } from '../ui/RichText';
import { TabBar } from '../ui/TabBar';
import { useIsAdmin } from '../../lib/adminRole';
import { MoveEffect } from './MoveEffect';
import { UnitStatEditor } from './UnitStatEditor';

// --- TYPES ---
export type UnitInfoTab = 'sprite' | 'moveset' | 'stats';

// --- CONSTANTS ---
const UNIT_INFO_TABS: readonly UnitInfoTab[] = ['sprite', 'moveset', 'stats'];
const UNIT_INFO_LABELS: Readonly<Record<UnitInfoTab, string>> = {
  sprite: 'Sprite',
  moveset: 'Moveset',
  stats: 'Stats',
};

// --- SUBCOMPONENTS ---
/** One unit's moves, in the order it cycles them, each with its effects. */
const UnitMoveList = ({ heroId, might, region }: { heroId: HeroId; might: number | undefined; region: number | undefined }) => (
  <ol className="unit-move-list">
    {describeHeroMoveList(heroId, might, region).map((move, index) => {
      const signature = hasSignatureIntent(move);
      return <li key={index} data-signature={signature || undefined}>
        <span className="unit-move-name">
          <span className="unit-move-step">{index + 1}</span>
          <span data-signature-ink={signature || undefined}>{move.name}</span>
          {signature && <span className="unit-move-tag">Signature</span>}
        </span>
        <ul>
          {move.intents.map((intent, i) => <MoveEffect key={i} intent={intent} signature={signature} />)}
        </ul>
      </li>;
    })}
  </ol>
);

/** A unit's stats as label / value rows; a trait's rules sit under it. */
const UnitStatList = ({ heroId, might, region, rank }: { heroId: HeroId; might: number | undefined; region: number | undefined; rank?: string | undefined }) => (
  <dl className="unit-stat-list">
    {describeUnitStats(heroId, might, region, rank).map((stat, index) => (
      <div key={index}>
        <dt>{stat.label}</dt>
        <dd>{stat.value}</dd>
        {stat.info && <p><RichText text={stat.info} /></p>}
      </div>
    ))}
  </dl>
);

/** Draws the unit; undefined action keeps it still (non-bosses). */
type RenderSprite = (action?: HeroAction | null) => ReactNode;

/**
 * The Sprite tab loops the battlefield poses for bosses and regional units.
 */
const UnitSprite = ({ heroId, renderSprite, region }: { heroId: HeroId; renderSprite: RenderSprite; region: number | undefined }) => {
  const isAnimated = getHero(heroId).tier === 'boss' || !!regionalSpriteOf(heroId);
  const { moveName, action } = useMoveShowcase(heroId, isAnimated, region);
  return (
    <div className="unit-sprite">
      {renderSprite(isAnimated ? action : undefined)}
      {isAnimated && <p className="unit-sprite-move" aria-live="polite">{moveName}</p>}
    </div>
  );
};

// --- COMPONENTS ---
/**
 * The Sprite / Moveset / Stats tabs. The tabs and the view are separate
 * pieces so the window can pin the tabs and scroll only the view.
 */
export const UnitInfoTabs = ({ tab, onTab }: { tab: UnitInfoTab; onTab: (tab: UnitInfoTab) => void }) => (
  <TabBar ids={UNIT_INFO_TABS} labels={UNIT_INFO_LABELS} tab={tab} onTab={onTab} className="mt-2" />
);

/** The chosen tab's view (admins also get the stat editor on Stats). */
export const UnitInfoPanel = ({ heroId, renderSprite, tab, might, region, rank }: { heroId: HeroId; renderSprite: RenderSprite; tab: UnitInfoTab; might: number | undefined; region?: number | undefined; rank?: string | undefined }) => {
  const isAdmin = useIsAdmin();
  // Bumped after an admin save so the stat list re-reads getHero.
  const [, refreshStats] = useReducer((count: number) => count + 1, 0);
  return (
    <div role="tabpanel" aria-label={UNIT_INFO_LABELS[tab]} className="grid gap-2">
      {tab === 'sprite' && <UnitSprite heroId={heroId} region={region} renderSprite={renderSprite} />}
      {tab === 'moveset' && <UnitMoveList heroId={heroId} region={region} might={might} />}
      {tab === 'stats' && <UnitStatList heroId={heroId} region={region} might={might} rank={rank} />}
      {tab === 'stats' && isAdmin && <details>
        <summary className="cursor-pointer text-sm">Edit base stats</summary>
        <UnitStatEditor heroId={heroId} onSaved={refreshStats} />
      </details>}
    </div>
  );
};
