// ===================================================================
// BOSS ENTRANCES (DATA)
// How each boss makes its entrance when it first takes the field: the
// epithet on its title card, its line and voice. Which intro animation
// it plays is set in bossIntros.ts. A boss without an entry gets
// DEFAULT_ENTRANCE, so every boss has one. Timings are shared by the overlay
// (BossEntrance), the boss's own arrival (HeroOnField) and index.css
// ("BOSS ENTRANCE"), which must match them.
// ===================================================================

import { KEMOR_TITLE } from '../../shared/game/kemor.ts';
import type { HeroId } from '../../shared/game/heroes';
import { RIO_INTRO_LANDING_MS, RIO_INTRO_LAST_LINE_MS, RIO_INTRO_VOICE_MS } from './rioIntroCue.ts';

// --- TYPES ---
type EntranceCaption = { text: string; startMs: number; endMs: number };

export type BossEntrance = {
  /** A line under the name on the title card. */
  epithet: string;
  line: string;
  durationMs?: number;
  landingMs?: number;
  /** An optional entrance-relative voice start for dialogue spoken in flight. */
  voiceStartMs?: number;
  /** Unvoiced dialogue beats, timed from the start of the entrance. */
  captions?: readonly EntranceCaption[];
  voice?: {
    cue: 'bossUncVoice' | 'bossRioVoice' | 'bossKemorVoice';
    /** End of the spoken line, not including any non-verbal reaction. */
    durationMs: number;
    captions?: readonly EntranceCaption[];
  };
};

// --- TIMING ---
/** The whole entrance, title card included (ms). */
export const BOSS_ENTRANCE_MS = 7600;
/** When the boss lands (ms): shake, dust, halo flare and HP bar fill. */
export const BOSS_LANDING_MS = 1300;

// --- TABLE ---
const DEFAULT_ENTRANCE: BossEntrance = {
  epithet: 'Champion of the Realm',
  line: 'Lay down your arms. This road ends here.',
};

