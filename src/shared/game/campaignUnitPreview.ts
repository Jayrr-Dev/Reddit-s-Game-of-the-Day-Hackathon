import { WINTERFALL_BOSS_ID } from './winterfallStag.ts';
import { LATEST_CONQUEST_VERSION, buildAreaBattles, conquestStops, isCampaignArchangelRegion, storyWaveMight } from './conquestAreas.ts';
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
  siteName?: string;
  kind: 'city' | 'capital' | 'summon' | 'reinforcement' | 'secret' | 'escort';
};

let previews: Map<HeroId, readonly UnitCampaignPreview[]> | undefined;

/**
 * Previews read the wave layout new runs are issued with. An older layout
 * (version 4) paired legacy wave might with today's regionally tuned stats,
 * which over-scaled units like the Horned Sentinel (x3.95 might = x15.6 power)
 * and showed the Sins and dragons in places new runs never send them.
 */
const PREVIEW_VERSION = LATEST_CONQUEST_VERSION;

/** Use real campaign waves, never the raw scale before encounter modifiers. */
function buildPreviews() {
  const byUnit = new Map<HeroId, UnitCampaignPreview[]>();
  const add = (id: HeroId, region: number, detail: string, might: number, kind: UnitCampaignPreview['kind'], map: string | undefined, siteName?: string) => {
    const label = CAMPAIGN_REGION_NAMES[region] + ' · ' + detail;
    const unit = byUnit.get(id) ?? [];
    if (!unit.some(entry => entry.label === label)) unit.push({ region, label, might, kind, map, ...(siteName && { siteName }) });
    byUnit.set(id, unit);
  };
  for (const [region, roster] of REGIONAL_UNIT_IDS.entries()) {
    const capital = (region + 1) * STOPS_PER_REGION;
    const day = 'training-reference';
    const sites = conquestStops(day, capital - 1, 0, PREVIEW_VERSION, true);
    for (const [option, { site }] of sites.entries()) {
      if (site?.kind !== 'city') continue;
      const plans = buildAreaBattles(site, day, capital - 1, option, PREVIEW_VERSION);
      const battle = plans.find(plan => plan.finish === 'location-boss');
      if (!battle || !site.cityBoss) continue;
      const finalIndex = battle.waves.length - 1;
      const might = storyWaveMight(battle, finalIndex, capital - 1, PREVIEW_VERSION);
      const name = site.cityBoss === WINTERFALL_BOSS_ID ? 'Winterfall' : site.name;
      for (const id of battle.waves[finalIndex]?.heroIds ?? []) {
        const lead = id === site.cityBoss;
        add(id, region, lead ? name : name + ' escort', might, lead ? 'city' : 'escort', site.map, lead ? site.name : undefined);
      }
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
              const lead = wave.heroIds[0];
              for (const id of new Set(wave.heroIds)) {
                const boss = id === lead;
                add(id, region, boss ? 'Capital boss' : 'Capital escort', wave.might, boss ? 'capital' : 'escort', site.map);
                if (!boss) continue;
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
    const stops = conquestStops(day, capital - 2, 0, PREVIEW_VERSION, true);
    const secretIndex = stops.findIndex(stop => stop.site?.kind === 'secret');
    const secret = stops[secretIndex]?.site;
    if (secret?.secretBoss) {
      const battle = buildAreaBattles(secret, day, capital - 2, secretIndex, PREVIEW_VERSION).find(plan => plan.finish === 'secret-boss');
      if (battle) {
        const finalIndex = battle.waves.length - 1;
        const might = storyWaveMight(battle, finalIndex, capital - 2, PREVIEW_VERSION);
        for (const id of battle.waves[finalIndex]?.heroIds ?? []) {
          const lead = id === secret.secretBoss;
          add(id, region, lead ? secret.name : secret.name + ' escort', might, lead ? 'secret' : 'escort', secret.map);
        }
      }
    }
  }
  for (const entries of byUnit.values()) entries.sort((a, b) => PREVIEW_ORDER[a.kind] - PREVIEW_ORDER[b.kind] || a.region - b.region);
  return byUnit;
}

export function campaignPreviewRank(preview: UnitCampaignPreview | undefined): string | undefined {
  if (preview?.kind === 'city') return 'City Boss';
  if (preview?.kind === 'capital') return isCampaignArchangelRegion(preview.region, PREVIEW_VERSION) ? 'Final Boss' : 'Region Boss';
  if (preview?.kind === 'secret') return 'Secret Boss';
  return undefined;
}

const PREVIEW_ORDER: Record<UnitCampaignPreview['kind'], number> = {
  city: 0, capital: 1, secret: 2, reinforcement: 3, summon: 4, escort: 5,
};

/** Prefer fights the unit leads; other Story appearances stay selectable. */
export function campaignPreviewsOf(id: HeroId): readonly UnitCampaignPreview[] {
  previews ??= buildPreviews();
  return previews.get(id) ?? [];
}
