import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEROES, type HeroId } from '../../shared/game/heroes.ts';
import { bossEntranceOf } from './bossEntrances.ts';

// --- BOSS DIALOGUE ---
void test('Envy uses the user’s opener in two caption beats', () => {
  const { line, captions, voice } = bossEntranceOf('envy');
  assert.deepEqual(captions?.map(({ text }) => text), ['I cannot stand that Xaten favours thee.', 'What makes you so special?']);
  assert.equal(captions?.map(({ text }) => text).join(' '), line);
  assert.ok(captions && captions[0]!.endMs < captions[1]!.startMs);
  assert.equal(voice, undefined);
});
void test('Raziel delivers the library warning with a pause before the threat', () => {
  const { line, captions, durationMs, voice } = bossEntranceOf('grandangelRaziel');
  assert.equal(captions?.map(({ text }) => text).join(' '), line);
  assert.equal(captions?.at(-1)?.text, 'Or I WILL MAKE YOU!');
  assert.ok(captions?.every(({ endMs }, i) => endMs < (captions[i + 1]?.startMs ?? durationMs ?? 0)));
  assert.equal(voice, undefined);
});
void test('Azula uses her approved Sable Vault opener with a pause before FALL', () => {
  const { line, captions, voice } = bossEntranceOf('mageBorneAzula');
  assert.deepEqual(captions?.map(({ text }) => text), [
    'I knew you were coming. I saw the millions of possibilities.',
    'This is the one where you FALL.',
  ]);
  assert.equal(captions?.map(({ text }) => text).join(' '), line);
  assert.ok(captions && captions[0]!.endMs < captions[1]!.startMs);
  assert.equal(voice, undefined);
});
void test('Elf Queen Lisan uses her approved title and three caption beats', () => {
  const { epithet, line, captions, durationMs, voice } = bossEntranceOf('elfQueen');
  assert.equal(HEROES.elfQueen.name, 'Elf Queen Lisan');
  assert.equal(epithet, 'Madain of the Forest');
  assert.deepEqual(captions?.map(({ text }) => text), [
    'I am Lisan, Queen of the Elves, Madain of the Forest.',
    'Beneath these boughs, your conquest ends.',
    'Not one more life shall be lost to your ambition.',
  ]);
  assert.equal(captions?.map(({ text }) => text).join(' '), line);
  assert.ok(captions?.every(({ endMs }, i) => endMs < (captions[i + 1]?.startMs ?? durationMs ?? 0)));
  assert.equal(voice, undefined);
});
void test('Geonosis uses the three approved chapel captions without adding a recording', () => {
  const { line, captions, durationMs, voice } = bossEntranceOf('grandangelGeonosis');
  assert.deepEqual(captions?.map(caption => caption.text), [
    'Silent night, holy night.', 'All is calm, all is bright.', 'Sleep in heavenly peace.',
  ]);
  assert.equal(captions?.map(caption => caption.text).join(' '), line);
  assert.ok(captions?.every(({ endMs }, i) => endMs < (captions[i + 1]?.startMs ?? durationMs ?? 0)));
  assert.equal(voice, undefined);
});

void test('every boss has a distinct, short introduction without naming the player', () => {
  const bossIds = Object.keys(HEROES).filter((id): id is HeroId => Object.hasOwn(HEROES, id)).filter((id) => HEROES[id].tier === 'boss');
  const lines = bossIds.map((id) => {
    const { epithet, line, captions, voice } = bossEntranceOf(id);
    const timedCaptions = voice?.captions ?? captions;
    assert.notEqual(epithet, 'Champion of the Realm', id);
    assert.ok(line.trim() && (timedCaptions?.every(({ text }) => text.length <= 100) ?? line.length <= 100), id);
    // Cambiel's approved phrase hints at the Sin without naming the protagonist.
    const identityText = id === 'grandangelCambiel' ? line.replace('grief and wraith', 'grief')
      : id === 'holyKing' ? line.replace('Your Wraith stops here!', '')
      : id === 'kemor' ? line.replace('Your wrath is admirable.', '') : line;
    assert.doesNotMatch(identityText, /\b(?:wrath|wraith)\b/i, id);
    return line;
  });
  assert.equal(new Set(lines).size, lines.length);
});

