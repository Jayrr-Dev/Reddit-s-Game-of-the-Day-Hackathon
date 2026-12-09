// --- MAP NODE LEGEND ---
import { useEffect, useRef, useState } from 'react';
import { BATTLE_TRIAL_NAMES, BATTLE_TRIAL_WAVES, type BattleTrial } from '../../../shared/constants/battleTrials';
import { MAP_VISIT_LABELS, type MapVisitKind } from '../../../shared/game/mapVisits';
import { UNKNOWN_STOP_CLUE } from '../../../shared/game/unknownStops';
import { Button } from '../ui/Button';
import { Glyph } from '../ui/Glyph';
import { MapVisitIcon } from './MapVisitIcon';
import skirmishArt from '../../assets/ui/map-skirmish.svg';
import challengeArt from '../../assets/ui/map-challenge.svg';
import gauntletArt from '../../assets/ui/map-gauntlet.svg';
import siegeArt from '../../assets/ui/map-siege.svg';
import openDoorArt from '../../assets/ui/map-door-open.svg';
import lockedDoorArt from '../../assets/ui/map-door-locked.svg';

type LegendNode = MapVisitKind | BattleTrial | 'skirmish' | 'entrance' | 'exit';
type LegendEntry = { title: string; copy: string; kind: LegendNode; waves?: number };

const ENTRIES: readonly LegendEntry[] = [
  { kind: 'boss', title: MAP_VISIT_LABELS.boss, copy: 'Defeat the boss to clear the encounter. Use a Respite to prepare if one is available.' },
  { kind: 'fight', title: MAP_VISIT_LABELS.fight, copy: 'Defeat every wave to clear the stop and continue along the route.' },
  { kind: 'skirmish', title: 'Skirmish', copy: 'An optional fight. Win it to take its rewards or open the stop it guards.' },
  { kind: 'challenge', title: BATTLE_TRIAL_NAMES.challenge, waves: BATTLE_TRIAL_WAVES.challenge, copy: 'Defeat an Officer or Elite and any supporting units.' },
  { kind: 'gauntlet', title: BATTLE_TRIAL_NAMES.gauntlet, waves: BATTLE_TRIAL_WAVES.gauntlet, copy: 'Fight through two squads, then defeat an Officer or Elite in the final wave.' },
  { kind: 'siege', title: BATTLE_TRIAL_NAMES.siege, waves: BATTLE_TRIAL_WAVES.siege, copy: 'Face an Elite in wave 3, a regular squad in wave 4, then an Officer with Ballistas in wave 5.' },
  { kind: 'curio', title: MAP_VISIT_LABELS.curio, copy: 'Explore an optional encounter. Your choices can bring rewards or costs.' },
  { kind: 'shop', title: MAP_VISIT_LABELS.shop, copy: 'Spend Gold on what the merchant offers. Some shops are guarded.' },
  { kind: 'building', title: MAP_VISIT_LABELS.building, copy: 'Enter for a service or an encounter. In some villages, entering commits you to that route.' },
  { kind: 'rest', title: MAP_VISIT_LABELS.rest, copy: 'Rest to heal, explore the stop, or manage your stash where available.' },
  { kind: 'respite', title: MAP_VISIT_LABELS.respite, copy: 'A rest stop before a boss fight. Recover and prepare before moving on.' },
  { kind: 'unknown', title: MAP_VISIT_LABELS.unknown, copy: UNKNOWN_STOP_CLUE },
  { kind: 'entrance', title: 'Entrance', copy: 'The doorway into this area. Some entrances offer a choice of routes.' },
  { kind: 'exit', title: 'Exit', copy: 'Leave the area when the route is open.' },
];

const ICON_ART: Partial<Record<LegendNode, string>> = {
  skirmish: skirmishArt, challenge: challengeArt, gauntlet: gauntletArt, siege: siegeArt,
  entrance: openDoorArt, exit: lockedDoorArt,
};

/** Reuse the same node artwork shown on the map. */
function NodeIcon({ entry }: { entry: LegendEntry }) {
  const art = ICON_ART[entry.kind];
  if (art) return <img src={art} alt="" />;
  return entry.kind in MAP_VISIT_LABELS ? <MapVisitIcon kind={entry.kind as MapVisitKind} /> : null;
}

/** One card switches between the node grid and a description without moving the map. */
export function MapNodeLegend() {
  const [opened, setOpened] = useState<LegendEntry>();
  const back = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef<LegendNode>(undefined);

  useEffect(() => {
    if (opened) back.current?.focus({ preventScroll: true });
    else if (previous.current) grid.current?.querySelector<HTMLButtonElement>('[data-node="' + previous.current + '"]')?.focus({ preventScroll: true });
  }, [opened]);

  return <div className="map-node-legend local-area-popover-content">
    <header className="map-node-legend-header">
      {opened && <button type="button" ref={back} className="map-node-back" aria-label="Back to map nodes" title="Back" onClick={() => setOpened(undefined)}>
        <Glyph name="back" />
      </button>}
      <strong>{opened ? <><NodeIcon entry={opened} />{opened.title}</> : 'Map Nodes'}</strong>
    </header>
    {opened ? <div className="map-node-description" aria-live="polite">
      <p>{opened.copy}</p>
      {opened.waves && <span className="local-area-fight-waves map-node-wave-count">{opened.waves} {opened.waves === 1 ? 'wave' : 'waves'}</span>}
    </div> : <div className="map-visit-legend" ref={grid}>
      {ENTRIES.map(entry => <Button variant="menu" key={entry.kind} data-node={entry.kind} className="map-node-choice"
        onClick={() => { previous.current = entry.kind; setOpened(entry); }}>
        <NodeIcon entry={entry} /><span>{entry.title}</span>
      </Button>)}
    </div>}
  </div>;
}
