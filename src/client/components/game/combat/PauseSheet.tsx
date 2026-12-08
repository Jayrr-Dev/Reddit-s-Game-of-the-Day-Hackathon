// ===================================================================
// PAUSE SHEET
// The pause screen, centred over the whole game: the run's name and
// score, its actions (Abandon run, Back) on top, and the settings below
// as real controls in their own panel, not behind a corner gear.
// ===================================================================

import type { ReactNode } from 'react';
import { Button } from '../../ui/Button';
import { FullScreenButton } from '../FullScreenButton';
import './pauseSheet.css';

// --- TYPES ---
type PauseProps = {
  where: string;
  score: number;
  scoreUnit: string;
  actions?: ReactNode;
  /** The settings controls (volume sliders, toggles), shown inline. */
  settings: ReactNode;
  onClose: () => void;
};

// --- COMPONENT ---
/** Run actions first, then the settings themselves, all in one centred column. */
export function PauseSheet({ where, score, scoreUnit, actions, settings, onClose }: PauseProps) {
  return <section role="dialog" aria-label="Paused" className="run-menu-panel pause-sheet fixed inset-0 z-40">
    <div className="pause-sheet-body">
      <header className="grid gap-1 text-center">
        <h2 className="font-display text-xl font-black uppercase tracking-widest text-accent">Paused</h2>
        <p className="text-sm text-ink">{where}</p>
        <p className="font-display text-2xl font-black text-accent">{score} {scoreUnit}</p>
      </header>
      <div className="pause-sheet-actions">
        {actions}
        <Button variant="menu" onClick={onClose}>Back</Button>
      </div>
      <section className="pause-sheet-settings" aria-label="Settings">
        <h3 className="font-display text-sm font-black uppercase tracking-wider text-accent">Settings</h3>
        {/* Same shared control as the Settings dialog: Reddit expanded mode in a post, browser fullscreen locally. */}
        <div className="grid gap-2"><FullScreenButton />{settings}</div>
      </section>
    </div>
  </section>;
}
