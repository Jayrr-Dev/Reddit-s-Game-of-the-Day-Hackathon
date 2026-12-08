import { dailyModeName } from '../../../shared/game/features';
import { useEffect, useRef, useState } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { playSound } from '../../lib/gameAudio';
import { playCardStash } from '../../lib/acquisitionAudio';
import { DRAFT_SIZES, ENDLESS_CLASS_TYPES, draftPickProgress, endlessDraftOffers, endlessDraftRefreshes, endlessDraftSize, refreshEndlessDraft, type DraftOffer, type DraftSize, type EndlessDraft } from '../../../shared/game/endlessDraft';
import { createCombatant } from '../../../shared/game/combatant';
import { PileDialog } from './combat/PileDialog';
import type { StarterName } from '../../../shared/game/starters';
import { Button } from '../ui/Button';
import { TabBar } from '../ui/TabBar';
import { CardView } from './CardView';
import { DraftedCardRow } from './DraftedCardRow';
import { ClassPresentation } from './ClassFrame';
import { decksetOwnerOf } from '../../../shared/game/decksetCatalog';
import { decksetShortName } from '../../../shared/game/sandboxDecks';
import { PandoraArtifactButton } from './PandoraArtifact';
import type { PandoraArtifact } from '../../../shared/game/pandoraArtifacts';
import './endlessDraft.css';
import './classPicker.css';

type DraftProps = {
  day: string;
  draft: EndlessDraft;
  pandoraArtifact?: PandoraArtifact | undefined;
  /** The class pick also carries the chosen draft length. */
  onPick: (index: number, size?: DraftSize) => void;
  onBegin: () => void;
  onRefresh: () => void;
  onPreviewClass: (starter: StarterName) => void;
  loading: boolean;
  loadError: boolean;
};

/** Selection and inspecting a draft pack are independent actions. */
function OpeningPack({ offer, chosen, onSelect, onInspect }: {
  offer: DraftOffer; chosen: boolean; onSelect: () => void; onInspect: () => void;
}) {
  if (!offer.name) return null;
  const types = ENDLESS_CLASS_TYPES[offer.name];
  return <article className="starter-option class-pick endless-pack" data-class={offer.name} data-selected={chosen}>
    <button type="button" className="starter-select" aria-pressed={chosen} aria-label={offer.name + ' class'} onClick={onSelect}>
      <ClassPresentation name={offer.name} focus={types} selected={chosen} />
    </button>
    <Button variant="menu" aria-haspopup="dialog" aria-label={'Inspect ' + offer.name + ' deck'} onClick={onInspect}>Inspect</Button>
  </article>;
}

// --- OPENING PACK SOURCES ---
const LIST_FORMAT = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });

/** Names the deck packs the opening cards were drawn from, in card order without repeats. */
function openingPackNote(cards: readonly CardId[]): string {
  const packs = [...new Set(cards.flatMap(id => {
    const owner = decksetOwnerOf(id);
    return owner ? [decksetShortName(owner)] : [];
  }))];
  return packs.length ? 'Random picks from the ' + LIST_FORMAT.format(packs) + (packs.length > 1 ? ' Decksets.' : ' Deckset.') : 'Random picks for this class.';
}

// --- DRAFT LENGTH ---
const DRAFT_SIZE_TABS = ['10', '20'] as const;
type DraftSizeTab = typeof DRAFT_SIZE_TABS[number];
const DRAFT_SIZE_LABELS: Record<DraftSizeTab, string> = { '10': '10 cards', '20': '20 cards' };

/** Turn the tab id back into its draft length (falls back to the full draft). */
function draftSizeOf(tab: DraftSizeTab): DraftSize {
  return DRAFT_SIZES.find(size => String(size) === tab) ?? 20;
}

// DRAFT REVEAL: Epic and Legendary offers announce themselves with the magical reveal.
const REVEAL_RARITIES = new Set(['epic', 'legendary']);

/** Play the reveal once per new set of offers that holds an Epic or better card. */
function useEpicOfferReveal(cardIds: readonly CardId[]) {
  const offerKey = cardIds.join('|');
  const heardKey = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!offerKey || heardKey.current === offerKey) return;
    heardKey.current = offerKey;
    if (cardIds.some(id => REVEAL_RARITIES.has(getCard(id).rarity))) playSound('artifactReveal', 1, .8);
    // offerKey already encodes cardIds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerKey]);
}

