import type { HeroId } from '../../shared/game/heroes';

const regionalSprites = import.meta.glob('../assets/heroes/regions/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const artNameOf = (id: HeroId): string => id.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());

export const regionalSpriteOf = (id: HeroId): string | undefined =>
  regionalSprites[`../assets/heroes/regions/${artNameOf(id)}.webp`];
