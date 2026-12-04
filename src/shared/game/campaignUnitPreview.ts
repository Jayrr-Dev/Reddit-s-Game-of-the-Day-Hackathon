import { BASE_UNIT_STATS_CONQUEST_VERSION, buildAreaBattles, conquestStops, storyWaveMight } from './conquestAreas.ts';
import { getHero, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { summonedMightOf } from './heroPhases.ts';
import { campaignRegionBackdropName } from './routeLocation.ts';
import { bandedGildedMight } from './gildedBossMight.ts';
import { hasTunedStats, tunedBossMight, tunedRegionFor } from './regionalEncounterBalance.ts';

export type UnitCampaignPreview = {
  region: number;
  label: string;
  might: number;
  map: string | undefined;
  kind: 'city' | 'capital' | 'summon' | 'reinforcement' | 'secret';
};

let previews: Map<HeroId, readonly UnitCampaignPreview[]> | undefined;

// --- WAVE MIGHT ---
/**
 * The previews read an older (version 4) wave layout, so its wave might is a
 * legacy number. New runs give a boss wave its lead's tuned might. A unit
 * whose HP and damage the region tunes already carries its power band, so it
 * shows at might 1; stacking the legacy might on top over-scaled escorts like
 * the Horned Sentinel (x3.95 might = x15.6 power). Untuned guests (the Sins,
 * a visiting dragon) still fight at the legacy wave might, as in new runs.
 */
function currentWaveMight(id: HeroId, lead: HeroId, region: number, issuedMight: number): number {
  const tuning = tunedRegionFor(region);
  if (tuning !== undefined) return tunedBossMight(tuning, lead) ?? (hasTunedStats(tuning, id) ? 1 : issuedMight);
  // Untuned Gilded Lowlands: show the might new runs give its bosses.
  return bandedGildedMight(id, region, issuedMight);
}

/** Use real campaign waves, never the raw scale before encounter modifiers. */
function buildPreviews() {
  const byUnit = new Map<HeroId, UnitCampaignPreview[]>();
  const add = (id: HeroId, region: number, detail: string, issuedMight: number, kind: UnitCampaignPreview['kind'], map: string | undefined, lead: HeroId = id) => {
    const might = kind === 'summon' ? issuedMight : currentWaveMight(id, lead, region, issuedMight);
    const label = CAMPAIGN_REGION_NAMES[region] + ' · ' + detail;
    const unit = byUnit.get(id) ?? [];
    if (!unit.some(entry => entry.label === label)) unit.push({ region, label, might, kind, map });
    byUnit.set(id, unit);
  };
  for (const [region, roster] of REGIONAL_UNIT_IDS.entries()) {
    const capital = (region + 1) * STOPS_PER_REGION;
    const day = 'training-reference';
    const sites = conquestStops(day, capital - 1, 0, 4, true);
    for (const [option, { site }] of sites.entries()) {
      if (site?.kind !== 'city') continue;
      const plans = buildAreaBattles(site, day, capital - 1, option, 4);
      const main = plans.find(plan => plan.finish === 'location-boss')?.waves.at(-1);
      if (!main?.might) continue;
      for (const id of main.heroIds) add(id, region, site.name, main.might, 'city', site.map, main.heroIds[0]);
    }

    const sample = new Map<HeroId, number[]>();
    for (let seed = 0; seed < 5; seed++) {
      const key = day + ':' + seed;
      for (const branch of [0, 1] as const) {
        const site = conquestStops(key, capital, branch, 4)[0]?.site;
        if (!site) continue;
        for (const plan of buildAreaBattles(site, key, capital, 0, 4)) {
          for (const [index, wave] of plan.waves.entries()) {
            if (!wave.might) continue;
            if (plan.finish === 'region-boss' && index === plan.waves.length - 1) {
              for (const id of wave.heroIds) {
                add(id, region, 'Capital boss', wave.might, 'capital', site.map, wave.heroIds[0]);
                const hero = getHero(id);
                for (const move of hero.moves) {
                  for (const effect of move.effects) {
                    if (effect.kind === 'summon') add(effect.heroId, region, 'Capital summon',
                      summonedMightOf(id, effect.heroId, currentWaveMight(id, id, region, wave.might) * (hero.innateMight ?? 1), true), 'summon', site.map);
                  }
                }
              }
              continue;
            }
            for (const id of new Set(wave.heroIds)) {
              const values = sample.get(id) ?? [];
              values.push(storyWaveMight(plan, index, capital, BASE_UNIT_STATS_CONQUEST_VERSION));
              sample.set(id, values);
            }
          }
        }
      }
    }
    for (const id of new Set(Object.values(roster).flat() as HeroId[])) {
      const values = sample.get(id)?.sort((a, b) => a - b);
      const might = values?.[Math.floor(values.length / 2)];
      if (might !== undefined) add(id, region, 'Reinforcement', might, 'reinforcement', campaignRegionBackdropName(region));
    }
    const secret = conquestStops(day, capital - 2, 0, 4, true).find(stop => stop.site?.kind === 'secret');
    if (secret?.site) {
      const boss = buildAreaBattles(secret.site, day, capital - 2, 2, 4).find(plan => plan.finish === 'secret-boss')?.waves[0];
      if (boss?.might) for (const id of boss.heroIds) add(id, region, secret.site.name, boss.might, 'secret', secret.site.map, boss.heroIds[0]);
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
