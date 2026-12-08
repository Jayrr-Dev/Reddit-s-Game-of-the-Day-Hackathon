/** Once the active storm has started, healing doesn't clear the sky. */
export function rioStormActive(alreadyStorming: boolean, hp: number, maxHp: number): boolean {
  return hp > 0 && maxHp > 0 && (alreadyStorming || hp * 2 <= maxHp);
}
