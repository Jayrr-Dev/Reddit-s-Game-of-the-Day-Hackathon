import type { RunAction, RunState } from '../../../shared/game/run';
import { useGameSettings } from '../../hooks/useGameSettings';
import { SettingsDialog } from './menu/SettingsDialog';
import { MapExpandButton } from './MapExpandButton';
import type { MapHandoff } from '../../lib/mapExpansion';

export type AtlasRunControls = {
  run: RunState;
  onAction: (action: RunAction) => void;
  onMainMenu: () => void;
};

/** Reuses the same preferences as battle without abandoning the conquest. */
export function AtlasSettings({ view, className = 'atlas-settings-gear' }: { view?: MapHandoff | undefined; className?: string }) {
  const { controls } = useGameSettings();
  return <SettingsDialog className={className}>
    <MapExpandButton view={view} />
    {controls}
  </SettingsDialog>;
}
