import { useState } from 'react';
import { visibleBattleKills } from '../../../../shared/game/battleKills';
import type { CombatState } from '../../../../shared/game/types';
import './kill-banner.css';

type KillCue = { count: number; active: boolean; followUp: boolean };

/** One banner per new kill total. Loading a battle never replays old kills. */
export const KillBanner = ({ combat }: { combat: CombatState }) => {
  const count = visibleBattleKills(combat);
  const [cue, setCue] = useState<KillCue>({ count, active: false, followUp: false });
  if (count !== cue.count) {
    setCue({ count, active: count > cue.count, followUp: cue.active });
  }

  return (
    <div className="battle-kill-banner" role="status" aria-live="polite" aria-atomic="true">
      {cue.active && (
        <div key={cue.count} className="battle-kill-mark" data-follow-up={cue.followUp || undefined}
          data-kill-tier={cue.count >= 10 ? 'massacre' : cue.count >= 5 ? 'high' : cue.count >= 3 ? 'rising' : 'low'}
          onAnimationEnd={event => {
            // The shorter decorative swipe also reports animationend on this element.
            if (event.currentTarget !== event.target || event.animationName === 'battle-kill-swipe') return;
            setCue(previous =>
              previous.count === cue.count ? { ...previous, active: false } : previous);
          }}>
          <span className="sr-only">{cue.count} {cue.count === 1 ? 'kill' : 'kills'}</span>
          <span className="battle-kill-word" aria-hidden="true">KILL</span>
          <strong aria-hidden="true">{cue.count}<small>x</small></strong>
        </div>
      )}
    </div>
  );
};
