// ===================================================================
// USE BOSS ENTRANCE
// Notices a boss taking the field for the first time and plays its
// entrance for BOSS_ENTRANCE_MS (see BossEntrance and the boss's own
// arrival in HeroOnField). A tap skips it: the overlay goes, and the
// boss's arrival jumps to its end.
// ===================================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HeroUnit } from '../../shared/game/types';
import { BOSS_ENTRANCE_MS, BOSS_LANDING_MS, bossEntranceOf } from '../content/bossEntrances';
import { bossEntranceActionOf } from '../content/bossIntros';
import { RIO_INTRO_SCREECH, RIO_INTRO_SCREECH_MS, RIO_INTRO_SCREECH_DURATION_MS } from '../content/rioIntroCue';
import { isBoss, type HeroAction } from '../content/heroLooks';

// --- HOOK ---
/** The boss making its entrance now (or null), whether it was skipped, and skip(). */
export const useBossEntrance = (heroes: readonly HeroUnit[], enabled: boolean) => {
  const seenRef = useRef(new Set<number>());
  const [entering, setEntering] = useState<HeroUnit | null>(null);
  const [isSkipped, setIsSkipped] = useState(false);
  const [entranceAction, setEntranceAction] = useState<{ uid: number; action: HeroAction } | null>(null);

  // A BOSS UID NEVER SEEN BEFORE -> ITS ENTRANCE STARTS
  useEffect(() => {
    const newcomer = heroes.find(
      (unit) => isBoss(unit) && !seenRef.current.has(unit.uid)
    );
    heroes.forEach((unit) => seenRef.current.add(unit.uid));
    if (!enabled) { setEntering(null); return; }
    if (!newcomer) return;
    setEntering(newcomer);
    setIsSkipped(false);
  }, [heroes, enabled]);

  // THE ENTRANCE ENDS ON ITS OWN AFTER BOSS_ENTRANCE_MS
  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => setEntering(null), bossEntranceOf(entering.heroId).durationMs ?? BOSS_ENTRANCE_MS);
    return () => window.clearTimeout(timer);
  }, [entering]);

  useEffect(() => {
    if (!entering || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const isRio = entering.heroId === 'grandGriffon';
    const action: HeroAction | null = isRio
      ? { style: 'support', swing: 'slash', isSignature: false, isTwoHanded: false, moveName: RIO_INTRO_SCREECH }
      : bossEntranceActionOf(entering.heroId);
    if (!action) return;
    const landing = bossEntranceOf(entering.heroId).landingMs ?? BOSS_LANDING_MS;
    const start = isRio ? RIO_INTRO_SCREECH_MS : landing + 130;
    const end = isRio ? start + RIO_INTRO_SCREECH_DURATION_MS : landing + 1480;
    const pose = window.setTimeout(() => setEntranceAction({ uid: entering.uid, action }), start);
    const rest = window.setTimeout(() => setEntranceAction(current => current?.uid === entering.uid ? null : current), end);
    return () => { window.clearTimeout(pose); window.clearTimeout(rest); };
  }, [entering]);

  /** Ends the entrance now (a tap on it). */
  const skip = useCallback(() => {
    setEntering(null);
    setIsSkipped(true);
  }, []);

  return useMemo(() => ({
    entering: enabled ? entering : null,
    action: enabled && entering && entranceAction?.uid === entering.uid ? entranceAction.action : null,
    isSkipped: !enabled || isSkipped, skip,
  }), [enabled, entering, entranceAction, isSkipped, skip]);
};