/** Preview a choice, then lock it in. Return here after leaving to continue the draft. */
export function EndlessDraftView({ day, draft, onPick, onBegin, loading, loadError, onRefresh, onPreviewClass, pandoraArtifact }: DraftProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [sizeTab, setSizeTab] = useState<DraftSizeTab>('20');
  const [inspect, setInspect] = useState<DraftOffer | null>(null);
  const [attacker] = useState(() => createCombatant(66, 66));
  const count = draft.cards.length;
  const size = endlessDraftSize(draft);
  const complete = count === size;
  const progress = draftPickProgress(draft);
  const offers = endlessDraftOffers(day, draft);
  const refreshes = endlessDraftRefreshes(draft) - (draft.refreshesUsed ?? 0);
  useEpicOfferReveal(count ? offers.flatMap(offer => offer.cards.slice(0, 1)) : []);
  const pick = (index: number | null) => {
    if (index === null || loading || !offers[index]) return;
    // Adding a card (not choosing the class) plays the shared card-obtained chime.
    if (count > 0) playCardStash();
    onPick(index, count === 0 ? draftSizeOf(sizeTab) : undefined);
    setSelected(null);
  };
  return <main className="run-results results-layout endless-draft" data-stage={count === 0 ? 'class' : undefined} aria-labelledby="draft-title">
    <header>
      <h1 id="draft-title">{complete ? 'Deck ready' : count === 0 ? 'Choose your class' : 'Draft your deck'}</h1>
      {complete && <p className="mt-2 text-sm text-ink-muted" aria-live="polite">Your draft is complete.</p>}
      {count === 0 && <TabBar ids={DRAFT_SIZE_TABS} labels={DRAFT_SIZE_LABELS} tab={sizeTab} onTab={setSizeTab} className="mx-auto mt-2 w-full max-w-56" />}
      {pandoraArtifact && <PandoraArtifactButton artifact={pandoraArtifact} />}
    </header>
    {count > 0 && <p className="draft-progress font-display text-base font-bold text-accent" aria-live="polite">
      {draft.starter ? draft.starter + ' · ' : ''}{progress.picks} / {progress.target} picks{draft.startersApart ? ' + 3 starters' : ''}
    </p>}
    {count === 0 ? <div className="endless-packs" aria-label={dailyModeName() + ' classes'}>
      {offers.map((offer, index) => <OpeningPack key={offer.name} offer={offer}
        chosen={index === selected} onInspect={() => setInspect(offer)} onSelect={() => { setSelected(index); if (offer.name) onPreviewClass(offer.name); }} />)}
    </div> : !complete && <div className="endless-draft-offers" data-expanded={offers.length > 3 || undefined} data-tooltip-size="large" aria-label="Card choices">
      {offers.map((offer, index) => {
        const id = offer.cards[0];
        return id && <CardView key={id} cardId={id} selected={index === selected}
          onClick={() => setSelected(index)} onDoubleClick={() => pick(index)} />;
      })}
    </div>}
    {loadError && <p role="alert">Could not load your character. Try again.</p>}
    <div className="results-actions draft-primary">
      <Button variant="menuPrimary" disabled={loading || (!complete && selected === null)}
        onClick={complete ? onBegin : () => pick(selected)}>{complete ? loading ? 'Loading character…' : 'Begin ' + dailyModeName() : count === 0 ? (selected === null ? 'Choose class' : 'Choose ' + (offers[selected]?.name ?? 'class')) : 'Add card'}</Button>
      {count > 0 && !complete && <Button variant="menu" disabled={refreshEndlessDraft(day, draft) === draft}
        onClick={() => { playSound('shuffle'); setSelected(null); onRefresh(); }}>Refresh ({refreshes})</Button>}
    </div>
    {count > 0 && <DraftedCardRow cards={draft.cards} />}
    {count === 0 && inspect && <PileDialog compact pile="deck" titleOverride={inspect.name + ' starting cards'}
      noteOverride={openingPackNote(inspect.cards)}
      cards={[...inspect.cards]} attacker={attacker} killsThisTurn={0} usesSpent={{}} onClose={() => setInspect(null)} />}
  </main>;
}
