import type { StoryCurio } from './storyCurios.ts';

export const STORY_CURIO_GROUP_4 = [
  {"id":"curio-the-unstruck-bell","title":"The Unstruck Bell","rarity":"Common","art":"cathedral","description":"A cracked bell rings only when the wind stops.","region":"Threefold Reach", choices: [
    {"label":"Cup the clapper","detail":"The bronze is dull where hands have held it.","effect":{"kind":"heal","amount":8},"outcome":"Your pulse slows to the bell’s pace."},
    {"label":"Shake out the soot","detail":"Black powder rims the crack.","effect":{"kind":"gold","amount":15},"outcome":"Something heavy hits the stone."},
  ]},
  {"id":"curio-graves-in-step","title":"Graves in Step","rarity":"Uncommon","art":"cathedral","description":"Three shields cover one grave; only one faces the road.","region":"Threefold Reach", choices: [
    {"label":"Turn the outward shield","detail":"The rim is dented near the boss.","effect":{"kind":"card","card":"boneWard"},"outcome":"Its old owner scratched the straps into place.","cost":{"kind":"gold","amount":10}},
    {"label":"Set the shields upright","detail":"Grass has grown through the handles.","effect":{"kind":"heal","amount":10},"outcome":"The wind stops at the stones."},
  ]},
  {"id":"curio-the-hinge-of-mercy","title":"The Hinge of Mercy","rarity":"Rare","art":"cathedral","description":"The gate won’t swing until you take your hand off its blade.","region":"Threefold Reach", choices: [
    {"label":"Hold the gate","detail":"The weight settles into your shoulder.","effect":{"kind":"card","card":"rampartRend"},"outcome":"A cut in the stone shows exactly how it was built.","cost":{"kind":"hp","amount":8}},
    {"label":"Oil its hinge","detail":"The pin is dry and pitted.","effect":{"kind":"heal","amount":22},"outcome":"The court beyond is dry and quiet.","cost":{"kind":"gold","amount":15}},
  ]},
  {"id":"curio-sexton-of-the-quiet-choir","title":"Sexton of the Quiet Choir","rarity":"Epic","art":"cathedral","description":"The empty choir has one stand still shaped like a pair of hands.","region":"Threefold Reach", choices: [
    {"label":"Set a candle on the stand","detail":"Old wax fills the wooden palms.","effect":{"kind":"card","card":"chapelSentinel"},"outcome":"A shadow stands up on the far side of the flame.","cost":{"kind":"gold","amount":25}},
    {"label":"Kneel in the empty stall","detail":"The kneeler has a groove worn into it.","effect":{"kind":"heal","amount":18},"outcome":"A place meant for someone else still shelters you."},
  ]},
  {"id":"curio-chalk-muster","title":"Chalk Muster","rarity":"Common","art":"cathedral","description":"Someone keeps redrawing the fourth figure with its sword tucked away.","region":"Threefold Reach", choices: [
    {"label":"Finish the sword arm","detail":"The chalk squeals on the rough patch.","effect":{"kind":"card","card":"reapingCuts"},"outcome":"At last the fourth figure faces outward."},
    {"label":"Smudge the line","detail":"White dust lodges in your fingerprints.","effect":{"kind":"gold","amount":12},"outcome":"A pin falls out of the chalk drawing."},
  ]},
  {"id":"curio-the-hanging-counterweight","title":"The Hanging Counterweight","rarity":"Common","art":"highlands","description":"A loading stone swings a finger from the cliff.","region":"Dominion Escarpment", choices: [
    {"label":"Guide it home","detail":"The rope chafes over the cliff edge.","effect":{"kind":"gold","amount":18},"outcome":"Its latch lifts a tray of wages out of the rock."},
    {"label":"Rest under its chain","detail":"The links creak in the dry air.","effect":{"kind":"heal","amount":8},"outcome":"The shadow doesn’t move, even as the stone does."},
  ]},
  {"id":"curio-the-backward-ballista","title":"The Backward Ballista","rarity":"Uncommon","art":"highlands","description":"The crew bolted the machine down facing their own keep.","region":"Dominion Escarpment", choices: [
    {"label":"Free the winding hook","detail":"The hook is jammed on a frayed cable.","effect":{"kind":"card","card":"siegeBlast"},"outcome":"The old spring still remembers one shot.","cost":{"kind":"gold","amount":15}},
    {"label":"Strip the brass ratchet","detail":"The teeth are greasy with old tallow.","effect":{"kind":"gold","amount":23},"outcome":"The teeth come loose together."},
  ]},
  {"id":"curio-the-battered-standard","title":"The Battered Standard","rarity":"Rare","art":"highlands","description":"The flag still snaps although the air is dead.","region":"Dominion Escarpment", choices: [
    {"label":"Carry it uphill","detail":"The pole tilts heavily toward the ground.","effect":{"kind":"bless","amount":25},"outcome":"It pulls you up the last few steps.","cost":{"kind":"hp","amount":8}},
    {"label":"Unpick the gilt thread","detail":"The stitches are tight even in the torn cloth.","effect":{"kind":"gold","amount":28},"outcome":"The gold comes away without tearing the cloth."},
  ]},
  {"id":"curio-the-ashen-kennel","title":"The Ashen Kennel","rarity":"Epic","art":"highlands","description":"A clay hound scratches from inside its own kiln.","region":"Dominion Escarpment", choices: [
    {"label":"Open the latches","detail":"Fine clay dust coats both catches.","effect":{"kind":"card","card":"cinderHound"},"outcome":"The clay splits at four red paws.","cost":{"kind":"gold","amount":25}},
    {"label":"Warm your hands","detail":"Heat shimmers along the kiln door.","effect":{"kind":"heal","amount":21},"outcome":"The scratching stops. The kiln stays warm."},
  ]},
  {"id":"curio-signal-on-the-far-wall","title":"Signal on the Far Wall","rarity":"Uncommon","art":"highlands","description":"A lantern answers before you raise yours.","region":"Dominion Escarpment", choices: [
    {"label":"Signal back","detail":"Your own flame is no bigger than a nail.","effect":{"kind":"card","card":"firstLightSigil"},"outcome":"A glint crosses the gap but nothing follows it.","cost":{"kind":"gold","amount":15}},
    {"label":"Close the shutter","detail":"The wood is rough around the thumb tab.","effect":{"kind":"heal","amount":10},"outcome":"The dark gives your eyes a place to rest."},
  ]},
] satisfies readonly StoryCurio[];
