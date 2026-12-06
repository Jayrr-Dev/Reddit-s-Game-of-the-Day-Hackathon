import type { StoryCurio } from './storyCurios.ts';

export const STORY_CURIO_GROUP_2 = [
  {"id":"curio-a-coin-in-the-wound","title":"A Coin in the Wound","rarity":"Uncommon","art":"highlands","description":"The stone rider’s wound beads red around a silver coin.","region":"Dawnfire Basin", choices: [
    {"label":"Pry out the coin","detail":"Only a hair of its edge is exposed.","effect":{"kind":"gold","amount":30},"outcome":"It comes free with a heartbeat of its own.","cost":{"kind":"hp","amount":5}},
    {"label":"Press the wound shut","detail":"The stone lips are uneven.","effect":{"kind":"heal","amount":13},"outcome":"Stone fingers close over yours, then relax."},
  ]},
  {"id":"curio-the-arena-sweeper","title":"The Arena Sweeper","rarity":"Rare","art":"highlands","description":"The broom scratches a circle around a patch the old crowd could never see.","region":"Dawnfire Basin", choices: [
    {"label":"Step into the circle","detail":"Loose grit turns beneath one heel.","effect":{"kind":"card","card":"reapingCuts"},"outcome":"The red sand shows exactly where the champion stood.","cost":{"kind":"gold","amount":15}},
    {"label":"Brush the sand into the fire","detail":"The broom is brittle at the tips.","effect":{"kind":"bless","amount":25},"outcome":"For a moment you hear a crowd inhale."},
  ]},
  {"id":"curio-anvil-under-ash","title":"Anvil Under Ash","rarity":"Rare","art":"highlands","description":"The anvil is cold. The print of a hammer in its face is warm.","region":"Dawnfire Basin", choices: [
    {"label":"Strike the old mark","detail":"The outline fits a hammer head.","effect":{"kind":"card","card":"keenEdge"},"outcome":"A bright edge rises out of the dent.","cost":{"kind":"gold","amount":20}},
    {"label":"Rake the ash away","detail":"A crust of gray gives under the rake.","effect":{"kind":"gold","amount":24},"outcome":"An old wages tin is still shut."},
  ]},
  {"id":"curio-the-cinder-sutures","title":"The Cinder Sutures","rarity":"Epic","art":"highlands","description":"A strand of red thread pulls itself through the eye of a needle.","region":"Dawnfire Basin", choices: [
    {"label":"Thread the rest","detail":"The needle's eye is barely wide enough.","effect":{"kind":"card","card":"cinderSutures"},"outcome":"The needle stitches the loose end to itself.","cost":{"kind":"hp","amount":10}},
    {"label":"Heat the needle","detail":"Its tip blackens near the coals.","effect":{"kind":"heal","amount":24},"outcome":"The thread curls away and the warmth stays."},
  ]},
  {"id":"curio-the-red-doors-witness","title":"The Red Door’s Witness","rarity":"Rare","art":"highlands","description":"A half-buried angel carved a second door inside the first.","region":"Dawnfire Basin", choices: [
    {"label":"Push the inner door","detail":"A seam catches your fingernail.","effect":{"kind":"card","card":"shallowCuts"},"outcome":"A red line opens where the stone should meet.","cost":{"kind":"hp","amount":7}},
    {"label":"Brush the dust from the wings","detail":"Dust cakes the grooves between feathers.","effect":{"kind":"heal","amount":19},"outcome":"The carving takes one easy breath."},
  ]},
  {"id":"curio-copper-rain","title":"Copper Rain","rarity":"Common","art":"roadside","description":"Rain beads on the bent gutter. Every drop rings like copper.","region":"Gilded Lowlands", choices: [
    {"label":"Tilt the gutter","detail":"One end sags against a rusted hook.","effect":{"kind":"gold","amount":12},"outcome":"The last drops fall heavy into your hand."},
    {"label":"Drink from the lip","detail":"The metal rim smells of rain.","effect":{"kind":"heal","amount":8},"outcome":"The water tastes of clean stone."},
  ]},
  {"id":"curio-the-toll-snail","title":"The Toll Snail","rarity":"Uncommon","art":"roadside","description":"A snail wears a tollhouse for a shell. A brass coin slot gleams beside its door.","region":"Gilded Lowlands", choices: [
    {"label":"Pay the toll","detail":"The little slot is polished at the edges.","effect":{"kind":"bless","amount":25},"outcome":"It stamps your shadow instead of your hand.","cost":{"kind":"gold","amount":15}},
    {"label":"Follow its trail","detail":"Slime beads on the cobbles.","effect":{"kind":"gold","amount":8},"outcome":"A coin caught in the slime has never been spent."},
  ]},
  {"id":"curio-the-bakers-bell","title":"The Baker’s Bell","rarity":"Common","art":"roadside","description":"Something under the bread rings when the oven door opens.","region":"Gilded Lowlands", choices: [
    {"label":"Break the loaf","detail":"Flour clings to the split crust.","effect":{"kind":"heal","amount":12},"outcome":"Steam escapes long after the crust has cooled."},
    {"label":"Lift the bell","detail":"The handle is tacky with dough.","effect":{"kind":"gold","amount":14},"outcome":"The baker’s last tip sticks to its lip."},
  ]},
  {"id":"curio-the-borrowed-dawn","title":"The Borrowed Dawn","rarity":"Rare","art":"roadside","description":"A gilded scarecrow turns to face a sun that hasn’t risen.","region":"Gilded Lowlands", choices: [
    {"label":"Relight its lantern","detail":"Sooty glass clouds the wick.","effect":{"kind":"bless","amount":25},"outcome":"For a moment, your shadow points the wrong way.","cost":{"kind":"hp","amount":12}},
    {"label":"Search the straw","detail":"The stalks are sharp and dry.","effect":{"kind":"gold","amount":20},"outcome":"Something bright rattles down a hollow sleeve."},
  ]},
  {"id":"curio-a-crown-for-the-mud","title":"A Crown for the Mud","rarity":"Epic","art":"roadside","description":"A tiny crown pushes through the mud as if the earth were trying it on.","region":"Gilded Lowlands", choices: [
    {"label":"Claim the crown","detail":"Its prongs leave tiny pits in the mud.","effect":{"kind":"gold","amount":57},"outcome":"The points dig in. It leaves a darker ring in the mud.","cost":{"kind":"hp","amount":12}},
    {"label":"Wash it clean","detail":"Silt clings beneath the rim.","effect":{"kind":"heal","amount":21},"outcome":"The puddle turns clear before your eyes."},
  ]},
] satisfies readonly StoryCurio[];
