import type { HellHostId } from './hellArtifacts.ts';
import { hashSeed, pickOne } from './rng.ts';

const OPENING_LINES = {
  pride: [
    'Stand. If I had wanted a bow, I would have asked for one.',
    'Take only what thou canst carry without kneeling.',
    'A title is easily won. Let us see how long thou canst keep it.',
    'I grant thee this, Lord of Sin. Do not make me explain why.',
    'Choose for thyself. I have heard enough men call obedience a virtue.',
    'If thou shouldst fail, do not tell them whose gift thou carried.',
    // Homage to the serene, untouchable arrogance of Pride: pity for the weak, and the right to decide.
    'Hate me if it comforts thee. I have never found the strength to hate anything beneath me.',
    'Only the frightened hurry. I have never once had cause to.',
    'Who decided thou couldst not win? Name him. I shall decide otherwise.',
    'Every race has its summit. Thou art standing in my shadow upon it.',
    'Those who hate me grow too weak to raise a hand. It is not cruelty. Merely nature.',
    'Look down, Lord of Sin, and tell me what thou feelest. I feel only pity.',
  ],
  greed: [
    'One gift. I count the things I give away, too.',
    'Hands where I can see them. Yes, even yours, Sin Lord.',
    'Not that stack! The gifts are over here.',
    'Take one, and don’t let me hear a second coin hit thy pocket.',
    'I said a gift, not a share. There is a difference.',
    'See that gleam? That one’s mine. Look a little to the left.',
  ],
  lust: [
    'Thou needst not tell me what brought thee back. I can hear it when thou goest quiet.',
    'Come closer. The things we want sound different when no one else can hear.',
    'There is a gift here thou hast already looked at twice.',
    'Tell me no. I should like to hear how much thou meanest it.',
    'Take what tempts thee, Sin Lord. I shan’t ask what thou mistook it for.',
    'Thou canst leave without a word. That is not the same as leaving without a wish.',
  ],
  envy: [
    'Look all thou wilt. I know what is mine. It is what Xatan saw in thee that troubles me.',
    'Pick something. I should like to know what thou thinkest is worth keeping.',
    'Has Xatan told thee why? No. I suppose that would spoil it.',
    'Take a little thing. Thou hast already taken the thing I wanted.',
    'I have a place for everything. I still cannot think where to put thee.',
    'Do not thank me. Tell me what Xatan said when I was not there.',
  ],
  gluttony: [
    'Take one. If I wait any longer, I shall take the rest.',
    'Thou canst hear it too, canst thou not? Something under the table.',
    'Come in, Sin Lord. Don’t stand there till the candles burn down. I’ll eat those, too.',
    'Choose before I taste it. I can never stop at tasting.',
    'There was more when I laid it out. That is all I’ll say.',
    'I thought I knew hunger. Then I heard thee at the door.',
  ],
  sloth: [
    'Take what thou wilt. I put it there so I would not have to rise.',
    'If thou must speak, speak softly. I had almost fallen asleep.',
    'I meant to put those away. It can wait another age.',
    'Sit, if thou hast a little time to waste. I find it does not mind.',
    'Oh. It’s thee. I wondered when the footsteps would stop.',
    'Take thy time. Or don’t. It will pass all the same.',
  ],
} satisfies Record<HellHostId, readonly string[]>;

/** Presentation only: a separate seed leaves the host and gift rolls untouched. */
export function hellOpeningLine(hostId: HellHostId, sceneSeed: string, original: string, expanded: boolean): string {
  if (!expanded) return original;
  return pickOne(hashSeed('conquest-sin-opening-line:' + hostId + ':' + sceneSeed), [original, ...OPENING_LINES[hostId]])[0];
}

const LINGER_LINES = {
  pride: 'A crown is lighter before anyone sees thee wear it.',
  greed: 'A gift is cheaper than letting a debt go unpaid.',
  lust: 'There is a difference between being wanted and being missed.',
  envy: 'I have kept finer things than a favour. None has kept me awake so long.',
  gluttony: 'Funny how soon the first bite tastes of nothing.',
  sloth: 'The stone will remember that thou stood here. I may not.',
} satisfies Record<HellHostId, string>;

export function hellOpeningFollowUp(host: HellHostId): string {
  return LINGER_LINES[host];
}

const IMPATIENT_LINES = {
  pride: [
    'I asked thee to choose, not to hold court.',
    'I did not offer thee a throne. Why art thou still here?',
    'Decide. I will not mistake stillness for dignity twice.',
  ],
  greed: [
    'Pick! I’m beginning to miss them already.',
    'If thou wouldst count them again, start on the way out.',
    'Take one before I change my mind about the one.',
  ],
  lust: [
    'If thou meanest to stay, say so. This silence grows tiresome.',
    'Want it or leave it. I am done watching thee pretend.',
    'The candles are burning through their wicks, dear Lord of Sin.',
  ],
  envy: [
    'Is this how long Xatan had to wait for an answer?',
    'If none of it pleases thee, stop looking at it.',
    'Thou lookest at each of them as if waiting for a better gift.',
  ],
  gluttony: [
    'Pick before my patience gets hungry, too.',
    'That one, this one, any one. I can hear my teeth.',
    'If thou willst not take it, move thy fingers.',
  ],
  sloth: [
    'Still here? I was hoping to sleep before thou noticed.',
    'Choose now, if only so I need not ask again.',
    'I have waited longer. I did not enjoy it then, either.',
  ],
} satisfies Record<HellHostId, readonly string[]>;

export function hellOpeningImpatientLine(host: HellHostId, sceneSeed: string): string {
  return pickOne(hashSeed('conquest-sin-impatient-line:' + host + ':' + sceneSeed), IMPATIENT_LINES[host])[0];
}
