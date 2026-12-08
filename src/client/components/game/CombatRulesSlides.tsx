import { useEffect, useRef, useState } from 'react';
import { ENERGY_PER_TURN, CARDS_PER_TURN, ROW_LABEL, OUT_OF_RANGE_DAMAGE_FACTOR, CLOSE_QUARTERS_RANGE_DAMAGE_FACTOR, CHARGE_COST, BACK_STEP_COST, MOVEMENT_STREAK_COST } from '../../../shared/game/rules';
import { DEFAULT_ALOFT_HEIGHT, MAX_ALOFT_HEIGHT, rowDepth } from '../../../shared/game/battlefield';
import { KEYWORD_INFO } from '../../../shared/game/describe';
import { COMBAT_STATUS_SECTIONS, type ReferenceEntry } from '../../../shared/game/combatStatusReference';
import { STATUS_LOOK } from '../../content/visuals';
import { Glyph } from '../ui/Glyph';
import { RichText } from '../ui/RichText';
import { getCard, type CardId } from '../../../shared/game/cards';
import duelArt from '../../assets/table/melee.webp';
import targetArt from '../../assets/table/range.webp';
import movementArt from '../../assets/table/charge.webp';
import pileArt from '../../assets/table/imbue.webp';
import guardArt from '../../assets/table/defend.webp';
import forestArt from '../../assets/terrain/elven-forest.webp';
import { ICON_AUTHORS } from '../../content/gameIcons';
import { Button } from '../ui/Button';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { CardView } from './CardView';

type Lesson = {
  title: string;
  headline: string;
  art: string;
  labels: readonly (readonly [string, string])[];
  example: string;
  cards?: readonly CardId[];
  reference?: readonly ReferenceEntry[];
};

/** Healing Potion's printed run uses, so the Read a card example matches the card. */
const potionUses = getCard('healingPotion').uses ?? 1;
const laneDistanceLabel = (lane: keyof typeof ROW_LABEL) => ROW_LABEL[lane] + ' · Distance ' + (rowDepth(lane) + 1);

const SLIDES: readonly Lesson[] = [
  {
    title: 'Your turn', headline: 'Spend energy, then end your turn', art: duelArt,
    labels: [
      ['Energy', `The gold pips show what you have left. The base is ${ENERGY_PER_TURN} energy per turn.`],
      ['Hand', `Draw up to ${CARDS_PER_TURN} fresh cards at the start of a normal turn, before bonuses.`],
      ['Play a card', 'Tap the card. If it needs a target, tap a highlighted enemy. Guard and most utility cards resolve on you.'],
      ['End Turn', 'Enemies act. Then your next turn refreshes energy and draws cards.'],
    ],
    example: 'Try a 1-cost attack and a 1-cost Guard before you End Turn.',
    cards: ['backhand', 'darkCloak'],
  },
  {
    title: 'Read a card', headline: 'Where to look on the card', art: guardArt,
    labels: [
      ['Top left: Energy cost', 'The gold number is what you pay. 0 costs no energy.'],
      ['Artwork: Type icon and rarity', 'The icon indicates the kind of card. The diamond near the title marks rarity.'],
      ['Rules area: Effects and keywords', 'Read damage, Guard, status stacks, hit count, and limits here. Hover or tap a keyword for help.'],
      ['Bottom: Type ribbon', 'Melee, Range, Magic, Curse, Defend, Utility, or Movement tells you what the card does.'],
    ],
    example: `Healing Potion is a 0-cost Utility card. Consume ${potionUses}/${potionUses} means ${potionUses} uses this run.`,
    cards: ['healingPotion', 'arcaneBolt'],
  },
  {
    title: 'Targeting', headline: 'Reach depends on your card type', art: forestArt,
    labels: [
      [laneDistanceLabel('front'), `Melee normally hits only this nearest row. Range attacks to or from it deal ${Math.round((1 - CLOSE_QUARTERS_RANGE_DAMAGE_FACTOR) * 100)}% less damage.`],
      [laneDistanceLabel('back'), 'Range, Magic, and Curse can target enemies on the middle row.'],
      [laneDistanceLabel('horizon'), `Your Range attacks take no distance penalty. Enemy Range attacks from the farthest row deal ${Math.round((1 - OUT_OF_RANGE_DAMAGE_FACTOR) * 100)}% less damage. Magic has no distance penalty.`],
      ['Aloft', `Adds its altitude (1–${MAX_ALOFT_HEIGHT}, usually ${DEFAULT_ALOFT_HEIGHT}) to its lane distance. Charge closes the gap without landing it. Melee cannot normally reach a flying enemy.`],
      ['Special cases', 'Untargetable blocks direct targeting. Individual cards can override normal reach.'],
    ],
    example: `If ${getCard('backhand').name} cannot reach, use a spell or Charge when the Frontline is clear.`,
    cards: ['backhand','arrowShot','arcaneBolt'],
  },
  {
    title: 'Movement', headline: 'Charge in or make space', art: movementArt,
    labels: [
      ['Charge', 'Close the distance when there is room, even against airborne enemies. Gain Momentum for your next Melee card this turn.'],
      ['Backstep', 'Fall back one row if there is room.'],
      ['Movement streak', `Charge (${CHARGE_COST} energy) and Backstep (${BACK_STEP_COST} energy) cost +${MOVEMENT_STREAK_COST} more for each move in a row. Card moves do not count. A full turn without either button resets it.`],
      ['Rush and Momentum', 'Rush makes paid movements free and carries over until used. Momentum boosts the next Melee card by 50%; it is not an extra move.'],
    ],
    example: 'A boss that occupies both lines can block Backstep.',
  },
  {
    title: 'Card piles', headline: 'Know which cards come back', art: pileArt,
    labels: [
      ['Draw pile', 'Where your next cards come from. Tap the stack by End Turn to inspect it.'],
      ['Discard', 'Most played cards and leftover hand cards go here. When Draw runs out, Discard is shuffled back in.'],
      ['Hold', 'A card with Hold stays in hand when you end your turn.'],
      ['Consume, Use, Remove and Destroy', 'Consume counts across the whole run; its last use Destroys that copy for the run. Use counts per fight; its last use Removes the copy until next fight. Remove only lasts for the fight.'],
      [KEYWORD_INFO.unique.label, `${KEYWORD_INFO.unique.description}. Card rewards skip a Unique card you already own, and the deck builder won't add a second copy.`],
    ],
    example: `Blood Pact goes to Remove; an ordinary ${getCard('backhand').name} can return after reshuffling.`,
    cards: ['bloodPact','ruin'],
  },
  {
    title: 'Enemy intent', headline: 'Plan around the enemy’s next move', art: guardArt,
    labels: [
      ['Intent badge', 'Tap the action icon next to an enemy’s health to read its next move, damage, hits, or effects.'],
      ['Guard', 'Absorbs incoming attack damage. It normally clears as your next turn begins; Brace can keep it longer.'],
      ['Armor and Protection', 'Armor reduces physical damage. Damaging hits wear it down; broken Armor returns at half strength, rounded up. Protection reduces hit and affliction damage.'],
      ['Boss cue', 'Watch a signature wind-up or stance change, then prepare for the attack rather than spending all your energy on damage.'],
    ],
    example: '5 Guard can absorb a single 5-damage attack, before other damage or rule modifiers.',
    cards: ['darkCloak'],
  },
  ...COMBAT_STATUS_SECTIONS.map(section => ({
    ...section,
    art: targetArt,
    labels: [],
    example: '',
    reference: section.entries,
  })),
  {
    title: 'Play the turn', headline: 'Inspect, position, play, defend', art: duelArt,
    labels: [
      ['1. Inspect', 'Read enemy intent and check where each enemy stands.'],
      ['2. Position', 'Pick a legal target or spend movement if it makes your hand stronger.'],
      ['3. Play and defend', 'Use your best attack or status combo. Keep energy for Guard when an enemy will attack.'],
      ['4. End and check', 'Watch enemy actions and status ticks. Check what you drew and which cards stayed or moved.'],
    ],
    example: 'Practice the sequence in Your First Duel, then try the Card Piles, Distance and Poison lessons.',
    cards: ['backhand','darkCloak','venomDart'],
  },
];

