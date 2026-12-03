import type { StoryCurio } from './storyCurios.ts';

export const STORY_CURIO_GROUP_1 = [
  {"id":"curio-the-thawing-bell","title":"The Thawing Bell","rarity":"Common","art":"snow","description":"The bell rings each time a drop falls. Its clapper is frozen solid.","region":"Glacier March", choices: [
    {"label":"Cup the meltwater","detail":"Each drop is cold enough to sting.","effect":{"kind":"heal","amount":8},"outcome":"The water leaves your hands warm."},
    {"label":"Shake out the clapper","detail":"Ice holds the iron fast.","effect":{"kind":"gold","amount":12},"outcome":"A coin hits the ice before the bell rings."},
  ]},
  {"id":"curio-the-icebound-oath","title":"The Icebound Oath","rarity":"Rare","art":"snow","description":"A swordsman kneels beneath the ice. His shadow is still standing.","region":"Glacier March", choices: [
    {"label":"Trace the sword hand","detail":"The knuckles show through the blue.","effect":{"kind":"card","card":"iceWard"},"outcome":"His shadow draws an outline around yours."},
    {"label":"Scrape the inscription","detail":"Rime fills the shallow strokes.","effect":{"kind":"gold","amount":28},"outcome":"Silver lettering curls away from the stone."},
  ]},
  {"id":"curio-frost-in-the-lock","title":"Frost in the Lock","rarity":"Uncommon","art":"snow","description":"Every breath clouds the keyhole from the other side.","region":"Glacier March", choices: [
    {"label":"Warm the lock","detail":"The iron chills through leather.","effect":{"kind":"card","card":"iceBenny"},"outcome":"Something small pushes the door open from within.","cost":{"kind":"gold","amount":15}},
    {"label":"Slide the bolt shut","detail":"The bolt grates in its channel.","effect":{"kind":"heal","amount":12},"outcome":"The draft stops, leaving a pocket of warm air."},
  ]},
  {"id":"curio-the-lantern-sled","title":"The Lantern Sled","rarity":"Common","art":"snow","description":"The empty sled casts the shadow of someone sitting upright.","region":"Glacier March", choices: [
    {"label":"Pull up the runners","detail":"Snow has packed around the wood.","effect":{"kind":"gold","amount":16},"outcome":"The shadow stays seated as a purse tumbles out."},
    {"label":"Sit beside the shadow","detail":"The slats creak without a weight.","effect":{"kind":"heal","amount":10},"outcome":"A blanket falls across your knees."},
  ]},
  {"id":"curio-one-last-winter","title":"One Last Winter","rarity":"Epic","art":"snow","description":"The ice-carver made the same face on every statue but one.","region":"Glacier March", choices: [
    {"label":"Set the carving in the sun","detail":"One cheek is rough from the chisel.","effect":{"kind":"card","card":"iceGolem"},"outcome":"The face softens. One stone fist closes around the light.","cost":{"kind":"hp","amount":8}},
    {"label":"Leave a candle in its hands","detail":"Stone fingers have a dusting of snow.","effect":{"kind":"bless","amount":25},"outcome":"The statue shields the flame from the wind."},
  ]},
  {"id":"curio-a-root-with-teeth","title":"A Root With Teeth","rarity":"Common","art":"forest","description":"The root bites a beetle in half and buries the smaller piece.","region":"Veiled Wilds", choices: [
    {"label":"Dig beside the root","detail":"The soil is warm and granular.","effect":{"kind":"gold","amount":14},"outcome":"Its teeth close around the empty leather purse."},
    {"label":"Offer it a dead leaf","detail":"The leaf rasps between your fingers.","effect":{"kind":"heal","amount":7},"outcome":"It lets you drink from the pool under its roots."},
  ]},
  {"id":"curio-the-mushroom-that-walked","title":"The Mushroom That Walked","rarity":"Uncommon","art":"forest","description":"The mushroom wasn’t there when you sat down. Neither were the footprints.","region":"Veiled Wilds", choices: [
    {"label":"Follow its prints","detail":"The freshest dents brim with dew.","effect":{"kind":"heal","amount":14},"outcome":"Its little path ends in dry moss and clear water."},
    {"label":"Plant a branch in its way","detail":"Wet bark slips under your thumb.","effect":{"kind":"gold","amount":19},"outcome":"It drops a coin as it scrambles over the wood."},
  ]},
  {"id":"curio-the-bogs-second-name","title":"The Bog’s Second Name","rarity":"Rare","art":"forest","description":"The ferryman scratched out two names. Somehow, your old one is still legible.","region":"Veiled Wilds", choices: [
    {"label":"Touch the crossed-out name","detail":"The cut letters are slick with peat.","effect":{"kind":"card","card":"venomFeint"},"outcome":"The water writes it back in a different hand.","cost":{"kind":"hp","amount":10}},
    {"label":"Cut the mooring","detail":"Old hemp has swollen in the rain.","effect":{"kind":"gold","amount":29},"outcome":"The empty ferry drifts off. Its fare stays behind."},
  ]},
  {"id":"curio-a-bowl-for-the-ants","title":"A Bowl for the Ants","rarity":"Common","art":"forest","description":"The ants carry water uphill, one drop at a time. None comes back for a second.","region":"Veiled Wilds", choices: [
    {"label":"Fill the bowl","detail":"Its clay rim is thumb-worn.","effect":{"kind":"heal","amount":9},"outcome":"They leave the clear water at the lip for you."},
    {"label":"Lift the bowl","detail":"The bottom grates against the rock.","effect":{"kind":"gold","amount":12},"outcome":"They stream off carrying everything but the coin."},
  ]},
  {"id":"curio-grave-orchard","title":"Grave Orchard","rarity":"Legendary","art":"forest","description":"Every root leads to one grave. From inside comes the sound of pruning.","region":"Veiled Wilds", choices: [
    {"label":"Lift the root from the lid","detail":"Fine thorns catch on your sleeve.","effect":{"kind":"card","card":"brambleFamiliar"},"outcome":"Something with leaf-green eyes peers out at you.","cost":{"kind":"hp","amount":12}},
    {"label":"Lay a stone across the lid","detail":"The stone is heavier at one end.","effect":{"kind":"bless","amount":25},"outcome":"The pruning stops. A warm root coils around your wrist."},
  ]},
] satisfies readonly StoryCurio[];
