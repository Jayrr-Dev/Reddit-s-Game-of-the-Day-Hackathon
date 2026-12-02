import { ConfirmDialog } from '../ui/ConfirmDialog';

export function WorldMapExitDialog({ onCancel, onExit }: { onCancel: () => void; onExit: () => void }) {
  return <ConfirmDialog title="Return to main menu?" cancelLabel="Stay on map" confirmLabel="Main menu"
    autoFocusCancel onCancel={onCancel} onConfirm={onExit}>
    <p>You can resume this run from the menu.</p>
  </ConfirmDialog>;
}