void test('Cambiel introduces himself in two readable, unvoiced beats', () => {
  const { line, captions, durationMs, voice } = bossEntranceOf('grandangelCambiel');
  assert.equal(voice, undefined);
  assert.deepEqual(captions?.map(({ text }) => text), [
    'I BEAR WITNESS to the birth of the new lord of sin.',
    'Show me the grief and wraith that the Grand Heavens feared!',
  ]);
  assert.equal(captions.map(({ text }) => text).join(' '), line);
  assert.ok(captions[0]!.endMs < captions[1]!.startMs);
  assert.ok(captions[1]!.endMs < (durationMs ?? 0));
});

void test('Arturus uses three readable entrance beats', () => {
  const { line, captions, durationMs, voice } = bossEntranceOf('holyKing');
  assert.deepEqual(captions?.map(({ text }) => text), [
    'For the good of my kingdom!',
    'Begone, foul demon!',
    'Your Wraith stops here!',
  ]);
  assert.equal(captions.map(({ text }) => text).join(' '), line);
  assert.ok(captions.every(({ endMs }, i) => endMs < (captions[i + 1]?.startMs ?? durationMs ?? 0)));
  assert.equal(voice, undefined);
});

void test('the Hero of the North uses the approved Frostwatch opener', () => {
  const { line, captions, voice } = bossEntranceOf('heroOfTheNorth');
  assert.equal(line, 'So, that old man has fallen. What a shame. I will not be the next. Raise your blade. I have yet to be defeated.');
  assert.equal(captions?.map(({ text }) => text).join(' '), line);
  assert.equal(voice, undefined);
});

void test('Sloth keeps the approved short opener and pause', () => {
  const { line, voice } = bossEntranceOf('sloth');
  assert.equal(line, 'Oh, we.. meet. Show me thy power.');
  assert.equal(voice, undefined);
});

void test('General Khan uses the approved Giltgate opener', () => {
  const { epithet, line, captions, durationMs, voice } = bossEntranceOf('twinAxeKnight');
  assert.equal(epithet, 'The Gauntlet of Giltgate');
  assert.deepEqual(captions?.map(({ text }) => text), [
    'The Destined Calamity has come.',
    'I am General Khan, the Gauntlet of Giltgate. I will stop you here with all might.',
    'Prepare DEMON.',
  ]);
  assert.equal(captions.map(({ text }) => text).join(' '), line);
  assert.ok(captions.every(({ endMs }, i) => endMs < (captions[i + 1]?.startMs ?? durationMs ?? 0)));
  assert.equal(voice, undefined);
});

void test('Greed bears the Gold Glutton title', () => {
  const { epithet, line, voice } = bossEntranceOf('greed');
  assert.equal(epithet, 'The Gold Glutton');
  assert.equal(line, 'THIEF! Who goes there? This gold is MINE!');
  assert.equal(voice, undefined);
});

void test('Rio captions and Sol dialogue still match their recorded scripts', () => {
  const rio = bossEntranceOf('grandGriffon');
  assert.equal(rio.voiceStartMs! + rio.voice!.captions!.at(-1)!.startMs - rio.landingMs!, 310);
  assert.equal(rio.voice?.cue, 'bossRioVoice');
  assert.equal(rio.voice?.captions?.map(({ text }) => text).join(' ').toLowerCase(), rio.line.toLowerCase());
  const sol = bossEntranceOf('holyDragon');
  assert.equal(sol.voice?.cue, 'bossUncVoice');
  assert.equal(sol.line, 'I kept this flame when your kingdom was ash.');
});

void test('Kemor uses the Lord Nyx recording and three synchronized captions', () => {
  const intro = bossEntranceOf('kemor');
  assert.equal(intro.voice?.cue, 'bossKemorVoice');
  const captions = intro.voice?.captions ?? [];
  assert.equal(captions.length, 3);
  assert.equal(captions.map(caption => caption.text).join(' '), intro.line);
  assert.ok(captions.at(-1)!.endMs <= intro.voice!.durationMs);
});
