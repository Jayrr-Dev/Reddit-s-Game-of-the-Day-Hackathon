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
  /** True while this tab plays by normal player rules; the checkbox mirrors it. */
  playerView: boolean;
  onPlayerViewChange: (enabled: boolean) => void;
  conquestEnabled: boolean;
  onConquestChange: (enabled: boolean) => void;
  endlessRun: boolean;
  onEndlessRunChange: (enabled: boolean) => void;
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

// --- FLAG ROW ---
interface FlagRowProps { label: string; checked: boolean; disabled: boolean; onToggle: (enabled: boolean) => void | Promise<void> }

/** One full-width feature flag bar: label on the left, checkbox on the right. */
const FlagRow = ({ label, checked, disabled, onToggle }: FlagRowProps) => (
  <label className="flex w-full cursor-pointer items-center justify-between gap-3 rounded border border-edge px-3 py-2 text-sm text-ink">
    <span>{label}</span>
    <input type="checkbox" className="size-4 shrink-0 accent-[var(--color-accent)]" checked={checked}
      disabled={disabled} onChange={(event) => void onToggle(event.currentTarget.checked)} />
  </label>
);

// --- COMPONENT ---
/** Renders the Dev sheet with its tabs; onClose returns to the menu. */
export const DevPanel = ({ onClose, conquestEnabled, onConquestChange, endlessRun, onEndlessRunChange, playerView, onPlayerViewChange }: DevPanelProps) => {
  const [tab, setTab] = useState<DevTab>('sounds');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  /** Save first so the checkbox always shows the confirmed state. */
  const saveFlag = async (save: () => Promise<void>) => {
    setSaving(true);
    setError('');
    try {
      await save();
    } catch {
      setError('Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };
  const toggleConquest = (enabled: boolean) => saveFlag(async () => onConquestChange((await apiClient.saveFeatureFlags({ conquestEnabled: enabled })).conquestEnabled));
  const toggleEndlessRun = (enabled: boolean) => saveFlag(async () => onEndlessRunChange((await apiClient.saveEndlessRun({ endlessRun: enabled })).endlessRun));
  return (
    <MenuPanel title="Developer tools" onClose={onClose} hideTitle wide roomy inlineBack>
      <div className="flex w-full shrink-0 items-start gap-2 sm:items-center">
        <IconButton icon="back" label="Back to main menu" onClick={onClose} />
        <TabBar ids={DEV_TABS} labels={DEV_TAB_LABELS} tab={tab} onTab={setTab} className="min-w-0 flex-1 max-[640px]:flex! max-[640px]:flex-wrap max-[640px]:[&>button]:min-w-[56px] max-[640px]:[&>button]:flex-1" />
      </div>
      <div key={tab} className="training-entries w-full" role="tabpanel" aria-label={DEV_TAB_LABELS[tab]}>
        {tab === 'flags' ? <div className="col-span-full flex w-full flex-col gap-2">
          {[{ id: 'conquest', label: 'Enable Story Mode for all players', checked: conquestEnabled, onToggle: toggleConquest },
            { id: 'endlessRun', label: 'Enable Endless Run for all players', checked: endlessRun, onToggle: toggleEndlessRun },
            ].map((flag) => <FlagRow key={flag.id} {...flag} disabled={saving || playerView} />)}
          {/* Player View: tick for normal player rules in this tab, untick to return to Admin View. Server flags lock while it is on (admin rights are off). */}
          <FlagRow label="Player View (normal player rules in this tab)" checked={playerView} disabled={saving} onToggle={onPlayerViewChange} />
          {error && <p role="alert" className="text-xs text-ink">{error}</p>}
        </div> : DEV_TAB_VIEWS[tab]()}
      </div>
    </MenuPanel>
  );
};
