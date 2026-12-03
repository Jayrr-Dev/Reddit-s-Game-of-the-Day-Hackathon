export type Box = { left: number; top: number; right: number; bottom: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/** Pick the nearest placement to the CSS anchor, first avoiding all keep-clear boxes.
 * Candidate edges are sufficient to find the closest point in each free rectangle. */
export function placeClear(preferred: Box, bounds: Box, blocked: readonly Box[], gap = 8) {
  const width = preferred.right - preferred.left;
  const height = preferred.bottom - preferred.top;
  const maxX = bounds.right - width;
  const maxY = bounds.bottom - height;
  const avoid = blocked.map(box => ({
    left: box.left - gap, top: box.top - gap, right: box.right + gap, bottom: box.bottom + gap,
  }));
  const xs = [preferred.left, bounds.left, maxX, ...avoid.flatMap(box => [box.left - width, box.right])];
  const ys = [preferred.top, bounds.top, maxY, ...avoid.flatMap(box => [box.top - height, box.bottom])];
  let best = { left: bounds.left, top: bounds.top, overlap: Infinity, distance: Infinity };
  for (const x of xs) for (const y of ys) {
    const left = clamp(x, bounds.left, maxX);
    const top = clamp(y, bounds.top, maxY);
    const overlap = avoid.reduce((sum, box) => sum
      + Math.max(0, Math.min(left + width, box.right) - Math.max(left, box.left))
      * Math.max(0, Math.min(top + height, box.bottom) - Math.max(top, box.top)), 0);
    const distance = (left - preferred.left) ** 2 + (top - preferred.top) ** 2;
    if (overlap < best.overlap || (overlap === best.overlap && distance < best.distance)) {
      best = { left, top, overlap, distance };
    }
  }
  return best;
}

export const insetBox = (box: Box, by: number): Box =>
  ({ left: box.left + by, top: box.top + by, right: box.right - by, bottom: box.bottom - by });
