type OpeningCamera = Readonly<{ openingZoom: number; settleAfterRows: number }>;

// Per-map framing for ordinary terrain, city interiors, and boss arenas.
// Use the on-screen map name (custom interiors use "<City> interior").
// Omitting a map keeps the standard camera at all distances.
const OPENING_CAMERAS: Readonly<Partial<Record<string, OpeningCamera>>> = {
  'Giltgate Watchtower': { openingZoom: 1.03, settleAfterRows: 2 },
};

const NORMAL_ZOOM = 1.24;
const ZOOM_PER_ROW = 0.12;
const FORWARD_ZOOM_FACTOR = 0.5;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function battlefieldZoomFor(map: string, travelRows: number): number {
  const standard = NORMAL_ZOOM + travelRows * ZOOM_PER_ROW;
  const camera = Object.hasOwn(OPENING_CAMERAS, map) ? OPENING_CAMERAS[map] : undefined;
  const openingWeight = camera ? 1 - clamp(travelRows / Math.max(1, camera.settleAfterRows), 0, 1) : 0;
  const openingZoom = camera?.openingZoom ?? NORMAL_ZOOM;
  const fullZoom = clamp(standard + (openingZoom - NORMAL_ZOOM) * openingWeight, 1, 1.60);
  // Damp only forward travel relative to the map's opening frame. Row counts
  // are still gameplay distances; backing away from that frame is unchanged.
  return travelRows > 0 ? openingZoom + (fullZoom - openingZoom) * FORWARD_ZOOM_FACTOR : fullZoom;
}