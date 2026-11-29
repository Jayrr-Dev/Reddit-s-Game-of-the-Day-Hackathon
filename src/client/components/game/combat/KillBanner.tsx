import { useState } from 'react';
import { visibleTurnKills } from '../../../../shared/game/battleKills';
import type { CombatState } from '../../../../shared/game/types';
import './kill-banner.css';

type KillCue = { turn: number; count: number; active: boolean; followUp: boolean };

/** Show turn kills without replaying them when a battle loads. */
export const KillBanner = ({ combat }: { combat: CombatState }) => {
  const { turn } = combat;
  const count = visibleTurnKills(combat);
  const [cue, setCue] = useState<KillCue>({ turn, count, active: false, followUp: false });
  if (turn !== cue.turn) {
    setCue({ turn, count, active: count > 0, followUp: false });
  } else if (count !== cue.count) {
    setCue({ turn, count, active: count > cue.count, followUp: cue.active });
  }

  return (
    <div className="battle-kill-banner" role="status" aria-live="polite" aria-atomic="true">
      {cue.active && (
        <div key={cue.turn + ':' + cue.count} className="battle-kill-mark" data-follow-up={cue.followUp || undefined}
          data-kill-tier={cue.count >= 10 ? 'massacre' : cue.count >= 5 ? 'high' : cue.count >= 3 ? 'rising' : 'low'}
          onAnimationEnd={event => {
            // The shorter decorative swipe also reports animationend on this element.
            if (event.currentTarget !== event.target || event.animationName === 'battle-kill-swipe') return;
            setCue(previous =>
              previous.turn === cue.turn && previous.count === cue.count ? { ...previous, active: false } : previous);
          }}>
          <span className="sr-only">{cue.count} {cue.count === 1 ? 'kill' : 'kills'}</span>
          <span className="battle-kill-word" aria-hidden="true">KILL</span>
          <strong aria-hidden="true">{cue.count}<small>x</small></strong>
        </div>
      )}
    </div>
  );
};
