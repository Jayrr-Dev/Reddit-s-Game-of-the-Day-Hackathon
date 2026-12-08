// --- DIALOGUE STEP ---
// Where a multi-beat speech bubble is: which beat, and whether that beat has finished typing.
export interface DialogueStep { index: number; typed: boolean }

/**
 * TAP THE DIALOGUE: the first tap finishes a beat that is still typing;
 * the next tap moves to the following beat. The last beat stays put.
 */
export function tapDialogue(step: DialogueStep, beatCount: number): DialogueStep {
  if (!step.typed) return { ...step, typed: true };
  if (step.index >= beatCount - 1) return step;
  return { index: step.index + 1, typed: false };
}
