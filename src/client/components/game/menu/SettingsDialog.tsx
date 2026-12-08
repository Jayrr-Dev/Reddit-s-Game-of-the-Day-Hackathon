import { useId, useRef, type ReactNode } from 'react';
import { IconButton } from '../../ui/IconButton';
import { Button } from '../../ui/Button';
import { MODAL_DIALOG_CLASSES } from '../../ui/ModalDialog';
import { FullScreenButton } from '../FullScreenButton';
import type { MapHandoff } from '../../../lib/mapExpansion';

export function SettingsDialog({ children, className = '', onOpenChange, renderTrigger, mapView }: {
  children: ReactNode; className?: string; onOpenChange?: (open: boolean) => void;
  renderTrigger?: (open: () => void) => ReactNode;
  mapView?: MapHandoff | undefined;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const open = () => { dialog.current?.showModal(); onOpenChange?.(true); };

  return <>
    {renderTrigger ? renderTrigger(open) : <IconButton
      icon="cog"
      label="Settings"
      aria-haspopup="dialog"
      className={className}
      onClick={open}
    />}
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={() => onOpenChange?.(false)}
      className={MODAL_DIALOG_CLASSES}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
    >
      <div className="grid gap-3 p-4">
        <h2 id={titleId} className="font-display text-lg font-black uppercase tracking-wider text-accent">Settings</h2>
        <div className="grid gap-2">{children}</div>
        <FullScreenButton mapView={mapView} />
        <Button variant="menu" onClick={() => dialog.current?.close()}>Done</Button>
      </div>
    </dialog>
  </>;
}
