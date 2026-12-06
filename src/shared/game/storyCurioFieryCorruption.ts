import { FIERY_CORRUPTION_CONQUEST_VERSION as version } from './conquestAreas.ts';
import type { StoryCurio, StoryCurioChoice } from './storyCurios.ts';

export const CORRUPTION_DISCOVERY_GOAL = 5;
export const CORRUPTION_LAST_REGION_INDEX = 5;
export const CORRUPTED_KEY_CURIO_ID = 'kemor-the-underseal';

type Discovery = readonly [string, string, 'Common' | 'Uncommon' | 'Rare', StoryCurio['art'], string, string, string, StoryCurioChoice['effect']];

// These are ordinary candidates, not a separate roll, and each has the same weight as its tier peers.
const discoveries: readonly Discovery[] = [
  ['fiery-corruption', 'Fiery Corruption', 'Common', 'roadside', 'Orange veins glow through the soil. The grass above them hasn’t burned.', 'Lift the Cold Stone', 'The stone is cold enough to numb your fingers. A few coins lie untouched in its hollow.', { kind: 'gold', amount: 14 }],
  ['warm-milestone', 'The Warm Side of the Mile', 'Common', 'roadside', 'The shadowed face of a worn milestone is warm. The sunlit side is cold.', 'Follow the Carved Arrow', 'The arrow leads to a dry hollow. For the first time in miles, your hands stop aching.', { kind: 'heal', amount: 8 }],
  ['upstream-embers', 'Embers Upstream', 'Common', 'bridge', 'Red sparks drift upriver under a sheet of water. Nothing breaks the surface.', 'Look Under the Span', 'All the sparks pass around one stone. Someone tucked a few coins on its dry side.', { kind: 'gold', amount: 16 }],
  ['unburnt-wick', 'The Unburnt Wick', 'Common', 'cathedral', 'A candle has sunk into its brass cup. Its wick is whole and burning from underneath.', 'Cover the Flame', 'The light goes out. The room stays warm enough to rest a little.', { kind: 'heal', amount: 10 }],
  ['ash-in-the-rain', 'Ash That Won’t Get Wet', 'Common', 'ruins', 'Rain hits the ash and rolls away in perfect beads. The stair underneath it glows.', 'Sweep the Stair', 'The ash slides off in one piece. A travel purse was wedged in the riser.', { kind: 'gold', amount: 18 }],
  ['winter-under-glass', 'Winter Under Glass', 'Uncommon', 'snow', 'A pane of hot glass covers a fistful of snow. The snow leaves frost on your sleeve.', 'Raise the Glass', 'The snow cools the burns along your wrist before turning to ordinary water.', { kind: 'heal', amount: 13 }],
  ['widows-kiln', 'The Cold Kiln', 'Uncommon', 'ruins', 'Fresh clay bowls sit in a ruined kiln. The orange at its heart gives off no heat.', 'Turn a Bowl Over', 'The bowl is stamped with a slit sun. In the next bowl, the potter left their change.', { kind: 'gold', amount: 24 }],
  ['rootfire', 'Fire Under the Roots', 'Uncommon', 'forest', 'Every root twists away from a single filament of light. The tree above is green.', 'Bare the Root', 'The light backs away from your fingers. Something left behind can still be used.', { kind: 'utilityCard', rarity: 'uncommon' }],
  ['bell-of-no-noon', 'The Bell That Missed Noon', 'Uncommon', 'roadside', 'A wayside bell swings without a sound. Every pass lights the clapper red.', 'Catch the Clapper', 'The bell gives one quiet note. A little purse tied to its rope slips into your hand.', { kind: 'gold', amount: 28 }],
  ['iron-sweat', 'When Iron Sweats', 'Uncommon', 'ruins', 'Copper-colored beads run up the bars of a gate and vanish at the lock.', 'Trace the Lock', 'The glow goes out under your palm. In a crack beneath it lies a traveler’s remedy.', { kind: 'utilityCard', rarity: 'uncommon' }],
  ['orbital-cinders', 'Cinders in Orbit', 'Uncommon', 'starfall', 'Five embers circle an empty point beneath a broken arch. Wind leaves their path untouched.', 'Stand Within the Ring', 'The embers turn inward for a breath. The heat creeps into stiff joints and settles there.', { kind: 'heal', amount: 14 }],
  ['feather-in-glass', 'A Feather in the Glass', 'Rare', 'cathedral', 'A white feather hangs inside a slab of molten glass. Its tip points away from the chapel.', 'Break the Frame', 'The glass cools before it touches the floor. Coins are set into the frame behind it.', { kind: 'gold', amount: 54 }],
  ['searline', 'The Searline', 'Rare', 'highlands', 'A red line follows the ridge, then stops at the outline of a hand pressed into stone.', 'Place Your Hand in the Hollow', 'The hollow warms to your touch. The warmth follows you when you step away.', { kind: 'timedModifier', stat: 'fireDamage', percent: 15, duration: { kind: 'region' } }],
  ['two-shadows', 'A Shadow with Teeth', 'Rare', 'dunes', 'A pillar’s second shadow bites into the first. Fine red cracks run through both.', 'Step Into the Second Shadow', 'The shadow gives way like cloth. The purse of whoever stood here last is still on the ground.', { kind: 'gold', amount: 65 }],
  ['counterfeit-day', 'A Counterfeit Day', 'Rare', 'starfall', 'For one breath daylight fills a hollow under the rock. Up on the ridge it’s still night.', 'Reach into the Light', 'The daylight folds into your palm. Your next blow will carry some of its heat.', { kind: 'timedModifier', stat: 'outgoingDamage', percent: 20, duration: { kind: 'fights', count: 1 } }],
];

export const FIERY_CORRUPTION_CURIOS: readonly StoryCurio[] = discoveries.map(([id, title, rarity, art, description, label, outcome, effect]) => ({
  id: 'kemor-' + id, title, rarity, art, description, since: version, lastRegionIndex: CORRUPTION_LAST_REGION_INDEX,
  choices: [{ label, detail: '', effect, outcome }],
}));

const discoveryIds = new Set(FIERY_CORRUPTION_CURIOS.map(event => event.id));
export function countCorruptionDiscoveries(seen: readonly string[] = []): number {
  return new Set(seen.filter(id => discoveryIds.has(id))).size;
}

export const CORRUPTED_KEY_CURIO = {
  id: CORRUPTED_KEY_CURIO_ID, title: 'The Underseal', rarity: 'Legendary', art: 'ruins', since: version, triggered: true,
  description: 'Five lines of fire converge under an old threshold. Something turns in the dark each time the stone cools.',
  choices: [{ label: 'Lift the Threshold', detail: '', effect: { kind: 'corruptedKey' },
    outcome: 'A Corrupted Key comes loose. A decree is etched into its teeth. The flames bow toward a gate beneath Dawnfire Basin.' }],
} satisfies StoryCurio;
