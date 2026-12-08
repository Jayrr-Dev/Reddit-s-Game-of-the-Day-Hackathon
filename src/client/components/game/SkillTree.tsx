import { playSound, playTraitsSaved } from '../../lib/gameAudio';
// --- SKILL TREE ---
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { RespecDialog, type RespecItem } from './RespecDialog';
import { RespecButton } from './RespecButton';
import { SkillGlyph } from './SkillGlyph';
import { RichText } from '../ui/RichText';
import { Glyph } from '../ui/Glyph';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import '../ui/fantasyFrame.css';
import type { CharacterState } from '../../../shared/game/character';
import {
  branchNames,
  tiers,
  skillCap,
  skillCost,
  skillPointsLeft,
  skillRank,
  skillPurchases,
  skillEffectOf,
  planSkillPath,
  type SkillPick,
} from '../../../shared/game/skills';
import { isCirclePending, replaySkillDraft, undoPendingCircle, type SkillDraftAction } from '../../../shared/game/skillDraft';

const colors = ['movement', 'melee', 'range', 'utility', 'curse'];
const overviewHeights = [-104, -144, -171, -201];
const focusedHeights = [-18, -94, -170, -246];
type Detail = {
  pick: SkillPick;
  target: SVGGElement;
};

/** Activate circles directly, with rank details in a small popover.
 *  Picks stay pending (a local draft) until the player presses Save. */
