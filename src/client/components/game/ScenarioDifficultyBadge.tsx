import type { SandboxScenario } from '../../../shared/game/sandbox';
import { scenarioDifficultyOf } from '../../../shared/game/scenarioDifficulty';
import { trainingScenarioRegion } from '../../../shared/game/trainingScenarioCatalog';

// --- COMPONENT ---
/**
 * The scenario's difficulty in its region (Easy .. Impossible), tinted like
 * card rarity. Bosses and presets outside a region show nothing.
 */
export const ScenarioDifficultyBadge = ({ scenario }: { scenario: SandboxScenario }) => {
  const difficulty = scenarioDifficultyOf(scenario, trainingScenarioRegion(scenario));
  if (!difficulty) return null;
  return (
    // Sam: bottom centre of the art, no box, the difficulty's colour with a black outline.
    <span
      className="pointer-events-none absolute bottom-0.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-xs font-black uppercase tracking-wide"
      style={{ color: difficulty.color, WebkitTextStroke: '3px #000', paintOrder: 'stroke fill' }}
    >
      {difficulty.label}
    </span>
  );
};
