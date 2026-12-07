import greed from '../assets/npcs/sin-curio-greed.webp';
import sloth from '../assets/npcs/sin-curio-sloth.webp';
import envy from '../assets/npcs/sin-curio-envy.webp';
import lust from '../assets/npcs/sin-curio-lust.webp';
import pride from '../assets/npcs/sin-curio-pride.webp';
import gluttony from '../assets/npcs/sin-curio-gluttony.webp';
import wrath from '../assets/npcs/sin-curio-wrath.webp';
import greedLair from '../assets/npcs/greed-gilded-vault.webp';
import slothLair from '../assets/npcs/sin-lair-sloth.webp';
import envyLair from '../assets/npcs/sin-lair-envy.webp';
import gluttonyLair from '../assets/npcs/sin-lair-gluttony.webp';
import lustLair from '../assets/npcs/sin-lair-lust.webp';
import prideLair from '../assets/npcs/sin-lair-pride.webp';
import { SIN_CURIO_NAMES, SIN_CURIO_SCENES, type SinCurioScene } from '../../shared/game/sinCurios';

export const SIN_SCENES = {
  greed: { art: greed, name: SIN_CURIO_NAMES.greed },
  sloth: { art: sloth, name: SIN_CURIO_NAMES.sloth },
  envy: { art: envy, name: SIN_CURIO_NAMES.envy },
  lust: { art: lust, name: SIN_CURIO_NAMES.lust },
  pride: { art: pride, name: SIN_CURIO_NAMES.pride },
  gluttony: { art: gluttony, name: SIN_CURIO_NAMES.gluttony },
  wrath: { art: wrath, name: SIN_CURIO_NAMES.wrath },
} satisfies Record<SinCurioScene, { art: string; name: string }>;

/** Maps catalogue art keys to the same Sin IDs used by live encounters. */
export function sinFromRoomArt(art: string): SinCurioScene | undefined {
  return SIN_CURIO_SCENES.find(sin => art === 'sin-' + sin);
}

/** Keep live and developer opening hosts in the same order for seeded encounters. */
export const HELL_HOSTS = [
  { id: 'pride', name: SIN_CURIO_NAMES.pride, lair: 'The Pinnacle of All that is Strong.', line: 'The last Lord of Sin asked for an army. Thou hast not even asked for a sword.', backdrop: prideLair, focus: '33%', side: 'left' },
  { id: 'greed', name: 'Greed', lair: 'The Gilded Vault', line: 'The old lord paid to come back. I wonder what thou wouldst pay to stay.', backdrop: greedLair, focus: '22%', side: 'left' },
  { id: 'lust', name: 'Lust', lair: 'Pavilion of Red Vows', line: 'There is one name I could speak to make thee turn. I think I shall keep it.', backdrop: lustLair, focus: '66%', side: 'right' },
  { id: 'envy', name: 'Envy', lair: 'Gallery of Borrowed Crowns', line: 'They took everything from thee. And yet thou hast something I cannot touch.', backdrop: envyLair, focus: '31%', side: 'left' },
  { id: 'gluttony', name: 'Gluttony', lair: 'The Empty Feast', line: 'The dead come back hungry. Thou camest back with the same hunger.', backdrop: gluttonyLair, focus: '73%', side: 'right' },
  { id: 'sloth', name: 'Sloth', lair: 'The Stillstone Dais', line: 'Seven hundred years, the old lord held that seat. Thou hast not sat once.', backdrop: slothLair, focus: '55%', side: 'center' },
] as const;

const LAIRS = import.meta.glob<string>('../assets/npcs/sin-lair-empty-*.webp', { eager: true, query: '?url', import: 'default' });

/** Select the opening's clean plate, not the mid-run encounter room. */
export function openingLairPlate(sin: SinCurioScene): string | undefined {
  return LAIRS[`../assets/npcs/sin-lair-empty-${sin}.webp`];
}

// --- EARTHSIDE CURIO SHOPS ---
const REGIONAL_PLATES = import.meta.glob<string>('../assets/npcs/sin-region-*.webp', {
  eager: true, query: '?url', import: 'default',
});

// Stage coordinates are measured from the generated art, with y measured from its top edge.
const REGIONAL_STAGE = {
  greed: { x: 73, y: 89, cover: 56.28 },
  sloth: { x: 73, y: 91, cover: 56.28 },
  envy: { x: 73, y: 88, cover: 56.28 },
  pride: { x: 72, y: 88, cover: 56.28 },
  gluttony: { x: 67, y: 84, cover: 40 },
  lust: { x: 68, y: 83, cover: 40 },
} satisfies Record<Exclude<SinCurioScene, 'wrath'>, { x: number; y: number; cover: number }>;

/** Resolve an Earthside shop without changing the opening lair or secret arena. */
export function regionalSinPlate(sin: SinCurioScene) {
  if (sin === 'wrath') return undefined;
  const art = REGIONAL_PLATES[`../assets/npcs/sin-region-${sin}.webp`];
  return art ? { art, ...REGIONAL_STAGE[sin] } : undefined;
}