export function SkillTree({
  character: saved,
  onSkill,
  skillRespec,
  allowFreeRefund = true,
  legacySkirmisher = false,
}: {
  character: CharacterState;
  skillRespec?: { item: RespecItem; pending: boolean; onConfirm: () => void } | undefined;
  allowFreeRefund?: boolean | undefined;
  legacySkirmisher?: boolean | undefined;
  onSkill: (pick: SkillPick, rankUp?: boolean) => void;
}) {
  const [confirmRespec, setConfirmRespec] = useState(false);
  // --- PENDING PICKS ---
  // The tree shows the saved character plus the draft; Save sends the draft
  // through onSkill in order, so the server still checks every pick.
  const [pending, setPending] = useState<SkillDraftAction[]>([]);
  const draft = replaySkillDraft(saved, pending);
  const character = draft.character;
  const hasUnsaved = draft.actions.length > 0;
  const [branch, setBranch] = useState<number | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [hover, setHover] = useState<Detail | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const heights = branch === null ? overviewHeights : focusedHeights;
  const picks = character.skillPicks ?? [];
  const shown = detail ?? hover;
  const active = shown?.pick;
  const effect = active ? skillEffectOf(active, legacySkirmisher) : undefined;
  const purchases = active ? skillPurchases(character, active) : undefined;
  const local = picks.filter((p) => p.branch === active?.branch);
  const rank = active ? skillRank(local, active.tier, active.slot) : 0;

  useLayoutEffect(() => {
    const box = chart.current;
    const tip = popover.current;
    if (!shown || !box || !tip) return;
    const { target } = shown;

    /** Prefer above the node, then below, then a free side; clamp the panel inside the chart. */
    function place() {
      if (!box || !tip) return;
      const gap = 8;
      const width = tip.offsetWidth;
      const height = tip.offsetHeight;
      box.style.setProperty('--skill-detail-height', Math.ceil(tip.getBoundingClientRect().height) + 'px');
      const area = box.getBoundingClientRect();
      const node = target.getBoundingClientRect();
      const before = node.left - area.left - gap - width;
      const after = node.right - area.left + gap;
      const above = node.top - area.top - gap - height;
      const below = node.bottom - area.top + gap;
      const cx = (node.left + node.right) / 2 - area.left;
      const cy = (node.top + node.bottom) / 2 - area.top;
      // The panel may rise past the chart over the path buttons, up to the section's top.
      const ceiling = (box.closest('.cs-skill-tree')?.getBoundingClientRect().top ?? area.top) - area.top;
      const vertical = above >= ceiling ? above : below + height <= area.height ? below : null;
      const side = after + width <= area.width ? after : before >= 0 ? before : null;
      const left = vertical !== null || side === null ? cx - width / 2 : side;
      const top = vertical ?? (side !== null ? cy - height / 2 : above);
      tip.style.left = Math.max(0, Math.min(area.width - width, left)) + 'px';
      tip.style.top = Math.max(ceiling, Math.min(area.height - height, top)) + 'px';
    }

    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    observer.observe(tip);
    return () => {
      observer.disconnect();
      box.style.removeProperty('--skill-detail-height');
    };
  }, [shown]);

  /** Open details, purchasing the path first when the circle is reachable. */
  function activate(pick: SkillPick, target: SVGGElement) {
    playSound('runeClick', 1, 0.72);
    // TWO-CLICK BUY: the first click only selects (shows the tooltip);
    // clicking the selected circle again spends the point.
    const chosen = detail?.pick;
    const isSelected =
      chosen?.branch === pick.branch &&
      chosen.tier === pick.tier &&
      chosen.slot === pick.slot;
    const ownedRank = skillRank(
      picks.filter((p) => p.branch === pick.branch),
      pick.tier,
      pick.slot
    );
    setDetail({ pick, target });
    if (!isSelected) return;
    const canRankUp = skillPurchases(character, pick).steps.length > 0;
    if (ownedRank === 0) {
      for (const step of skillPurchases(character, pick).steps)
        stage({ type: 'buySkill', pick: step });
    } else if (ownedRank < skillCap(pick.tier) && canRankUp) {
      stage({ type: 'buySkill', pick });
    } else if (canRefund(pick)) {
      // DOUBLE-CLICK REFUND: an owned circle that can't rank up refunds on
      // the second click, same as its Refund button.
      refund(pick);
      setDetail(null);
    }
  }

  /** Add one action to the draft; replay drops it if it changes nothing. */
  function stage(action: SkillDraftAction) {
    setPending((previous) => replaySkillDraft(saved, [...previous, action]).actions);
  }

  /** Pending circles can always be undone; saved ones only where free refunds are on (training). */
  const canRefund = (pick: SkillPick) => allowFreeRefund || isCirclePending(saved, pick);

  /** Undo a pending circle for free, or queue a free refund of a saved one. */
  function refund(pick: SkillPick) {
    if (isCirclePending(saved, pick)) setPending(undoPendingCircle(saved, draft.actions, pick).actions);
    else stage({ type: 'skillPath', pick });
  }

  /** SAVE: commit every pending action through the caller, in the order it was made. */
  function save() {
    for (const action of draft.actions) onSkill(action.pick, action.type === 'buySkill');
    setPending([]);
    setDetail(null);
    playTraitsSaved();
  }

  return (
    <section className="cs-skill-tree cs-paper" aria-label="Skill tree">
      <div className="cs-branch-picker" role="group" aria-label="Path view">
        {[null, ...branchNames.keys()].map((b) => (
          <button
            type="button"
            key={b ?? 'all'}
            aria-pressed={branch === b}
            onClick={() => {
              setBranch(b);
              setDetail(null);
              setHover(null);
            }}
          >
            {b === null ? (
              'All paths'
            ) : (
              <>
                <span
                  className="cs-path-swatch"
                  style={{
                    backgroundColor: 'var(--color-card-' + colors[b] + ')',
                  }}
                  aria-hidden="true"
                />
                {branchNames[b]} · {picks.filter((p) => p.branch === b).length}
              </>
            )}
          </button>
        ))}
      </div>
      <div
        ref={chart}
        className="cs-skill-chart" data-detail-open={!!detail}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) { setDetail(null); setHover(null); }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && shown) {
            e.preventDefault();
            e.stopPropagation();
            setDetail(null); setHover(null);
          }
        }}
      >
        <svg
          data-skill-map
          className={branch !== null ? 'cs-focused-path' : undefined}
          viewBox={branch !== null ? '0 -48 265 114' : '-219 -218 438 229'}
          role="group"
          aria-label="Skill paths"
          onClick={() => { setDetail(null); setHover(null); }}
        >
          <defs>
            {/* WARM PLATE: the amber wash behind every learned circle. */}
            <radialGradient id="cs-skill-plate" cx="50%" cy="38%" r="65%">
              <stop offset="0%" className="cs-skill-plate-glow" />
              <stop offset="100%" className="cs-skill-plate-edge" />
            </radialGradient>
          </defs>
          {branchNames.map((name, b) => {
            if (branch !== null && branch !== b) return null;
            const owned = picks.filter((p) => p.branch === b);
            const color = 'var(--color-card-' + colors[b] + ')';
            const rotation = branch === null ? (b - 2) * 38 : 90;
            return (
              <g
                key={name}
                stroke={color}
                transform={`rotate(${rotation})`}
              >
                <path className="cs-skill-link" d={'M0 0 V' + heights[0]} data-lit={owned.length > 0} />
                {tiers.map((row, t) =>
                  row.map((node, s) =>
                    node.parents.map((parent) => {
                      const x = tiers[t - 1]![parent]!.x,
                        mid = (heights[t]! + heights[t - 1]!) / 2;
                      return (
                        <path
                          key={[t, s, parent].join('-')}
                          className="cs-skill-link"
                          data-lit={
                            !!skillRank(owned, t, s) &&
                            !!skillRank(owned, t - 1, parent)
                          }
                          d={`M${x} ${heights[t - 1]} C${x} ${mid} ${node.x} ${mid} ${node.x} ${heights[t]}`}
                        />
                      );
                    })
                  )
                )}
                {tiers.map((row, t) =>
                  row.map((node, s) => {
                    const r = skillRank(owned, t, s);
                    const pick = { branch: b, tier: t, slot: s };
                    const effect = skillEffectOf(pick, legacySkirmisher);
                    const radius = branch !== null
                      ? skillCap(t) === 1 ? 13 : 10.5
                      : skillCap(t) === 1 ? 10 : 5.5;
                    const plan = skillPurchases(character, pick);
                    const cost = skillCost(t, character);
                    const label =
                      (effect ? `${effect.name}. ${effect.description}. ${name}` : name) +
                      ', step ' +
                      (t + 1) +
                      ', circle ' +
                      (s + 1) +
                      ', rank ' +
                      r +
                      '/' +
                      skillCap(t) +
                      '. ' + cost + (cost === 1 ? ' skill point per rank. ' : ' skill points per rank. ') +
                      plan.message;
                    return (
                      <g
                        key={t + '-' + s}
                        role="button"
                        aria-disabled={!plan.steps.length && !r}
                        tabIndex={0}
                        aria-label={label}
                        className="cs-click-node"
                        data-owned={r > 0}
                        onPointerEnter={e => { if (e.pointerType === 'mouse') setHover({pick,target:e.currentTarget}); }}
                        onPointerLeave={() => setHover(null)}
                        onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setHover({pick,target:e.currentTarget}); }}
                        onClick={(e) => {
                          e.stopPropagation();
                          activate(pick, e.currentTarget);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (!e.repeat) activate(pick, e.currentTarget);
                          }
                        }}
                      >
                        <circle
                          cx={node.x}
                          cy={heights[t]}
                          r={branch !== null ? 15 : skillCap(t) === 1 ? 13 : 9}
                          style={{ fill: 'transparent', stroke: 'none' }}
                        />
                        <circle
                          cx={node.x}
                          cy={heights[t]}
                          className="cs-skill-plate"
                          r={radius}
                        />
                        <g
                          transform={`translate(${node.x} ${heights[t]}) rotate(${-rotation}) scale(${radius / 16}) translate(-12 -12)`}
                          pointerEvents="none"
                        >
                          <SkillGlyph pick={pick} legacySkirmisher={legacySkirmisher} />
                        </g>
                        {branch !== null && (
                          <text
                            // RANK UNDER THE CIRCLE: the path is turned 90°,
                            // so +x here is down on screen.
                            transform={
                              'translate(' +
                              (node.x + (skillCap(t) === 1 ? 13 : 10.5) + 8) +
                              ' ' +
                              heights[t] +
                              ') rotate(-90)'
                            }
                            textAnchor="middle"
                            dominantBaseline="central"
                            stroke="none"
                            fill="var(--color-on-parchment)"
                            fontSize="9"
                            fontWeight="700"
                            pointerEvents="none"
                          >
                            <tspan x="0">{r}/{skillCap(t)}</tspan><tspan x="0" dy="8" fontSize="6" fill="#784b23">{cost} SP</tspan>
                          </text>
                        )}
                        {branch === null && <text transform={`translate(${node.x} ${heights[t]}) rotate(${-rotation})`}
                          y={radius + 5} textAnchor="middle" stroke="none" fill="#694a2e" fontSize="5" fontWeight="750" pointerEvents="none">
                          {cost} SP
                        </text>}
                      </g>
                    );
                  })
                )}
              </g>
            );
          })}
        </svg>
        {shown && active && (
          <div
            ref={popover}
            className="cs-node-detail fantasy-float"
            data-hover={!detail || undefined}
            role={detail ? 'group' : 'tooltip'}
            aria-labelledby={headingId}
          >
            <FantasyOrnament />
            <div className="cs-skill-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24"><SkillGlyph pick={active} legacySkirmisher={legacySkirmisher} /></svg>
              {/* LOCK: covers the badge until the circle can be bought; gone once it's available. */}
              {rank === 0 && purchases?.steps.length === 0 && (
                <span className="cs-skill-lock"><Glyph name="padlock" /></span>
              )}
            </div>
            <div className="cs-node-copy">
              <header className="cs-node-heading">
                <h3 id={headingId}>{effect?.name ?? branchNames[active.branch]}</h3>
                <span className="cs-node-rank">Rank {rank}/{skillCap(active.tier)}</span>
              </header>
              {effect && <div className="cs-node-effect"><RichText text={effect.description} /></div>}
              <p className="cs-skill-requirement">Cost per rank: {skillCost(active.tier, character)} SP</p>
              {rank === 0 && purchases && (
                <p className="cs-skill-requirement">{purchases.message}</p>
              )}
              {/* ACTIONS: small text buttons in one row; full wording lives in the tooltip/label. */}
              {detail && rank > 0 && (
                <div className="cs-node-actions">
                  {rank < skillCap(active.tier) && !!purchases?.steps.length && (
                    <button
                      className="cs-rank-up"
                      type="button"
                      title={`Rank up to ${rank + 1}/${skillCap(active.tier)}`}
                      onClick={() => stage({ type: 'buySkill', pick: active })}
                    >
                      Rank up
                    </button>
                  )}
                  {canRefund(active) && <button
                    className="cs-refund"
                    type="button"
                    title={planSkillPath(character, active).message}
                    aria-label={planSkillPath(character, active).message}
                    onClick={() => {
                      refund(active);
                      setDetail(null);
                    }}
                  >
                    Refund
                  </button>}
                </div>
              )}
            </div>
            {detail && <button
              className="cs-tip-close"
              type="button"
              aria-label="Close circle details"
              onClick={() => { setDetail(null); setHover(null); }}
            >
              ×
            </button>}
          </div>
        )}
      </div>
      {/* FOOTER: Save (only with unsaved picks) | points left, large, as the tree's budget | Respec at the far right. */}
      <div className="cs-skill-respec-bar">
        {hasUnsaved && <button type="button" className="cs-respec cs-skill-save" data-own-sound
          title="Lock in your new skill picks. Closing without saving drops them." onClick={save}>
          Save
        </button>}
        <strong className="cs-skill-points" aria-live="polite">
          {skillPointsLeft(character)} {skillPointsLeft(character) === 1 ? 'skill point' : 'skill points'} available
        </strong>
        {skillRespec && <RespecButton item={skillRespec.item} isDisabled={!saved.skillPicks?.length || skillRespec.pending}
          onClick={() => { setDetail(null); setHover(null); setConfirmRespec(true); }} />}
        {skillRespec && confirmRespec && <RespecDialog target="skill" item={skillRespec.item}
          onCancel={() => setConfirmRespec(false)}
          onConfirm={() => { setConfirmRespec(false); setPending([]); skillRespec.onConfirm(); }} />}
      </div>
    </section>
  );
}
