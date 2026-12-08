import { useState } from 'react';
import { AbandonRun } from './combat/AbandonRun';
import type { RunAction, RunState } from '../../../shared/game/run';
import { useGameSettings } from '../../hooks/useGameSettings';
import { SettingsDialog } from './menu/SettingsDialog';
import type { MapHandoff } from '../../lib/mapExpansion';

export type AtlasRunControls = {
  run: RunState;
  onAction: (action: RunAction) => void;
  onMainMenu: () => void;
};

/** Reuses battle preferences; only active Daily maps offer an exit from that run. */
export function AtlasSettings({ view, className = 'atlas-settings-gear', onAbandonDaily }: {
  view?: MapHandoff | undefined; className?: string; onAbandonDaily?: (() => void) | undefined;
}) {
  const { controls } = useGameSettings();
  const [open, setOpen] = useState(false);
  return <SettingsDialog className={className} mapView={view ?? {}} onOpenChange={setOpen}>
    {controls}
    {open && onAbandonDaily && <AbandonRun daily onConfirm={onAbandonDaily} />}
  </SettingsDialog>;
}
