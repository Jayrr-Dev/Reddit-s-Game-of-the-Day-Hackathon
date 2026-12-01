// --- DEV EVENTS TAB ---
import { useLayoutEffect, useRef, useState } from 'react';
import ruins from '../../../assets/terrain/ancient-ruins.webp';
import forge from '../../../assets/terrain/dwarf-forge-hall.webp';
import shrine from '../../../assets/terrain/monastery.webp';
import crypt from '../../../assets/terrain/dungeon.webp';
import grave from '../../../assets/terrain/birch-grove.webp';
import bridge from '../../../assets/terrain/river-bridge.webp';
import forest from '../../../assets/terrain/elven-forest.webp';
import highlands from '../../../assets/terrain/mountain-pass.webp';
import roadside from '../../../assets/terrain/wayside-road.webp';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import hell from '../../../assets/npcs/sin-lair-pride.webp';
import vault from '../../../assets/terrain/boss/secret/gilded-vault.webp';
import { EncounterChoice, EncounterImage, EncounterScene } from '../EncounterScene';
import { InnIllustration } from '../VillageInterior';
import { SectionHeading } from '../SectionHeading';
import { SinRoomArt } from '../SinRoomArt';
import { HELL_HOSTS, openingLairPlate, sinFromRoomArt } from '../../../content/sinScenes';
import { DEV_EVENTS, EVENT_RARITIES, EVENT_TYPES, EVENT_TYPE_COPY, type DevEvent } from './devEvents';
import './eventLibrary.css';

const ART: Readonly<Record<string,string>> = { ruins, forge, shrine, cache:crypt, grave, vault, pandora:crypt, bridge, forest, highlands, roadside, hell };

/** Selects the same scene for the thumbnail and the full-screen preview. */
function EventArt({ event, tile=false }: { event: DevEvent; tile?: boolean }) {
  if (event.art === 'inn') return <InnIllustration/>;
  const sin = sinFromRoomArt(event.art);
  if (sin) return <SinRoomArt sin={sin} tile={tile}/>;
  const src = ART[event.art] ?? event.art;
  return tile ? <ProgressiveImg src={src} alt="" loading="lazy" decoding="async"/> : <EncounterImage src={src}/>;
}

/** Preview choices explain their outcomes without changing a game, unlock, or save. */
function EventPreview({ event, onClose }: { event: DevEvent; onClose: () => void }) {
  const [result, setResult] = useState<string>();
  const [hostIndex, setHostIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);
  const host = event.id === 'hell-artifacts' ? HELL_HOSTS[hostIndex] : undefined;
  return <dialog ref={dialog} className="dev-event-preview" aria-label={event.title + ' event preview'}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar">
      <button type="button" onClick={onClose} autoFocus>Back to events</button>
      <span>Dev preview · No run changes</span>
      {result && <button type="button" onClick={() => setResult(undefined)}>Reset preview</button>}
    </div>
    <EncounterScene title={event.title} kicker={event.rarity}
      art={host ? openingLairPlate(host.id) ? <SinRoomArt sin={host.id} opening />
        : <ProgressiveImg className="encounter-image sin-opening-art" data-source-side={host.side}
          src={host.backdrop} alt="" style={{objectPosition: host.focus + ' center'}}/>
        : <EventArt event={event}/>}
      description={<>
        <p>{event.description}</p>
        {host ? <>
          <p><strong>{host.lair}</strong></p>
          <p>{host.line}</p>
          <label className="dev-event-host">Preview host
            <select value={hostIndex} onChange={change => { setHostIndex(Number(change.currentTarget.value)); setResult(undefined); }}>
              {HELL_HOSTS.map((entry,index) => <option key={entry.name} value={index}>{entry.name}</option>)}
            </select>
          </label>
        </> : event.character && event.character !== event.title && <p><strong>Character:</strong> {event.character}</p>}
      </>}
      result={result && <span>Preview: {result}</span>}>
      {event.choices.map(choice => <EncounterChoice key={choice.label} label={choice.label} detail={choice.detail}
        onClick={() => setResult(choice.detail)}/>)}
    </EncounterScene>
  </dialog>;
}

/** A read-only roster of currently implemented encounters and their review rarity. */
export function EventLibrary() {
  const [active, setActive] = useState<DevEvent>();
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('All');
  if (active) return <EventPreview key={active.id} event={active} onClose={() => setActive(undefined)}/>;
  const needle = query.trim().toLowerCase();
  const rows = DEV_EVENTS.filter(event => (tier === 'All' || event.rarity === tier)
    && [event.title,event.character,event.location,event.type].some(value => value?.toLowerCase().includes(needle)));
  return <section className="dev-event-library" aria-label="Event library">
    <header>
      <h2>Event library</h2>
      <p>Preview the scene, its choices, and what each one does. Rarities here are review tiers; they don’t change encounter odds.</p>
      <div className="dev-event-filters">
        <label>Search events<input value={query} onChange={event => setQuery(event.currentTarget.value)} placeholder="Title, character, or location"/></label>
        <label>Rarity<select value={tier} onChange={event => setTier(event.currentTarget.value)}>
          {['All', ...EVENT_RARITIES].map(value => <option key={value}>{value}</option>)}
        </select></label>
      </div>
    </header>
    {rows.length === 0 && <p>No events match those filters.</p>}
    {EVENT_TYPES.map(type => {
      const group = rows.filter(event => event.type === type);
      if (!group.length && (needle || tier !== 'All')) return null;
      return <section key={type} className="dev-event-group" aria-label={type + ' events'}>
        <SectionHeading>{type} ({group.length})</SectionHeading>
        <p>{EVENT_TYPE_COPY[type]}</p>
        <ul>{group.map(event => <li key={event.id}>
          <button type="button" aria-label={'Preview ' + event.title} onClick={() => setActive(event)}>
            <span className="dev-event-thumb" aria-hidden="true"><EventArt event={event} tile/></span>
            <span className="dev-event-card-copy"><span className="dev-event-rarity" data-tier={event.rarity}>{event.rarity}</span>
              <strong>{event.title}</strong>
              {(event.location || (event.character && event.character !== event.title)) &&
                <small>{[event.character === event.title ? undefined : event.character, event.location].filter(Boolean).join(' · ')}</small>}
            </span>
          </button>
        </li>)}</ul>
      </section>;
    })}
  </section>;
}
