import { useState } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { CardView } from '../CardView';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import road from '../../../assets/terrain/wayside-road.webp';
import snow from '../../../assets/terrain/snowfield.webp';
import shrine from '../../../assets/terrain/monastery.webp';
import woods from '../../../assets/terrain/elven-forest.webp';
import lust from '../../../assets/npcs/sin-lair-lust.webp';

import { eventIllustration } from './eventIllustrations';

type Props = { onClose: () => void };
type Scene = { where: string; art: string; text: string; next?: string };

function ChainDemo({ onClose, title, scene, progress, reward, claimed, advance, claim, reset }: Props & {
  title: string; scene: Scene; progress: string; reward: CardId; claimed: boolean;
  advance?: () => void; claim?: () => void; reset: () => void;
}) {
  const name = getCard(reward).name;
  return <section className="demo-table event-prototype" aria-label={title}>
    <header className="demo-table-heading">
      <span>Chained event prototype</span><h1>{title}</h1><p>{progress}</p>
    </header>
    <ProgressiveImg className="event-prototype-plate" src={scene.art} alt="" />
    <div className="event-prototype-result" role="status">
      <strong>{scene.where}</strong><p>{scene.text}</p>
      {claimed && <p><strong>{name}</strong> was added to the sample run deck.</p>}
    </div>
    {(claim || claimed) && <CardView cardId={reward} size="offer" isPreview />}
    <div className="event-prototype-actions">
      {advance && <button type="button" onClick={advance}>{scene.next}</button>}
      {claim && <button type="button" onClick={claim}>Take {name}</button>}
      <button type="button" onClick={reset}>Reset chain</button>
      <button type="button" onClick={onClose}>Leave demo</button>
    </div>
  </section>;
}

const matchTarget = () => 4 + Math.floor(Math.random() * 3);
const curioScenes: readonly Scene[] = [
  { where: 'Roadside cairn', art: eventIllustration('little-match-girl-clue') ?? road, text: 'A spent match lies between two stones. Small footprints lead away.', next: 'Visit next Curio' },
  { where: 'Abandoned stall', art: eventIllustration('little-match-girl-stall') ?? road, text: 'The stall is empty. A bundle of kindling has been left under the awning.', next: 'Visit next Curio' },
  { where: 'Frozen wayside shrine', art: eventIllustration('little-match-girl-shrine') ?? shrine, text: 'Three matchsticks have been left beside the cold lantern.', next: 'Visit next Curio' },
  { where: 'Woodland path', art: eventIllustration('little-match-girl-woods') ?? woods, text: 'The tracks continue. Someone brushed the snow from a low stone wall.', next: 'Visit next Curio' },
  { where: 'Snowbound crossing', art: eventIllustration('little-match-girl-crossing') ?? snow, text: 'A thin trail of smoke rises beyond the bank.', next: 'Visit next Curio' },
];
const matchGirl: Scene = { where: 'Snowbound lane', art: eventIllustration('little-match-girl') ?? snow, text: 'A girl huddles beside a cold lantern. Wraith shields the flame while she lights it. She presses the remaining matches into his hand.' };

export function LittleMatchGirlDemo({ onClose }: Props) {
  const [visits, setVisits] = useState(0);
  const [target, setTarget] = useState(matchTarget);
  const [reward, setReward] = useState<readonly CardId[]>([]);
  const found = visits >= target;
  const claimed = reward.includes('finalMatch');
  const scene = claimed ? { ...matchGirl, art: eventIllustration('little-match-girl-gift') ?? matchGirl.art } : found ? matchGirl : visits === 0
    ? { where: 'The road ahead', art: eventIllustration('little-match-girl-clue') ?? road, text: 'Visit Curios in different places. The encounter appears after 4–6 visits.', next: 'Visit first Curio' }
    : curioScenes[visits - 1]!;
  return <ChainDemo onClose={onClose} title="The Little Match Girl" scene={scene}
    progress={visits + (visits === 1 ? ' Curio visited' : ' Curios visited')}
    reward="finalMatch" claimed={claimed}
    {...(!found && { advance: () => setVisits(value => Math.min(target, value + 1)) })}
    {...(found && !claimed && { claim: () => setReward(['finalMatch']) })}
    reset={() => { setVisits(0); setTarget(matchTarget()); setReward([]); }} />;
}

const lustScenes = [
  { where: 'Lust’s Lair', art: lust, text: 'Lust shows Wraith an empty vial. The seal at an abandoned chapel will open only when the vial is brought back to its altar.', next: 'Accept the vial' },
  { where: 'Abandoned Chapel', art: eventIllustration('lust-angel-heart-chapel') ?? shrine, text: 'Behind the altar, a pale drop falls into the vial. It stays cold even as the glass warms in Wraith’s hand.', next: 'Return to Lust' },
  { where: 'Lust’s Lair', art: eventIllustration('lust-angel-heart-reward') ?? lust, text: 'Lust seals the vial and offers Wraith the Angel Heart Elixir.' },
] as const satisfies readonly Scene[];

export function LustElixirChainDemo({ onClose }: Props) {
  const [step, setStep] = useState(0);
  const [reward, setReward] = useState<readonly CardId[]>([]);
  const last = step === lustScenes.length - 1;
  const claimed = reward.includes('pilgrimStep');
  return <ChainDemo onClose={onClose} title="Lust’s Angel Heart" scene={lustScenes[step]!}
    progress={'Stage ' + (step + 1) + ' of ' + lustScenes.length}
    reward="pilgrimStep" claimed={claimed}
    {...(!last && { advance: () => setStep(value => Math.min(lustScenes.length - 1, value + 1)) })}
    {...(last && !claimed && { claim: () => setReward(['pilgrimStep']) })}
    reset={() => { setStep(0); setReward([]); }} />;
}
