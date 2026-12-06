import { CAMPAIGN_REGION_NAMES } from '../../../shared/game/regionBalance.ts';

/** Stable filenames follow the canonical campaign region order. */
const REGION_CAMPFIRE_SLUGS = CAMPAIGN_REGION_NAMES.map(name => name.toLowerCase().replaceAll(' ', '-'));

export function regionalCampfireArt(
  artByPath: Readonly<Record<string, string>>,
  regionIndex: number | undefined,
): string | undefined {
  const slug = regionIndex === undefined ? undefined : REGION_CAMPFIRE_SLUGS[regionIndex];
  return slug ? artByPath['../../assets/terrain/respite/' + slug + '.webp'] : undefined;
}
