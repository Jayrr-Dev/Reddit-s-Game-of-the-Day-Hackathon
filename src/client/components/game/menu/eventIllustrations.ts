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

export function eventIllustration(stem: string): string | undefined {
  return byStem.get(stem);
}

export function draftEventIllustration(id: string): string | undefined {
  return eventIllustration(id.replace(/^(regional|global)-draft-/, ''));
}
