import { useState } from 'react';
import { getRunArtifact, listRunArtifactIds, type RunArtifactId } from '../../../../shared/game/hellArtifacts';
import { hellCurseRule } from '../../../../shared/game/hellArtifactRelics';
import { Button } from '../../ui/Button';
import { ModalDialog } from '../../ui/ModalDialog';
import { ArtifactIllustration, hasArtifactIllustration } from '../ArtifactIllustration';
import { GiftEffects, GiftObject, previewFor } from '../HellGiftOffers';
import { hellGiftArt, HellGiftSeal } from '../HellGiftSeal';
import { SinCurseSeal } from '../SinCurseSeal';
import { WorldCurseShowcase } from './WorldCurseShowcase';
import { WORLD_CURSES } from './worldCurseCatalog';
import './artifactLibrary.css';

type Category = 'Sin Curses' | 'World Curses' | 'Artifacts' | 'Card gifts';
const GROUPS: readonly Category[] = ['Sin Curses', 'World Curses', 'Artifacts', 'Card gifts'];

const catalog = listRunArtifactIds().map(id => {
  const offer = getRunArtifact(id, true);
  const curse = hellCurseRule(id);
  const preview = previewFor(offer, true);
  const category: Category = curse ? 'Sin Curses' : 'cards' in preview ? 'Card gifts' : 'Artifacts';
  const host = id === 'ember-heart' ? 'gluttony' : id.split('-')[0] ?? '';
  const source = ['pride', 'greed', 'lust', 'envy', 'gluttony', 'sloth'].includes(host)
    ? host[0]!.toUpperCase() + host.slice(1) : 'Legacy';
  return { id, offer, preview, category, source, name: curse?.name ?? hellGiftArt[id][0],
    variant: id === 'lust-crimson-fixation' ? 'Legacy variant' : undefined };
});

/** Browse the real run-only gift definitions without rolling or granting them. */
export function ArtifactLibrary() {
  const [group, setGroup] = useState<Category>('Sin Curses');
  const [filter, setFilter] = useState('');
  const [inspected, setInspected] = useState<RunArtifactId>();
  const details = catalog.find(entry => entry.id === inspected);
  const needle = filter.trim().toLowerCase();
  const visible = catalog.filter(entry => entry.category === group &&
    [entry.name, entry.source, entry.offer.detail].some(value => value.toLowerCase().includes(needle)));
  const close = () => setInspected(undefined);
  return <section className="artifact-library col-span-full" aria-label="Artifact catalog">
    <header><h2>Artifacts &amp; Curses</h2><p>Run-only relics, curses, and card gifts.</p></header>
    <div className="artifact-library-filters">
      <nav aria-label="Artifact categories">{GROUPS.map(category => <button key={category} type="button"
        aria-pressed={group === category} onClick={() => { setGroup(category); setFilter(''); }}>
        {category} <small>{category === 'World Curses' ? WORLD_CURSES.length : catalog.filter(entry => entry.category === category).length}</small>
      </button>)}</nav>
      <input type="search" aria-label={'Search ' + group} placeholder={'Search ' + group.toLowerCase()} value={filter}
        onChange={event => setFilter(event.currentTarget.value)} />
    </div>
    {group === 'World Curses' ? <WorldCurseShowcase search={needle}/> : <>
    {visible.length === 0 && <p role="status">No matches.</p>}
    <ul className="artifact-library-grid">
      {visible.map(({ id, offer, name, source, variant }) => <li key={id}>
        <button type="button" aria-haspopup="dialog" onClick={() => setInspected(id)} aria-label={'Inspect ' + name + (variant ? ', ' + variant : '')}>
          {group === 'Sin Curses' ? <SinCurseSeal gift={id}/> : <span className="artifact-library-plate" style={{ color: offer.color }}>
            {hasArtifactIllustration(id) ? <ArtifactIllustration id={id} size={76} className="artifact-library-object" />
              : <HellGiftSeal gift={id} />}
          </span>}
          <span className="artifact-library-caption"><small>{source}{variant ? ' · ' + variant : ''}</small><strong>{name}</strong>
            {group === 'Sin Curses' && <GiftEffects offer={offer} />}
          </span>
        </button>
      </li>)}
    </ul>
    </>}
    {details && <ModalDialog title={details.name} subtitle={details.source} onDismiss={close} isWide
      actions={<Button className="col-span-2" variant="menu" onClick={close} autoFocus>Close</Button>}>
      <div className="artifact-library-inspection">
        {details.category === 'Sin Curses' ? <SinCurseSeal gift={details.id}/> : hasArtifactIllustration(details.id)
          ? <ArtifactIllustration id={details.id} size={128} className="artifact-library-object" />
          : 'gift' in details.preview && <span className="artifact-library-plate" style={{ color: details.offer.color }}><HellGiftSeal gift={details.id} /></span>}
        {'cards' in details.preview ? <GiftObject preview={details.preview} /> : <GiftEffects offer={details.offer} />}
      </div>
    </ModalDialog>}
  </section>;
}
