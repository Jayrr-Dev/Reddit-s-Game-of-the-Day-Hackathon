import { useState } from 'react';
import { Button } from '../../ui/Button';
import { InkCurseSeal } from './InkCurseSeal';
import { ModalDialog } from '../../ui/ModalDialog';
import { WORLD_CURSES, WORLD_CURSE_TYPES, type WorldCurse, type WorldCurseType } from './worldCurseCatalog';
import './worldCurseShowcase.css';

const FAMILY_HUE: Record<WorldCurseType, number> = { Conquest: 39, War: 356, Famine: 82, Death: 269 };
const HUE_SHIFTS = [-11, -7, -3, 0, 4, 8, 13, 19] as const;

/** All curse presentations share the black Disrupt rings without sharing a stamp or glow. */
export function WorldSeal({ curse }: { curse: WorldCurse }) {
  const slot = WORLD_CURSES.filter(entry => entry.family === curse.family).findIndex(entry => entry.id === curse.id);
  const hue = FAMILY_HUE[curse.family] + (HUE_SHIFTS[slot] ?? 0);
  return <InkCurseSeal className="world-curse-seal" stamp={curse.glyph} hue={hue} variation={Math.max(slot, 0)}/>;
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
