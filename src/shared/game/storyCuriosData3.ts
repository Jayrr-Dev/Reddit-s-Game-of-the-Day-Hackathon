import type { StoryCurio } from './storyCurios.ts';

export const STORY_CURIO_GROUP_3 = [
  {"id":"curio-the-unfallen-star","title":"The Unfallen Star","rarity":"Uncommon","art":"starfall","description":"A falling star hangs a finger’s width above the grass.","region":"Astral Highlands", choices: [
    {"label":"Catch the star","detail":"","effect":{"kind":"bless","amount":25},"outcome":"A tiny sun blinks out between your fingers.","cost":{"kind":"hp","amount":10}},
    {"label":"Hold your hands beneath it","detail":"","effect":{"kind":"heal","amount":10},"outcome":"The light warms the bones without touching the skin."},
  ]},
  {"id":"curio-the-sky-kiln","title":"The Sky Kiln","rarity":"Rare","art":"starfall","description":"The kiln’s bricks are warm, but its smoke goes down.","region":"Astral Highlands", choices: [
    {"label":"Temper a cinder","detail":"","effect":{"kind":"card","card":"siegeBlast"},"outcome":"It takes the shape of a spark frozen on impact.","cost":{"kind":"gold","amount":20}},
    {"label":"Warm your hands","detail":"","effect":{"kind":"heal","amount":11},"outcome":"Your fingers stop shaking before you feel the heat."},
  ]},
  {"id":"curio-the-upside-down-lake","title":"The Upside-Down Lake","rarity":"Common","art":"starfall","description":"A lake hangs in the air. One fish keeps swimming against the sky.","region":"Astral Highlands", choices: [
    {"label":"Scoop a handful","detail":"","effect":{"kind":"heal","amount":10},"outcome":"The water refuses to spill until you drink."},
    {"label":"Wind in the line","detail":"","effect":{"kind":"gold","amount":16},"outcome":"The hook comes back with someone’s lucky coin."},
  ]},
  {"id":"curio-moons-spare-key","title":"Moon’s Spare Key","rarity":"Epic","art":"starfall","description":"Something in the moonlight fits the lock. There isn’t a door.","region":"Astral Highlands", choices: [
    {"label":"Turn the key","detail":"","effect":{"kind":"bless","amount":25},"outcome":"Your hand casts a sharp shadow long after the moon moves.","cost":{"kind":"hp","amount":9}},
    {"label":"Leave a coin in the lock","detail":"","effect":{"kind":"heal","amount":21},"outcome":"Water gathers around the keyhole.","cost":{"kind":"gold","amount":8}},
  ]},
  {"id":"curio-lantern-egg","title":"Lantern Egg","rarity":"Legendary","art":"starfall","description":"The roost is empty but for one egg. A heartbeat runs around its shell.","region":"Astral Highlands", choices: [
    {"label":"Warm the egg","detail":"","effect":{"kind":"card","card":"lanternWhelp"},"outcome":"A bright eye opens in the crack."},
    {"label":"Collect the stardust","detail":"","effect":{"kind":"gold","amount":54},"outcome":"A warm drift of gold lies beneath the straw."},
  ]},
  {"id":"curio-the-rope-above","title":"The Rope Above","rarity":"Common","art":"summit","description":"A rope drops from the clouds. Its bottom knot holds a warm stone.","region":"World Summit", choices: [
    {"label":"Climb to the knot","detail":"","effect":{"kind":"gold","amount":15},"outcome":"You find a purse tied where the rope disappears."},
    {"label":"Warm your hands","detail":"","effect":{"kind":"heal","amount":8},"outcome":"The stone holds just enough warmth for both hands."},
  ]},
  {"id":"curio-the-choir-of-one","title":"The Choir of One","rarity":"Rare","art":"summit","description":"An empty choir stall holds a single breath through the whole hymn.","region":"World Summit", choices: [
    {"label":"Take the low part","detail":"","effect":{"kind":"bless","amount":25},"outcome":"For two notes, the chamber sounds full.","cost":{"kind":"hp","amount":8}},
    {"label":"Close the hymnbook","detail":"","effect":{"kind":"heal","amount":15},"outcome":"Your heartbeat slows to meet the last note."},
  ]},
  {"id":"curio-the-stairwell-that-kneels","title":"The Stairwell That Kneels","rarity":"Uncommon","art":"summit","description":"The first step bends when you set a foot on it.","region":"World Summit", choices: [
    {"label":"Take the offered step","detail":"","effect":{"kind":"gold","amount":27},"outcome":"The stone drops a payment at your feet.","cost":{"kind":"hp","amount":10}},
    {"label":"Bow to the stone","detail":"","effect":{"kind":"heal","amount":13},"outcome":"It straightens while you rest your weight against it."},
  ]},
  {"id":"curio-the-last-pilgrims-lantern","title":"The Last Pilgrim’s Lantern","rarity":"Epic","art":"summit","description":"A lamp comes on when your shadow crosses the cairn.","region":"World Summit", choices: [
    {"label":"Light the second wick","detail":"","effect":{"kind":"heal","amount":30},"outcome":"The two flames lean together, out of the wind.","cost":{"kind":"gold","amount":20}},
    {"label":"Close the shutter","detail":"","effect":{"kind":"bless","amount":25},"outcome":"A thread of fire follows your heel."},
  ]},
  {"id":"curio-the-empty-throne","title":"The Empty Throne","rarity":"Legendary","art":"summit","description":"A ring of frost surrounds the chair. The seat itself is warm.","region":"World Summit", choices: [
    {"label":"Sit a moment","detail":"","effect":{"kind":"card","card":"chapelSentinel"},"outcome":"Something behind the chair kneels with a blade in both hands.","cost":{"kind":"hp","amount":12}},
    {"label":"Bow to the empty seat","detail":"","effect":{"kind":"heal","amount":34},"outcome":"You stand up straighter than you bowed."},
  ]},
] satisfies readonly StoryCurio[];
