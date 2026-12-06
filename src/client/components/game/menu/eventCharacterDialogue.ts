// Spoken lines for event previews. Environmental scenes have no speaker.
import type { DevEvent } from '../../../../shared/game/eventLibrary';
import { SIN_SHOP_GREETINGS } from '../../../../shared/game/sinShopDialogue';

const VOICES: Readonly<Record<string, string>> = {
  "regional-draft-the-boy-in-the-captains-coat": "I told them the ridge was clear. I can still hear their boots. Please. Cut the rope.",
  "regional-draft-the-ferrymans-fare": "Dead folk pay first. That's the rule. Now tell me how I'm meant to charge a name that won't stay written.",
  "regional-draft-the-empty-harness": "I blessed their boots before they left. Should've checked the soles. Come on, hound. Find me someone to apologize to.",
  "regional-draft-the-wardens-thaw": "My hand's gone numb. The seal hasn't. Watch where you put yours.",
  "regional-draft-the-hunters-antidote": "I dosed the beast to save the grove. Now the roots are taking the same medicine. I should have known they'd share.",
  "regional-draft-the-bogs-borrowed-voice": "I had a lovely voice before I died. No, wait. That was hers. Would you like to hear yours?",
  "regional-draft-the-choir-of-two": "Sister, breathe on my count. Stranger, whatever it sings next, don't sing it back.",
  "regional-draft-the-knight-in-the-pew": "I swore I'd never let go. Heaven appears to have taken me at my word.",
  "regional-draft-the-foremans-canary": "That bird can tell you who gave the order. Ask it if they ever counted my crew.",
  "regional-draft-the-rival-riveters": "I hammered it. He sang the runes in. Go on, tell the shield which of us it belongs to.",
  "regional-draft-the-telescope-thief": "The chart says they landed. I watched their lights drift past the tower with my own eyes. I'll trust those.",
  "regional-draft-the-star-in-the-jar": "Confiscated light, one unit. Sealed and inert. Please put your hand where I can see it.",
  "regional-draft-the-surgeons-debt": "Hold the lamp closer. If Heaven wants him dead, it can wait its turn.",
  "regional-draft-the-girl-who-sells-shade": "You'd be surprised what a shadow's worth to a man who hasn't had one all day.",
  "regional-draft-the-rider-who-wont-land": "Orders say to land. Funny how they don't say who'll be waiting when I do.",
  "regional-draft-the-lantern-couple": "He lights his when mine goes dark. We've never missed a night. Here. He'll know my handwriting.",
  "regional-draft-the-pilgrim-who-turned-back": "It used to point home. I've been walking long enough to know the needle isn't what's broken.",
  "regional-draft-the-bird-that-prays": "He knows every prayer I've taught him. I wish he'd forget that one.",
  "global-draft-cracked-halo": "It won't light the candle anymore. Strange thing is, I still cup my hand around it when the wind comes.",
  "global-draft-two-fortunes": "You'll notice I let you cut the deck. When it tells you something ugly, I don't want to hear that I stacked it.",
  "regional-draft-the-blind-seer": "I turned my good eye away from that star long ago. It still finds me in the water.",
  "vault": "Leave the door the way you found it. I like to hear how long a man stands there before he knocks.",
  "greed-bargain": "Most men ask me to keep their gold. Gold doesn't need keeping. Show me something you'd miss.",
  "sin-greed": SIN_SHOP_GREETINGS.greed,
  "sin-sloth": SIN_SHOP_GREETINGS.sloth,
  "sin-envy": SIN_SHOP_GREETINGS.envy,
  "sin-lust": SIN_SHOP_GREETINGS.lust,
  "sin-pride": SIN_SHOP_GREETINGS.pride,
  "sin-gluttony": SIN_SHOP_GREETINGS.gluttony,
  "sin-wrath": "I know the sound of those steps. Mine used to be louder.",
  "global-draft-greeds-gaming-hall": "Hear that rattle? That's my last customer trying to get his luck back.",
};

/** Look up authored speech without turning scene descriptions into dialogue. */
export function eventCharacterDialogue(event: DevEvent): string | undefined {
  return event.character ? VOICES[event.id] : undefined;
}
