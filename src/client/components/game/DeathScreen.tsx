// --- DEFEAT TRANSITION ---
import { playSound } from '../../lib/gameAudio';
import { useEffect, useId, useRef } from 'react';
import { Button } from '../ui/Button';
import { Glyph } from '../ui/Glyph';
import beforeFallSplash from '../../assets/terrain/event-plates/wraith-before-the-fall.webp';
import './deathScreen.css';

type DeathScreenProps = {
  onContinue: () => void;
  buttonLabel?: string;
  title?: string;
  epitaph?: string;
  showSplash?: boolean;
};

/** Holds focus above the final battlefield until the player chooses to continue. */
export const DeathScreen = ({
  onContinue,
  buttonLabel = 'Continue',
  title = 'You have fallen',
  epitaph = "You’re being sent back to hell.",
  showSplash = false,
}: DeathScreenProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const epitaphId = useId();
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    let stopCue: (() => void) | undefined;
    const frame = requestAnimationFrame(() => {
      if (node?.open) stopCue = playSound('deathScreen', 1, .94);
    });
    return () => {
      cancelAnimationFrame(frame);
      stopCue?.();
      node?.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="death-screen"
      aria-labelledby={headingId}
      aria-describedby={epitaphId}
      onCancel={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <div className={showSplash ? 'death-script death-script--splash' : 'death-script'}>
        {showSplash && (
          <div className="death-splash" aria-hidden="true">
            <img src={beforeFallSplash} alt="" width="1100" height="619" />
          </div>
        )}
        <div className="death-script-content">
          <div className="death-device" aria-hidden="true">
            <i />
            <Glyph name="crown" className="death-crown" />
            <i />
          </div>
          <h1 id={headingId}>{title}</h1>
          <p id={epitaphId}>{epitaph}</p>
          <Button variant="menuPrimary" onClick={onContinue}>
            {buttonLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
};
