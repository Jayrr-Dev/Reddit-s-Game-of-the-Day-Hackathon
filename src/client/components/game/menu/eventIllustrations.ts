const plates = import.meta.glob<string>('../../../assets/terrain/event-plates/*.{webp,png,jpg,jpeg}', {
  eager: true,
  import: 'default',
  query: '?url',
});

const byStem = new Map<string, string>();
for (const [file, url] of Object.entries(plates)) {
  const stem = file.slice(file.lastIndexOf('/') + 1, file.lastIndexOf('.'));
  if (!byStem.has(stem) || file.endsWith('.webp')) byStem.set(stem, url);
}

/** Keep approved originals as fallbacks while sharing replacements across live scenes and previews. */
const lowlandPlates = import.meta.glob<string>('../../../assets/terrain/lowlands-*-v2.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});
const lowlandStems: Readonly<Record<string, string>> = {
  'benny-in-the-well': 'lowlands-benny-well-v2',
  'vault-cache': 'lowlands-main-cache-v2',
  'curio-copper-rain': 'lowlands-copper-rain-v2',
  'curio-the-toll-snail': 'lowlands-toll-snail-v2',
  'curio-the-bakers-bell': 'lowlands-bakers-bell-v2',
  'curio-the-borrowed-dawn': 'lowlands-borrowed-dawn-v2',
  'curio-a-crown-for-the-mud': 'lowlands-crown-mud-v2',
};

// Preserve the original plates while giving the corruption trail its own art.
const corruptedPlates = import.meta.glob<string>('../../../assets/terrain/event-plates/corruption/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function eventIllustration(stem: string): string | undefined {
  const corrupted = corruptedPlates['../../../assets/terrain/event-plates/corruption/' + stem + '.webp'];
  if (corrupted) return corrupted;
  // Keep the older painted wheel intact as a fallback.
  if (stem === 'rare-global-pale-dealers-wheel') return byStem.get(stem + '-live') ?? byStem.get(stem);
  const replacement = lowlandStems[stem];
  return (replacement ? lowlandPlates['../../../assets/terrain/' + replacement + '.webp'] : undefined) ?? byStem.get(stem);
}

export function draftEventIllustration(id: string): string | undefined {
  return eventIllustration(id.replace(/^(regional|global)-draft-/, ''));
}
