// ===================================================================
// LOCKED PREVIEW (ATOM)
// Shows locked content blurred under a padlock, so players get a peek
// at what they can unlock. The content can't be tapped or focused; hovering
// or tapping the padlock opens a tooltip that says how to unlock it.
// Unlocked content renders as is.
// ===================================================================

import type { ReactNode } from 'react';
import { Glyph } from './Glyph';
import { Tooltip } from './Tooltip';

// --- CONSTANTS ---
/** The padlock tooltip's title; the hint below it says how to unlock. */
const LOCKED_TITLE = 'Locked';

// --- COMPONENT ---
/** Wraps content in a blurred, inert preview with a padlock when locked. */
export const LockedPreview = ({
  isLocked,
  hint,
  children,
}: {
  isLocked: boolean;
  /** How to unlock it (tooltip and screen reader label). */
  hint: string;
  children: ReactNode;
}) => {
  if (!isLocked) return children;
  return (
    <div className="locked-preview">
      <div className="locked-preview-content" inert aria-hidden="true">
        {children}
      </div>
      <span className="locked-preview-badge">
        <Tooltip content={{ title: LOCKED_TITLE, description: hint }} opensOn="hover-or-tap"
          triggerClassName="locked-preview-trigger">
          <Glyph name="padlock" className="size-5" />
        </Tooltip>
      </span>
    </div>
  );
};
