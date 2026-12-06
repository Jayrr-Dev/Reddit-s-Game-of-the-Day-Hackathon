import { YULAEL_CONQUEST_VERSION } from './angelknightYulael.ts';
import { WINTERFALL_BOSS_ID, WINTERFALL_STAG_CONQUEST_VERSION } from './winterfallStag.ts';
import { COLOSSUS_CURIO_CONQUEST_VERSION, buildAreaBattles, conquestStops, storyWaveMight } from './conquestAreas.ts';
import { getHero, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { summonedMightOf } from './heroPhases.ts';
import { campaignRegionBackdropName } from './routeLocation.ts';

export type UnitCampaignPreview = {
  region: number;
  label: string;
  might: number;
  map: string | undefined;
  kind: 'city' | 'capital' | 'summon' | 'reinforcement' | 'secret';
};

let previews: Map<HeroId, readonly UnitCampaignPreview[]> | undefined;

/**
 * Previews read the wave layout new runs are issued with. An older layout
 * (version 4) paired legacy wave might with today's regionally tuned stats,
 * which over-scaled units like the Horned Sentinel (x3.95 might = x15.6 power)
 * and showed the Sins and dragons in places new runs never send them.
 */
const PREVIEW_VERSION = COLOSSUS_CURIO_CONQUEST_VERSION;

/** Use real campaign waves, never the raw scale before encounter modifiers. */
function buildPreviews() {
  const byUnit = new Map<HeroId, UnitCampaignPreview[]>();
  const add = (id: HeroId, region: number, detail: string, might: number, kind: UnitCampaignPreview['kind'], map: string | undefined) => {
    const label = CAMPAIGN_REGION_NAMES[region] + ' · ' + detail;
    const unit = byUnit.get(id) ?? [];
    if (!unit.some(entry => entry.label === label)) unit.push({ region, label, might, kind, map });
    byUnit.set(id, unit);
  };
  for (const [region, roster] of REGIONAL_UNIT_IDS.entries()) {
    const capital = (region + 1) * STOPS_PER_REGION;
    const day = 'training-reference';
    const cityVersion = region === 1 ? WINTERFALL_STAG_CONQUEST_VERSION : region === 5 ? YULAEL_CONQUEST_VERSION : PREVIEW_VERSION;
    const sites = conquestStops(day, capital - 1, 0, cityVersion, true);
    for (const [option, { site }] of sites.entries()) {
      if (site?.kind !== 'city') continue;
      const plans = buildAreaBattles(site, day, capital - 1, option, cityVersion);
      const main = plans.find(plan => plan.finish === 'location-boss')?.waves.at(-1);
      if (!main?.might) continue;
      for (const id of main.heroIds) add(id, region, id === WINTERFALL_BOSS_ID ? 'Winterfall' : site.name, main.might, 'city', site.map);
    }

    const sample = new Map<HeroId, number[]>();
    for (let seed = 0; seed < 5; seed++) {
      const key = day + ':' + seed;
      for (const branch of [0, 1] as const) {
        const site = conquestStops(key, capital, branch, PREVIEW_VERSION)[0]?.site;
        if (!site) continue;
        for (const plan of buildAreaBattles(site, key, capital, 0, PREVIEW_VERSION)) {
          for (const [index, wave] of plan.waves.entries()) {
            if (!wave.might) continue;
            if (plan.finish === 'region-boss' && index === plan.waves.length - 1) {
              for (const id of wave.heroIds) {
                add(id, region, 'Capital boss', wave.might, 'capital', site.map);
                const hero = getHero(id);
                for (const move of hero.moves) {
                  for (const effect of move.effects) {
                    if (effect.kind === 'summon') add(effect.heroId, region, 'Capital summon',
                      summonedMightOf(id, effect.heroId, wave.might * (hero.innateMight ?? 1), true), 'summon', site.map);
                  }
                }
              }
              continue;
            }
            for (const id of new Set(wave.heroIds)) {
              const values = sample.get(id) ?? [];
              values.push(storyWaveMight(plan, index, capital, PREVIEW_VERSION));
              sample.set(id, values);
            }
          }
        }
      }
    }
    for (const id of new Set(Object.values(roster).flat() as HeroId[])) {
      const values = sample.get(id)?.sort((a, b) => a - b);
      // Short Story battles sample few waves; an unsampled roster unit still fights at base stats (might 1).
      const might = values?.[Math.floor(values.length / 2)] ?? 1;
      add(id, region, 'Reinforcement', might, 'reinforcement', campaignRegionBackdropName(region));
    }
    const secret = conquestStops(day, capital - 2, 0, PREVIEW_VERSION, true).find(stop => stop.site?.kind === 'secret');
    if (secret?.site) {
      const boss = buildAreaBattles(secret.site, day, capital - 2, 2, PREVIEW_VERSION).find(plan => plan.finish === 'secret-boss')?.waves[0];
      if (boss?.might) for (const id of boss.heroIds) add(id, region, secret.site.name, boss.might, 'secret', secret.site.map);
    }
  }
  return byUnit;
}

/** Capital appearances come first, then the first region the unit appears in. */
export function campaignPreviewsOf(id: HeroId): readonly UnitCampaignPreview[] {
  previews ??= buildPreviews();
  const matches = previews.get(id) ?? [];
  const capital = matches.findIndex(entry => entry.kind === 'capital');
  return capital > 0 ? [matches[capital]!, ...matches.filter((_, index) => index !== capital)] : matches;
}
