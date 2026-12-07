// ===================================================================
// LEVEL UP DIALOG
// After a fight that levels the hero: the XP bar fills from where the
// fight started, wraps to empty on each new level, and settles on the
// new XP, with the level number popping on each wrap.
// ===================================================================

import { useCallback, useId, useLayoutEffect, useMemo, useRef } from 'react';
import { traitPointsAvailable, xpToNextLevel, type CharacterState } from '../../../shared/game/character';
import { skillPointsEarned, skillPointsLeft } from '../../../shared/game/skills';
import { useXpFill } from '../../hooks/useXpFill';
import { playResultsLand, playResultsTick } from '../../lib/resultsAudio';
import { xpFillSegments, type XpPoint } from '../../lib/xpFill';
import { Button } from '../ui/Button';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import '../ui/fantasyFrame.css';

// --- TIMING ---
/** The dialog fades in first; then a full level's pass takes this long. */
const FILL_DELAY_MS = 450;
const FULL_PASS_MS = 950;

// --- TYPES ---
export type LevelUpDialogProps = {
  character: CharacterState;
  levels: number;
  /** Level and XP when the fight began; the bar animates from here. */
  start: XpPoint;
  onClose: () => void;
  onOpenCharacter: () => void;
};

// --- COMPONENT ---
/** A level-up summary keeps the new level, unspent points, and next goal together. */
export function LevelUpDialog({ character, levels, start, onClose, onOpenCharacter }: LevelUpDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const goalOf = useCallback((level: number) =>
    xpToNextLevel(level, character.legacyProgression, character.scaledExperience),
  [character.legacyProgression, character.scaledExperience]);
  // Segments must stay referentially stable or the fill restarts on every render.
  const segments = useMemo(() => xpFillSegments(start, { level: character.level, xp: character.xp }, goalOf),
    [start, character.level, character.xp, goalOf]);
  const bar = useXpFill(segments, { delayMs: FILL_DELAY_MS, fullPassMs: FULL_PASS_MS, onStep: playResultsTick, onLevel: playResultsLand });
  const barGoal = goalOf(bar.level);
  const finalGoal = goalOf(character.level);
  const earnedTraits = traitPointsAvailable(character) -
    traitPointsAvailable({ ...character, level: character.level - levels });
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  return <dialog ref={dialog} className="level-up-dialog fantasy-float" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <FantasyOrnament />
    <p className="level-up-kicker">Level up!</p>
    {/* Keyed by level so each wrap replays the pop. Screen readers get the final level only. */}
    <h2 id={titleId} aria-label={'Level ' + character.level}>
      <span key={bar.level} className="level-up-number" aria-hidden="true">Level {bar.level}</span>
    </h2>
    <dl className="level-up-points">
      <div><dt>Trait points</dt><dd><strong>+{earnedTraits}</strong> earned <span>{traitPointsAvailable(character)} available</span></dd></div>
      <div><dt>Skill points</dt><dd><strong>+{skillPointsEarned(character) - skillPointsEarned({ ...character, level: character.level - levels })}</strong> earned <span>{skillPointsLeft(character)} available</span></dd></div>
    </dl>
    {finalGoal > 0 ? <div className="level-up-xp">
      <p>{finalGoal - character.xp} XP to level {character.level + 1}</p>
      <div className="level-up-xp-bar" role="progressbar" aria-label={'XP toward level ' + (character.level + 1)}
        aria-valuemin={0} aria-valuemax={finalGoal} aria-valuenow={character.xp} data-filling={!bar.done || undefined}>
        <span key={bar.level} style={{ width: bar.fraction * 100 + '%' }} />
      </div>
      <small>{Math.round(bar.fraction * barGoal)} / {barGoal} XP</small>
    </div> : <p className="level-up-kicker">Max level reached</p>}
    <footer>
      <Button variant="menu" onClick={onOpenCharacter}>Character Sheet</Button>
      <Button variant="menuPrimary" onClick={onClose}>Continue</Button>
    </footer>
  </dialog>;
}
