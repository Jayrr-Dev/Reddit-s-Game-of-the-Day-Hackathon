// --- PROFILE CURSES ---
// The Profile tab's Curses box: every curse and drawback the run carries now,
// with its terms and how long it lasts. The list itself comes from the shared
// activeRunCurses(), so this file only draws it.
import type { RunCurseSeal, RunCurseView } from '../../../shared/game/runCurses';
import { worldCurseFor } from '../../../shared/game/worldCurses';
import { Glyph } from '../ui/Glyph';
import { WorldSeal } from './menu/WorldCurseShowcase';
import { SinCurseSeal } from './SinCurseSeal';

// --- SEAL ---
/** The curse's own ink seal where it has one, else a plain skull. */
function CurseSeal({ seal }: { seal: RunCurseSeal }) {
  const world = seal.kind === 'world' ? worldCurseFor(seal.id) : undefined;
  return <span className="profile-curse-seal" aria-hidden="true">
    {world ? <WorldSeal curse={world} /> : seal.kind === 'sin' ? <SinCurseSeal gift={seal.id} /> : <Glyph name="skull" className="text-hp" />}
  </span>;
}

// --- PANEL ---
/** Curses box; shows an empty line when the run carries none. */
export function ProfileCurses({ curses }: { curses: readonly RunCurseView[] }) {
  return <section className="profile-stat-panel profile-curses" aria-label="Curses">
    <header><h3>Curses</h3>{curses.length > 0 && <small>{curses.length} active</small>}</header>
    {curses.length === 0 ? <p>No curses on this run.</p> : <ul>{curses.map(curse => <li key={curse.key}>
      <CurseSeal seal={curse.seal} />
      <div>
        <div className="profile-curse-title"><strong>{curse.name}</strong><span className="profile-curse-duration">{curse.duration}</span></div>
        <small>{curse.source}</small>
        <ul className="profile-curse-effects">{curse.effects.map(effect =>
          <li key={effect} {...(effect.startsWith('−') && { 'data-drawback': true })}>{effect}</li>)}</ul>
      </div>
    </li>)}</ul>}
  </section>;
}
