import type { Sound } from './gameAudio';

export const DECK_WAGER_CURIO_AUDIO: Readonly<Partial<Record<string, {
  map: string;
  cues: readonly (Sound | undefined)[];
}>>> = {
  'uncommon-veiled-wilds-soot-on-the-waterline': { map: 'Marsh', cues: ['remove'] },
  'curio-an-unserved-verdict': { map: 'Cathedral Nave', cues: [undefined, 'remove'] },
  'curio-counterfeit-clemency': { map: 'Cathedral Nave', cues: [undefined, 'burnTickA'] },
  'curio-the-debt-kiln': { map: 'Volcanic Pass', cues: ['burnTickA'] },
  'curio-shadow-melt-hook': { map: 'Mountain Pass', cues: ['burnTickA'] },
  'curio-the-form-after-the-end': { map: 'Cathedral Nave', cues: [undefined, 'remove'] },
  'curio-absolution-in-wax': { map: 'Cathedral Nave', cues: ['remove'] },
  'curio-the-empty-peg': { map: 'Wayside Road', cues: ['remove'] },
  'curio-the-empty-scabbard': { map: 'Ancient Ruins', cues: ['remove'] },
};
