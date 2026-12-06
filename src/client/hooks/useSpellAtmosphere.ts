import { useCallback, useEffect, useRef, useState } from 'react';
import { getCard } from '../../shared/game/cards';
import { sealedTurnsOf, type PendingWaitPlay } from '../../shared/game/combat';
import type { MagicElement } from '../../shared/game/types';
import { playSound } from '../lib/gameAudio';

export type SpellAtmosphereElement = MagicElement | 'arcane';
export type SpellAtmosphereLayer = { element: SpellAtmosphereElement; strength: number; burstId?: number | undefined };

const PULSE_MS = 5600;

export function useSpellAtmosphere(pending: readonly PendingWaitPlay[] | undefined, turn: number, audible: boolean) {
  const [bursts, setBursts] = useState<SpellAtmosphereLayer[]>([]);
  const sequence = useRef(0);
  const expirations = useRef(new Map<SpellAtmosphereElement, number>());

  const raise = useCallback((element: SpellAtmosphereElement, strength: number) => {
    const id = ++sequence.current;
    window.clearTimeout(expirations.current.get(element));
    setBursts(current => [...current.filter(layer => layer.element !== element), { element, strength, burstId: id }]);
    expirations.current.set(element, window.setTimeout(() => {
      expirations.current.delete(element);
      setBursts(current => current.filter(layer => layer.burstId !== id));
    }, PULSE_MS));
  }, []);

  useEffect(() => {
    const timers = expirations.current;
    return () => { timers.forEach(timer => window.clearTimeout(timer)); timers.clear(); };
  }, []);

  const layers = new Map(bursts.map(layer => [layer.element, layer]));
  for (const spell of pending ?? []) {
    const card = getCard(spell.cardId);
    if (card.type !== 'magic' || !card.keywords.includes('channel')) continue;
    const element = card.element ?? 'arcane';
    const current = layers.get(element);
    const channel = Math.max(1, card.cost) + sealedTurnsOf(spell, turn) * .75;
    layers.set(element, { ...current, element, strength: Math.max(channel, current?.strength ?? 0) });
  }

  const lightning = layers.get('lightning')?.strength ?? 0;
  useEffect(() => {
    if (!audible || !lightning) return;
    let timer: number;
    const crackle = () => {
      playSound('shock', .94 + Math.random() * .24, Math.min(.23, .11 + lightning * .018));
      timer = window.setTimeout(crackle, 1900 + Math.random() * 2600);
    };
    timer = window.setTimeout(crackle, 430 + Math.random() * 1550);
    return () => window.clearTimeout(timer);
  }, [audible, lightning]);

  return { raise, layers: [...layers.values()] };
}
