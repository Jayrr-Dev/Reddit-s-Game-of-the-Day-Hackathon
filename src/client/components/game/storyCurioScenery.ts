// --- STORY CURIO SCENERY ---
// Fallback terrain plate and Leave line per event art, shared by Story and Daily event screens.
import type { StoryCurio } from '../../../shared/game/storyCurios';
import snow from '../../assets/terrain/snowfield.webp';
import forest from '../../assets/terrain/elven-forest.webp';
import highlands from '../../assets/terrain/volcanic-pass.webp';
import roadside from '../../assets/terrain/wayside-road.webp';
import bridge from '../../assets/terrain/river-bridge.webp';
import starfall from '../../assets/terrain/starfall-plateau.webp';
import summit from '../../assets/terrain/mountain-pass.webp';
import cathedral from '../../assets/terrain/cathedral-nave.webp';
import ruins from '../../assets/terrain/ancient-ruins.webp';
import dunes from '../../assets/terrain/dune-sea.webp';

/** Terrain plate shown when an event has no painted illustration. */
export const terrainArt: Record<StoryCurio['art'], string> = { snow, forest, highlands, roadside, starfall, summit, cathedral, ruins, dunes, bridge };
export const CURIO_DEPARTURE: Record<StoryCurio['art'], string> = {
  snow: 'Follow your tracks back.', forest: 'Slip back beneath the trees.',
  highlands: 'Leave the heat behind.', roadside: 'Take the road again.',
  starfall: 'Follow the starlight back.', summit: 'Turn back into the wind.',
  cathedral: 'Leave the echoes behind.', ruins: 'Step out of the rubble.',
  dunes: 'Walk on before the wind rises.', bridge: 'Leave the toll bell behind.',
};
