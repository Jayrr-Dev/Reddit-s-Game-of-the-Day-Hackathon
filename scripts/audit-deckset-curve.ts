import { scoreDecksetCard, scoreDecksetScaling } from '../src/shared/balance/decksetCostCurve.ts';
import { CORE_DECKSET_IDS, ELEMENTAL_DECKSET_IDS, decksetPoolOf } from '../src/shared/game/decksetCatalog.ts';
import { getCard } from '../src/shared/game/cards.ts';

// --- DESIGN TARGETS ---
// Base score sets the distribution. Rank 16 is a vulnerability check, not a second target.
const WEAK_CAP = 75;
const CORE_MIN = 120;
const CORE_MAX = 180;
const OUTLIER_MIN = 200;

for (const set of [...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]) {
  const cards = decksetPoolOf(set).map(id => {
    const { percent } = scoreDecksetCard(id);
    return { id, percent, scaled: scoreDecksetScaling(id).percent };
  }).sort((a, b) => a.percent - b.percent);
  const free = cards.filter(card => getCard(card.id).cost === 0);
  const weak = cards.filter(card => card.percent <= WEAK_CAP);
  const core = cards.filter(card => card.percent >= CORE_MIN && card.percent <= CORE_MAX);
  const outliers = cards.filter(card => card.percent >= OUTLIER_MIN);
  const tailsFit = weak.length >= 1 && weak.length <= 2 && outliers.length >= 1 && outliers.length <= 2;
  const format = ({ id, percent, scaled }: typeof cards[number]) => `${getCard(id).name} ${percent}% (${scaled}% scaled)`;
  console.log(`${set}: ${core.length}/${cards.length} near 150%; ${weak.length} weak; ${outliers.length} standout; ${free.length} free ${tailsFit && core.length > cards.length / 2 ? '[target shape]' : '[needs pass]'}`);
  console.log('  Weak: ' + (weak.map(format).join(', ') || 'none'));
  console.log('  Standout: ' + (outliers.map(format).join(', ') || 'none'));
}