/** A tap-through reference; the interactive tutorial lessons remain separate. */
export const CombatRulesSlides = () => {
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLElement>(null);
  useEffect(() => { root.current?.parentElement?.scrollTo({ top: 0 }); }, [index]);
  const slide = SLIDES[index] ?? SLIDES[0]!;
  const go = (offset: number) => setIndex(current => Math.max(0, Math.min(SLIDES.length - 1, current + offset)));

  return (
    <section ref={root} className="combat-rules-slides" aria-label="Combat rules slides">
      <nav className="combat-rules-nav" aria-label="Slideshow navigation">
        <Button variant="menu" onClick={() => go(-1)} disabled={index === 0}>Previous</Button>
        <div className="combat-rules-position" aria-live="polite">
          <strong>{slide.title}</strong><span>{index + 1} / {SLIDES.length}</span>
        </div>
        <Button variant="menu" onClick={() => go(1)} disabled={index === SLIDES.length - 1}>Next</Button>
      </nav>
      <article key={index} className="combat-rules-slide" data-reference={slide.reference ? '' : undefined} aria-label={slide.headline}>
        {slide.reference ? <div className="combat-rules-copy">
          <h3>{slide.headline}</h3>
          <dl className="combat-rules-reference">{slide.reference.map(entry => {
            const look = entry.badge ? STATUS_LOOK[entry.badge] : undefined;
            return <div className="combat-rules-entry" key={entry.label}>
              <dt>{look && <Glyph name={look.glyph} className={'size-4 ' + look.toneClass} />} {entry.label}</dt>
              <dd><RichText text={entry.description} /></dd>
            </div>;
          })}</dl>
        </div> : <>
        <div className="combat-rules-art">
          <ProgressiveImg src={slide.art} alt="" aria-hidden="true" />
          {slide.title === 'Targeting' && <ol className="combat-rules-row-map" aria-label="Battlefield rows, farthest to nearest"><li>{laneDistanceLabel('horizon')}</li><li>{laneDistanceLabel('back')}</li><li>{laneDistanceLabel('front')}</li></ol>}
          {slide.cards && slide.title !== 'Targeting' && <div className="combat-rules-cards" aria-hidden="true" inert>
            {slide.cards.map(id => <CardView key={id} cardId={id} size="fan" />)}
          </div>}
        </div>
        <div className="combat-rules-copy">
          <h3>{slide.headline}</h3>
          <dl>{slide.labels.map(([label, desc]) => (
            <div key={label}><dt>{label}</dt><dd>{desc}</dd></div>
          ))}</dl>
          <p className="combat-rules-example">{slide.example}</p>
        </div>
        </>}
      </article>
      {index === SLIDES.length - 1 && <details className="combat-rules-credits">
        <summary>Icon credits</summary><p>Icons by {ICON_AUTHORS.join(', ')} from game-icons.net, CC BY 3.0.</p>
      </details>}
    </section>
  );
};
