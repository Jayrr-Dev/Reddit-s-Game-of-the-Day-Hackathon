import type { AreaSite } from '../../../shared/game/conquestAreas';
import { MAP_IMAGES, MAP_NAMES } from './combat/Backdrop';
import { EncounterImage, EncounterScene } from './EncounterScene';
import { Button } from '../ui/Button';
import { playBattleStart } from '../../lib/gameAudio';

type EntryChoice = { label: string; onBegin: () => void };
type Props = { site: AreaSite; title: string; choices: readonly EntryChoice[]; onBack: () => void };

/** Bring the destination to life before the player commits to combat. */
export function AreaArrival({ site, title, choices, onBack }: Props) {
  const art = MAP_IMAGES[MAP_NAMES.findIndex(name => name === site.map)] ?? MAP_IMAGES[0];
  return <EncounterScene title={title} kicker="Entering the area" art={art && <EncounterImage src={art} />} fullBleed
    description={<p>{site.flavour}</p>}>
    <div className="area-arrival-actions">
      <Button variant="menu" onClick={onBack}>Back to map</Button>
      {choices.map(choice => <Button key={choice.label} variant="menuPrimary" onClick={() => { playBattleStart(); choice.onBegin(); }}>{choice.label}</Button>)}
    </div>
  </EncounterScene>;
}
