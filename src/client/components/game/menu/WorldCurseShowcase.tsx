import { useId, useState } from 'react';
import { Button } from '../../ui/Button';
import { ModalDialog } from '../../ui/ModalDialog';
import { WORLD_CURSES, WORLD_CURSE_TYPES, type WorldCurse, type WorldCurseType } from './worldCurseCatalog';
import './worldCurseShowcase.css';

const RIMS: Record<WorldCurseType, string> = {
  Conquest: 'M48 3 75 15 92 39 88 68 70 89 48 94 26 89 8 68 4 39 21 15Z',
  War: 'M48 4 62 13 79 10 83 28 94 39 87 55 91 72 73 78 62 92 48 87 34 92 23 78 5 72 9 55 2 39 13 28 17 10 34 13Z',
  Famine: 'M48 4 70 10 87 27 92 51 80 77 61 92 35 92 16 77 4 51 9 27 26 10Z',
  Death: 'M48 3 69 14 88 28 91 54 76 77 48 94 20 77 5 54 8 28 27 14Z',
};

/** Fractured wax and an engraved motif, with a silhouette shared by the curse family. */
export function WorldSeal({ curse }: { curse: WorldCurse }) {
  const fill = useId();
  return <svg className="world-curse-seal" viewBox="-4 -4 104 104" data-curse-family={curse.family} aria-hidden="true">
    <defs><radialGradient id={fill} cx=".34" cy=".28" r=".77">
      <stop stopColor="var(--curse-wax-light)"/><stop offset="1" stopColor="var(--curse-wax-dark)"/>
    </radialGradient></defs>
    <path d={RIMS[curse.family]} fill={'url(#' + fill + ')'} stroke="var(--curse-rim)" strokeWidth="2"/>
    <path d={RIMS[curse.family]} transform="translate(6 6) scale(.875)" fill="none" stroke="var(--curse-rim)" strokeOpacity=".58" strokeWidth="1.3"/>
    <circle cx="48" cy="48" r="27" fill="var(--curse-wax-dark)" fillOpacity=".69" stroke="var(--curse-rim)" strokeOpacity=".34"/>
    <path d="M48 10v6m0 64v6M10 48h6m64 0h6" stroke="var(--curse-rim)" strokeWidth="2" strokeLinecap="round"/>
    <path d="M23 38l-5 7 3 5-4 6m60 6-4 5 2 4-7 5" stroke="var(--curse-wax-dark)" strokeWidth="1.75" fill="none"/>
    <path d={curse.glyph} transform="translate(28 30) scale(1.65)" stroke="var(--curse-stamp)" strokeWidth="1.5" fill="none"
      strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

/** Read the terms of a curse without granting it or changing the run. */
export function WorldCurseEffects({ curse }: { curse: WorldCurse }) {
  return <ul className="hell-gift-effects world-curse-effects">
    {curse.benefits.map(effect => <li className="hell-gift-effect" key={effect}>
      <span aria-hidden="true">+</span><span><span className="sr-only">Benefit: </span>{effect}</span>
    </li>)}
    {curse.drawbacks.map(effect => <li className="hell-gift-effect" data-drawback key={effect}>
      <span aria-hidden="true">−</span><span><span className="sr-only">Drawback: </span>{effect}</span>
    </li>)}
  </ul>;
}

/** Read-only artifact showcase. The art and effects share the same curse definitions. */
export function WorldCurseShowcase({ search }: { search: string }) {
  const [inspect, setInspect] = useState<WorldCurse>();
  const visible = WORLD_CURSES.filter(curse =>
    [curse.name, curse.family, ...curse.benefits, ...curse.drawbacks].some(text => text.toLowerCase().includes(search)));
  const close = () => setInspect(undefined);
  return <section className="world-curse-showcase" aria-label="World Curse showcase">
    <p className="world-curse-note">Found in Pandora’s Box. Each sign counts one benefit or drawback.</p>
    {!visible.length && <p role="status">No matching World Curses.</p>}
    {WORLD_CURSE_TYPES.map(family => {
      const entries = visible.filter(curse => curse.family === family);
      const first = entries[0];
      if (!first) return null;
      return <section key={family} aria-label={family} data-curse-family={family}>
        <header className="world-curse-family">
          <h3>{family}</h3>
          <span className="world-curse-count" aria-label={first.benefits.length + ' benefits and ' + first.drawbacks.length + ' drawbacks'}>
            <span aria-hidden="true">{'+'.repeat(first.benefits.length)}</span>
            <span aria-hidden="true">{'−'.repeat(first.drawbacks.length)}</span>
          </span>
        </header>
        <ul className="artifact-library-grid world-curse-grid">{entries.map(curse => <li key={curse.id}>
          <button aria-haspopup="dialog" aria-label={'Inspect ' + curse.name} type="button" onClick={() => setInspect(curse)}>
            <WorldSeal curse={curse}/><span className="artifact-library-caption"><strong>{curse.name}</strong>
              <WorldCurseEffects curse={curse}/></span>
          </button>
        </li>)}</ul>
      </section>;
    })}
    {inspect && <ModalDialog isWide title={inspect.name} subtitle={inspect.family + ' World Curse'} onDismiss={close}
      actions={<Button variant="menu" className="col-span-2" onClick={close} autoFocus>Close</Button>}>
      <div className="artifact-library-inspection world-curse-inspect"><WorldSeal curse={inspect}/><WorldCurseEffects curse={inspect}/></div>
    </ModalDialog>}
  </section>;
}
