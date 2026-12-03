export const SHINIGAMI_ID = 'shinigamis-notebook';
export const SHINIGAMI_TITLE = 'Forbidden Fruit';
export const SHINIGAMI_RARITY = 'Legendary';
export const SHINIGAMI_LEAVE = 'Leave';
import { REALM_APPLE } from './items.ts';

export const SHINIGAMI_FLAVOR = "The spirit hasn't blinked. Its gaze rests on the apple between you. The notebook lies open by its foot.";
export const SHINIGAMI_STEAL = 'Steal the notebook';
export const SHINIGAMI_HAND_APPLE = 'Hand an apple';
export const SHINIGAMI_APPLE_FLAVOR = 'His gaze hasn’t left the fruit.';
export const SHINIGAMI_STEAL_FLAVOR = 'A page lifts, though the air is still.';
export const shinigamiAppleReceipt = (runId: string) => ({ id: runId + ':shinigami-apple', item: REALM_APPLE }) as const;
