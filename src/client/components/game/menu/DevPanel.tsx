// ===================================================================
// DEV PANEL
// The admin-only Dev sheet on the title screen: reference tabs that are
// not part of the game (sounds, assets, equipment, and the
// magic circle generator). The menu
// only opens it for admins; feature flags are saved by the server.
// ===================================================================

import { useState, type ReactNode } from 'react';
import { apiClient } from '../../../lib/apiClient';
import { MenuPanel } from './MenuPanel';
import { SoundLibrary } from './SoundLibrary';
import { AssetLibrary } from './AssetLibrary';
import { EquipmentLibrary } from './EquipmentLibrary';
import { ArtifactLibrary } from './ArtifactLibrary';
import { EventLibrary } from './EventLibrary';
import { QuestLibrary } from './QuestLibrary';
import { MagicCircleLab } from './MagicCircleLab';
import { IconButton } from '../../ui/IconButton';
import { TabBar } from '../../ui/TabBar';
import { SectionHeading } from '../SectionHeading';

// --- TYPES ---
type LibraryTab = 'sounds' | 'assets' | 'equipment' | 'artifacts' | 'events' | 'quests' | 'circle';
type DevTab = LibraryTab | 'flags';
type DevPanelProps = {
  onClose: () => void;
  onEnterPlayerView?: () => void;
  conquestEnabled: boolean;
  onConquestChange: (enabled: boolean) => void;
};

// --- CONSTANTS ---
const DEV_TABS: readonly DevTab[] = ['sounds', 'assets', 'equipment', 'artifacts', 'events', 'quests', 'circle', 'flags'];
const DEV_TAB_LABELS: Record<DevTab, string> = { sounds: 'Sounds', assets: 'Assets', equipment: 'Equipment', artifacts: 'Artifacts', events: 'Events', quests: 'Quests', circle: 'Magic Circle', flags: 'Feature Flags' };

/** Each tab's content. */
const DEV_TAB_VIEWS: Record<LibraryTab, () => ReactNode> = {
  sounds: () => <SoundLibrary renderHeading={renderHeading} />,
  assets: () => <AssetLibrary renderHeading={renderHeading} />,
  equipment: () => <EquipmentLibrary />,
  artifacts: () => <ArtifactLibrary />,
  events: () => <EventLibrary />,
  quests: () => <QuestLibrary />,
  circle: () => <MagicCircleLab renderHeading={renderHeading} />,
};

/** Draws a library section's heading. */
const renderHeading = (label: string) => <SectionHeading key={label}>{label}</SectionHeading>;

// --- COMPONENT ---
/** Renders the Dev sheet with its tabs; onClose returns to the menu. */
export const DevPanel = ({ onClose, conquestEnabled, onConquestChange, onEnterPlayerView }: DevPanelProps) => {
  const [tab, setTab] = useState<DevTab>('sounds');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  /** Save first so the checkbox always shows the confirmed state. */
  const toggleConquest = async (enabled: boolean) => {
    setSaving(true);
    setError('');
    try {
      const flags = await apiClient.saveFeatureFlags({ conquestEnabled: enabled });
      onConquestChange(flags.conquestEnabled);
    } catch {
      setError('Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <MenuPanel title="Developer tools" onClose={onClose} hideTitle wide roomy inlineBack>
      <div className="flex w-full shrink-0 items-start gap-2 sm:items-center">
        <IconButton icon="back" label="Back to main menu" onClick={onClose} />
        <TabBar ids={DEV_TABS} labels={DEV_TAB_LABELS} tab={tab} onTab={setTab} className="min-w-0 flex-1 max-[640px]:flex! max-[640px]:flex-wrap max-[640px]:[&>button]:min-w-[56px] max-[640px]:[&>button]:flex-1" />
      </div>
      <div key={tab} className="training-entries w-full" role="tabpanel" aria-label={DEV_TAB_LABELS[tab]}>
        {tab === 'flags' ? <>
          <label className="flex items-center gap-2 rounded border border-edge px-3 py-2 text-sm text-ink">
            <input type="checkbox" className="size-4 accent-[var(--color-accent)]" checked={conquestEnabled}
              disabled={saving} onChange={(event) => void toggleConquest(event.currentTarget.checked)} />
            Enable Story Mode for all players
          </label>
          {onEnterPlayerView && <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-edge px-3 py-2 text-sm text-ink">
            <span>Use normal player rules in this tab. The Dev shortcut returns you to Admin View.</span>
            <button type="button" className="rounded border border-accent/50 px-3 py-1.5 text-accent hover:bg-accent/10"
              disabled={saving} onClick={onEnterPlayerView}>Enter Player View</button>
          </div>}
          {error && <p role="alert" className="text-xs text-ink">{error}</p>}
        </> : DEV_TAB_VIEWS[tab]()}
      </div>
    </MenuPanel>
  );
};
