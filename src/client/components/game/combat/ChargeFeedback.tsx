import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './chargeFeedback.css';

const DISPLAY_MS = 1150;

/** Show the Melee bonus in the middle of the screen without covering input. */
export const ChargeFeedback = ({ percent }: { percent: number }) => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;
  return createPortal(
    <div className="charge-feedback" role="status">
      <span>+{percent}% Melee Damage</span>
    </div>,
    document.fullscreenElement ?? document.body,
  );
};
