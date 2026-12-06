export const KEMOR_NAME = 'K̴̮̇e̵̋̈m̴͂͌o̸̐̚r̶';
export const KEMOR_TITLE = 'Prince of the Corrupted Sun';
export const KEMOR_MOVES = {
  punch: 'Iron Fist',
  kick: 'Hellstep',
  soar: 'Black Wings',
  land: 'Ashfall',
  palm: 'Ember Palm',
} as const;
// The five-move preview rotation ends with Ember Palm. The sky is visual only.
export const KEMOR_SUN_REVEAL_INDEX = Object.keys(KEMOR_MOVES).length;
