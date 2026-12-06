// ===================================================================
// SOUND LIBRARY
// The training menu's Sounds tab: every music loop on top, then the
// ambience beds, then every sound effect. Tapping a row plays it once
// (music at the music volume, the rest at the sound-effect volume).
// ===================================================================

import type { ReactNode } from 'react';
import { Glyph } from '../../ui/Glyph';
import { AMBIENCE_TRACKS, MUSIC_TRACKS, type AudioTrack } from '../../../lib/mapAudio';
import { SOUND_EFFECTS, type AudioChannel } from '../../../lib/gameAudio';
import { useSoundPreview, type SoundPreviewControls } from '../../../hooks/useSoundPreview';

// --- TYPES ---
type SoundSection = { label: string; channel: AudioChannel; tracks: readonly AudioTrack[] };

// --- CONSTANTS ---
/**
 * Sound effect groups for review, matched on the sound's name in this order
 * (first match wins, so Bosses claims "Boss ..." before Combat sees "blade").
 * Anything unmatched lands in Other, so a new sound is never hidden.
 */
const SFX_GROUPS: readonly { label: string; match: RegExp }[] = [
  { label: 'Bosses', match: /^(boss|mikhael|metatron|cerviel|tempest|griffon|sloth|unc |gate |dragonfire|meteor)/ },
  { label: 'Deaths', match: /death/ },
  { label: 'Weapons and hits', match: /^(blade|blunt|arrow|axe|hammer swing|sword|siege|swift|bolt|shot|cannon|musket|barrel|armor|guard)/ },
  { label: 'Magic', match: /^(magic|arcane|fire crash|defensive spell|storm|invincible)/ },
  { label: 'Statuses', match: /^(burn|bleed|poison|shock|frost|hex|curse|buff|enemy major buff|cloak)/ },
  { label: 'Movement', match: /^(move|rush|backstep|charge|push|enemy step)/ },
  { label: 'Cards and UI', match: /^(card|draw|discard|shuffle|menu|hover|rune click|turn end|remove|grave|imbue|utility|potion|heal|respec|equip|unequip)/ },
  { label: 'Rewards and shop', match: /^(reward|level up|hero level|pandora|legendary|artifact|shop|victory|hell gift|well coin)/ },
  { label: 'Map and events', match: /^(inn|forge|door|bucket|conquest|battle start)/ },
];

/**
 * Music groups. Area scores are the battle music for their area (the boss
 * theme and the orchestral alternate join them); "(exploration)" takes play
 * on the map; the title, shop, inn and rest tracks are menus and rest.
 */
const MUSIC_GROUPS: readonly { label: string; match: RegExp }[] = [
  { label: 'Exploration', match: /\(exploration\)$/ },
  { label: 'Menus and rest', match: /^(home|gateway of souls|wayside inn|wandering)$/ },
  { label: 'Battle', match: /./ },
];

// --- HELPERS ---
/**
 * Splits a track list into named groups (first match wins); unmatched tracks
 * land in Other. displayOrder lists the groups top to bottom when it differs
 * from the matching order.
 */
const groupTracks = (title: string, channel: AudioChannel, tracks: readonly AudioTrack[],
  groups: readonly { label: string; match: RegExp }[], displayOrder = groups.map(group => group.label)): SoundSection[] => {
  const groupOf = (track: AudioTrack) =>
    groups.find(group => group.match.test(track.name.toLowerCase()))?.label ?? 'Other';
  return [...displayOrder, 'Other']
    .map(label => ({ label: title + ' · ' + label, channel, tracks: tracks.filter(track => groupOf(track) === label) }))
    .filter(section => section.tracks.length > 0);
};

/** The tab's sections, in display order: battle music first, as asked. */
const SECTIONS: readonly SoundSection[] = [
  ...groupTracks('Music', 'music', MUSIC_TRACKS, MUSIC_GROUPS, ['Battle', 'Exploration', 'Menus and rest']),
  { label: 'Ambience', channel: 'sfx', tracks: AMBIENCE_TRACKS },
  ...groupTracks('Sound effects', 'sfx', SOUND_EFFECTS, SFX_GROUPS),
];

// --- SUBCOMPONENTS ---
/** One playable row; lit while its file is playing. */
const SoundRow = ({ track, channel, preview }: { track: AudioTrack; channel: AudioChannel; preview: SoundPreviewControls }) => {
  const isPlaying = preview.playingUrl === track.url;
  return (
    <button
      type="button"
      className="training-sound"
      data-own-sound
      aria-pressed={isPlaying}
      aria-label={(isPlaying ? 'Stop ' : 'Play ') + track.name}
      onClick={() => preview.toggle(track.url, channel)}
    >
      <Glyph name="speaker" className="size-3.5 shrink-0" />
      <span>{track.name}</span>
    </button>
  );
};

// --- COMPONENT ---
/** Lists every sound by section; renderHeading draws the picker's section heading. */
export const SoundLibrary = ({ renderHeading }: { renderHeading: (label: string) => ReactNode }) => {
  const preview = useSoundPreview();
  return (
    <>
      {SECTIONS.map((section) => (
        <div key={section.label} className="contents">
          {renderHeading(section.label + ' (' + section.tracks.length + ')')}
          {section.tracks.map((track) => (
            <SoundRow key={track.name + ":" + track.url} track={track} channel={section.channel} preview={preview} />
          ))}
        </div>
      ))}
    </>
  );
};
