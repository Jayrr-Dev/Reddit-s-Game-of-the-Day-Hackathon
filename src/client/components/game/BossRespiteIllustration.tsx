import { getHero, type HeroId } from '../../../shared/game/heroes';
import type { RunState } from '../../../shared/game/run';
import { bossArenaOf, fightArenaOf } from '../../content/bossArenas';
import { drawSizeOf } from '../../content/heroLooks';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { MAP_IMAGES, mapIndexOf } from './combat/Backdrop';
import { HeroFigure } from './combat/HeroFigure';

/** Art from the real upcoming encounter, with the area's terrain as an arena fallback. */
export function BossRespiteIllustration({ run, boss }: { run: RunState; boss: HeroId }) {
  const arena = fightArenaOf(run) ?? bossArenaOf([boss]);
  const backdrop = arena?.image ?? MAP_IMAGES[mapIndexOf(run.area?.site.map)] ?? MAP_IMAGES[0];
  return <div className="boss-respite-art" role="img" aria-label={getHero(boss).name + ' awaits'} data-respite-boss={boss}>
    <ProgressiveImg className="encounter-image" src={backdrop} alt="" decoding="async" />
    <div className="boss-respite-art__portrait" aria-hidden="true">
      <HeroFigure heroId={boss} size={drawSizeOf({ heroId: boss })} />
    </div>
  </div>;
}
