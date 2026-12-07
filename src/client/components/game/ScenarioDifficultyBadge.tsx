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
    <span
      className="inline-block rounded-full border px-2 py-px text-xs font-bold uppercase tracking-wide"
      style={{ color: difficulty.color, borderColor: difficulty.color }}
    >
      {difficulty.label}
    </span>
  );
};