const BOSS_ENTRANCES: Partial<Record<HeroId, BossEntrance>> = {
  angelknightYulael: { epithet: 'Oathkeeper of Starvault', line: 'The stars bear witness. You go no farther.' },
  winterfallStag: { epithet: 'Warden of Winterfall', line: 'Winterfall does not yield. Neither shall I.' },
  kemor: {
    epithet: KEMOR_TITLE,
    line: 'Your wrath is admirable. However.... I cannot have Heaven if you choose to destroy it. HEAVEN IS MINE TO CONQUER!',
    // His name appears after the recording; leave about three seconds before the fade.
    durationMs: 17400,
    voice: {
      cue: 'bossKemorVoice',
      durationMs: 11311,
      captions: [
        { text: 'Your wrath is admirable.', startMs: 0, endMs: 2500 },
        { text: 'However.... I cannot have Heaven if you choose to destroy it.', startMs: 2650, endMs: 7880 },
        { text: 'HEAVEN IS MINE TO CONQUER!', startMs: 8030, endMs: 11280 },
      ],
    },
  },
  colossus: { epithet: 'The Walking Shrine', line: 'You broke the seal. The stone remembers your hand.' },
  holyKing: {
    epithet: 'The Hallowed Crown',
    line: 'For the good of my kingdom! Begone, foul demon! Your Wraith stops here!',
    durationMs: 8600,
    captions: [
      { text: 'For the good of my kingdom!', startMs: 700, endMs: 2850 },
      { text: 'Begone, foul demon!', startMs: 3050, endMs: 4800 },
      { text: 'Your Wraith stops here!', startMs: 5100, endMs: 7100 },
    ],
  },
  greed: {
    epithet: 'The Gold Glutton',
    line: 'THIEF! Who goes there? This gold is MINE!',
  },
  envy: {
    epithet: 'The Borrowed Face',
    line: 'I cannot stand that Xaten favours thee. What makes you so special?',
    durationMs: 9400,
    captions: [
      { text: 'I cannot stand that Xaten favours thee.', startMs: 650, endMs: 4750 },
      { text: 'What makes you so special?', startMs: 5350, endMs: 8750 },
    ],
  },
  mageBorneAstra: {
    epithet: 'Oracle of the Silent Choir',
    line: 'I heard the Seer. I stayed to see if the stars were wrong.',
  },
  cervielSword: {
    epithet: 'One Will in Three Forms',
    line: 'Three of me, and still they asked who would guard the children.',
  },
  grandangelCambiel: {
    epithet: 'The Gilded Shade',
    line: 'I BEAR WITNESS to the birth of the new lord of sin. Show me the grief and wraith that the Grand Heavens feared!',
    durationMs: 10500,
    captions: [
      { text: 'I BEAR WITNESS to the birth of the new lord of sin.', startMs: 700, endMs: 4400 },
      { text: 'Show me the grief and wraith that the Grand Heavens feared!', startMs: 4550, endMs: 8250 },
    ],
  },
  archangelZeruel: {
    epithet: 'Bearer of the Violet Halos',
    line: 'The two at my back are under my wing. Take one more step.',
  },
  grandangelRaziel: {
    epithet: 'Keeper of the Unspoken',
    line: 'You cannot save her, you know? Your vengeance has no purpose but destruction. You can still turn back. Or I WILL MAKE YOU!',
    durationMs: 12400,
    captions: [
      { text: 'You cannot save her, you know?', startMs: 700, endMs: 3250 },
      { text: 'Your vengeance has no purpose but destruction.', startMs: 3500, endMs: 6700 },
      { text: 'You can still turn back.', startMs: 6950, endMs: 9100 },
      { text: 'Or I WILL MAKE YOU!', startMs: 9800, endMs: 11800 },
    ],
  },
  grandangelGeonosis: {
    epithet: 'Harbinger of Whitefall',
    line: 'Silent night, holy night. All is calm, all is bright. Sleep in heavenly peace.',
    durationMs: 11300,
    captions: [
      { text: 'Silent night, holy night.', startMs: 750, endMs: 3500 },
      { text: 'All is calm, all is bright.', startMs: 3800, endMs: 6650 },
      { text: 'Sleep in heavenly peace.', startMs: 6950, endMs: 10750 },
    ],
  },
  zadkielOfDominations: {
    epithet: 'Voice of the Divine Edict',
    line: 'They called it heresy. Is your verdict meant to be any kinder?',
  },
  fulgurDragonknight: {
    epithet: 'The Storm Made Flesh',
    line: 'The road behind you is empty. This one still has people on it.',
  },
  grandangelCherubiel: {
    epithet: 'Warden of the Broken Halo',
    line: 'Look at this halo. You can break a thing and still fail to make it kneel.',
  },
  mageBorneAzula: {
    epithet: 'The Sevenfold Oracle',
    line: 'I knew you were coming. I saw the millions of possibilities. This is the one where you FALL.',
    durationMs: 10800,
    captions: [
      { text: 'I knew you were coming. I saw the millions of possibilities.', startMs: 700, endMs: 5550 },
      { text: 'This is the one where you FALL.', startMs: 6100, endMs: 10100 },
    ],
  },
  grandangelApollyon: { epithet: 'The Unanswered Trumpet', line: 'No trumpet for you, demon. The gates have heard enough.' },
  grandangelSariel: { epithet: 'Blade of the Last Verdict', line: 'Heaven used to ask why. Now it sends me.' },
  lightLordMori: {
    epithet: 'Keeper of the Last Light',
    line: 'My knights put their faith in me. I will not spend their lives to save my own.',
  },
  angelAssassin: { epithet: 'Blade Behind the Veil', line: 'If I can end this unseen, no one else has to draw a blade.' },
  twinAxeKnight: {
    epithet: 'The Gauntlet of Giltgate',
    line: 'The Destined Calamity has come. I am General Khan, the Gauntlet of Giltgate. I will stop you here with all might. Prepare DEMON.',
    durationMs: 12700,
    captions: [
      { text: 'The Destined Calamity has come.', startMs: 700, endMs: 3450 },
      { text: 'I am General Khan, the Gauntlet of Giltgate. I will stop you here with all might.', startMs: 3650, endMs: 9600 },
      { text: 'Prepare DEMON.', startMs: 9850, endMs: 11600 },
    ],
  },
  archangelUriel: { epithet: 'Warden of the Crimson Gate', line: 'I will not ask you to forgive them. I am asking you to let these people pass.' },
  archangelMikhael: { epithet: 'Taxiarch', line: 'Thou hast scattered my host. Now stand before its commander.' },
  sloth: { epithet: 'The Unmoving', line: 'Oh, we.. meet. Show me thy power.' },
  pride: { epithet: 'The Fallen Sovereign', line: 'Seven hundred years. I thought no one could take his seat. Now I feel why it is yours.' },
  lust: { epithet: 'The Veiled Apparition', line: 'I feel what you want. If they all die, will she be any less gone?' },
  gluttony: { epithet: 'The Hollow Hunger', line: 'I can taste it from here. Even I know when a hunger is too big to feed.' },
  holyDragon: { epithet: 'Wyrm of the Last Light', line: 'I kept this flame when your kingdom was ash.', durationMs: 9200, landingMs: 2200, voice: { cue: 'bossUncVoice', durationMs: 4330 } },
  tempestWyrm: { epithet: 'Spear of the Breaking Sky', line: 'They will have the wind at their backs until the last of them is across.', landingMs: 2200 },
  heroOfTheNorth: {
    epithet: 'The Last Hearth',
    line: 'So, that old man has fallen. What a shame. I will not be the next. Raise your blade. I have yet to be defeated.',
    durationMs: 11300,
    captions: [
      { text: 'So, that old man has fallen. What a shame.', startMs: 700, endMs: 4000 },
      { text: 'I will not be the next.', startMs: 4200, endMs: 6150 },
      { text: 'Raise your blade. I have yet to be defeated.', startMs: 6400, endMs: 10200 },
    ],
  },
  elfQueen: {
    epithet: 'Madain of the Forest',
    line: 'I am Lisan, Queen of the Elves, Madain of the Forest. Beneath these boughs, your conquest ends. Not one more life shall be lost to your ambition.',
    durationMs: 13700,
    captions: [
      { text: 'I am Lisan, Queen of the Elves, Madain of the Forest.', startMs: 650, endMs: 5000 },
      { text: 'Beneath these boughs, your conquest ends.', startMs: 5350, endMs: 8500 },
      { text: 'Not one more life shall be lost to your ambition.', startMs: 8850, endMs: 12800 },
    ],
  },
  abbess: { epithet: 'Keeper of the Nave', line: 'I have heard what they called her. I am still waiting to hear her name.' },
  dwarfKing: { epithet: 'King Beneath the Forge', line: 'You can take the gate. You will not take the hands that built it.' },
  heroOfTheSouth: { epithet: 'Blade of the Southern Sun', line: 'I heard what they did. The people behind me did not do it.' },
  desertPrince: { epithet: 'Heir of the Basin', line: 'When the wells ran dry, the throne was only a chair. I will defend the wells.' },
  dragonRiderCaptain: { epithet: 'Captain of the Roost', line: 'The young still cannot fly. That is why I am still here.' },
  previousLordOfWrath: { epithet: 'The Unseated Lord', line: 'Sit in my seat a century. Then tell me which of us has learned to wait.' },
  grandGriffon: {
    landingMs: RIO_INTRO_LANDING_MS,
    voiceStartMs: RIO_INTRO_VOICE_MS,
    epithet: 'Talon of the High Sky',
    line: 'Demon, we meet again. You came for vengeance. So did I. For my master!',
    durationMs: 12800,
    voice: {
      cue: 'bossRioVoice',
      durationMs: 7850,
      captions: [
        { text: 'Demon, we meet again.', startMs: 0, endMs: 2400 },
        { text: 'You came for vengeance.', startMs: 3000, endMs: 4600 },
        { text: 'So did I.', startMs: 5050, endMs: 6100 },
        { text: 'FOR MY MASTER!', startMs: RIO_INTRO_LAST_LINE_MS, endMs: 7800 },
      ],
    },
  },
};

// --- HELPERS ---
/** The entrance a boss makes (its own, or the default). */
export const bossEntranceOf = (heroId: HeroId): BossEntrance =>
  BOSS_ENTRANCES[heroId] ?? DEFAULT_ENTRANCE;
