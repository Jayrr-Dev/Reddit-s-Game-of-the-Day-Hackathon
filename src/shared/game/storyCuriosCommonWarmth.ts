import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const COMMON_WARMTH_CURIOS: readonly StoryCurio[] = [
  { since, ...{"id":"curio-barley-under-glass","title":"Barley Under Glass","art":"roadside","description":"The barley leans toward the sun even after sunset.","rarity":"Common","region":"Gilded Lowlands","choices":[{"label":"Tip the Glass Jar","detail":"","outcome":"Gold pollen clings to your fingers. The barley slowly turns toward you.","effect":{"kind":"timedModifier","stat":"healingReceived","percent":10,"duration":{"kind":"region"}}}]} },
  { since, ...{"id":"curio-borrowed-heat","title":"Borrowed Heat","art":"snow","description":"A copper sleeve sits around the stone like a hand around a cup.","rarity":"Common","region":"Glacier March","choices":[{"label":"Slip Off the Sleeve","detail":"","outcome":"The heat seeps through your gloves until your fingers stop aching.","effect":{"kind":"heal","amount":12}},{"label":"Carry the Heated Stone","detail":"","outcome":"Frost steams off the stone. It is still warm when you reach the far bank.","effect":{"kind":"timedModifier","stat":"outgoingDamage","percent":15,"duration":{"kind":"fights","count":1}}}]} },
  { since, ...{"id":"curio-the-root-that-drinks-fire","title":"The Root That Drinks Fire","art":"forest","description":"Even the cold ashes lean toward it.","rarity":"Common","region":"Veiled Wilds","choices":[{"label":"Warm Your Blade at the Root","detail":"","outcome":"A green vein lights beneath the bark. Your blade carries its heat away.","effect":{"kind":"timedModifier","stat":"outgoingDamage","percent":15,"duration":{"kind":"fights","count":1}}}]} },
  { since, ...{"id":"curio-a-reluctant-wick","title":"A Reluctant Wick","art":"roadside","description":"The wick bends away from every gust.","rarity":"Common","outsideFinale":true,"choices":[{"label":"Cup the Flame","detail":"","outcome":"The flame steadies in your palms. Its warmth stays when you pull them apart.","effect":{"kind":"timedModifier","stat":"healingReceived","percent":15,"duration":{"kind":"fights","count":1}}}]} },
  { since, ...{"id":"curio-the-grain-ledger","title":"The Grain Ledger","art":"ruins","description":"One tally was made with flour instead of ink.","rarity":"Common","outsideFinale":true,"choices":[{"label":"Rub Out the Last Tally","detail":"","outcome":"Flour dust whitens your thumb. Whoever counted the grain left this mark unfinished.","effect":{"kind":"timedModifier","stat":"healingReceived","percent":10,"duration":{"kind":"region"}}}]} },
  {
    id: 'curio-the-crate-without-a-lid', title: 'The Crate Without a Lid', rarity: 'Common', art: 'roadside', since, outsideFinale: true,
    description: 'A nail points to the place that should have opened.',
    choices: [{ label: 'Reach Through the Split', detail: '', outcome: 'The board bends under your palm.',
      effect: { kind: 'curioRisk', outcomes: [
        { weight: 20, narration: 'Your fingers catch on something wrapped in oilcloth.', result: { kind: 'card', group: 'commonUtility', withoutEligible: 'A loose nail rolls under your fingers. It is all the crate has left.' } },
        { weight: 80, narration: 'A loose nail rolls under your fingers. It is all the crate has left.', result: { kind: 'none' } },
      ] },
    }],
  },
];
