import { useLayoutEffect, type RefObject } from 'react';

// --- SPEECH CLEARANCE ---
const GAP_PX = 8;
const SPEECH_SELECTOR = '.sin-shop-greeting, .sin-shop-shelf-greeting';

/**
 * Keeps a Sin's speech bubble off its name plate. Bubbles are placed by CSS (next to the
 * Sin's mouth or over the shelf); on short embeds that spot can reach up into the plate.
 * When it does, the bubble narrows and slides left so its right edge stops before the plate.
 */
export function useSpeechClearOfPlaque(sceneRef: RefObject<HTMLElement | null>, speech: string | undefined) {
  useLayoutEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !speech) return;
    const update = () => clearSpeech(scene);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scene);
    return () => observer.disconnect();
  }, [sceneRef, speech]);
}

/** Reset the bubble, measure, then shift it only if it still overlaps the plate. */
function clearSpeech(scene: HTMLElement) {
  const plate = scene.querySelector<HTMLElement>('.sin-shop-plaque');
  const bubble = scene.querySelector<HTMLElement>(SPEECH_SELECTOR);
  if (!plate || !bubble) return;
  bubble.style.removeProperty('max-width');
  bubble.style.removeProperty('translate');
  const plateBox = plate.getBoundingClientRect();
  const bubbleBox = bubble.getBoundingClientRect();
  const overlaps = bubbleBox.top < plateBox.bottom && bubbleBox.right > plateBox.left && bubbleBox.left < plateBox.right;
  if (!overlaps) return;
  // Bubbles are right-anchored, so a narrower max-width keeps the right edge and only the shift moves it.
  const room = plateBox.left - GAP_PX - (scene.getBoundingClientRect().left + GAP_PX);
  bubble.style.maxWidth = Math.max(room, 0) + 'px';
  bubble.style.translate = -(bubbleBox.right - (plateBox.left - GAP_PX)) + 'px 0';
}
