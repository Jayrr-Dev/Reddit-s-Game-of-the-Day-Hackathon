import { useState } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { MATCH_GIRL_CLUES, MATCH_GIRL_ENDINGS, MATCH_GIRL_TITLE, type MatchGirlEnding } from '../../../../shared/game/matchGirl';
import { WORLD_CURSES, worldCurseFor, type WorldCurseId } from '../../../../shared/game/worldCurses';
import { WorldSeal, WorldCurseEffects } from './WorldCurseShowcase';
import { Button } from '../../ui/Button';
import { CardView } from '../CardView';
import { EncounterDialogue, EventActionCopy } from '../EncounterScene';
import { EventOptionIcon } from '../EventOptionIcon';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import snow from '../../../assets/terrain/snowfield.webp';
import shrine from '../../../assets/terrain/monastery.webp';
import lust from '../../../assets/npcs/sin-lair-lust.webp';

import { eventIllustration } from './eventIllustrations';

type Props = { onClose: () => void };
type Scene = { where: string; art: string; text: string; spoken?: true; next?: string };

/** Preserve the oak menu layout while giving each action an illustrated cue. */
function ChainButton({ label, detail, onClick, primary = false, accessibleLabel }: {
  label: string; detail?: string; onClick: () => void; primary?: boolean; accessibleLabel?: string;
}) {
  return <Button variant={primary ? 'menuPrimary' : 'menu'} className="gap-1.5 [&_svg]:size-5 [&_svg]:shrink-0"
    onClick={onClick} aria-label={accessibleLabel}><EventOptionIcon label={label} />{detail ? <EventActionCopy title={label} detail={detail}/> : <span>{label}</span>}</Button>;
}

function ChainDemo({ onClose, title, scene, progress, reward, claimed, advance, claim, claimLabel, reset }: Props & {
  title: string; scene: Scene; progress: string; reward: CardId; claimed: boolean;
  advance?: () => void; claim?: () => void; claimLabel: string; reset: () => void;
}) {
  const name = getCard(reward).name;
  return <section className="demo-table event-prototype fortune-chain" aria-label={title}>
    <header className="demo-table-heading">
      <h1>{title}</h1>
      {scene.spoken ? <EncounterDialogue text={scene.text} /> : <p>{scene.text}</p>}
    </header>
    <ProgressiveImg className="event-prototype-plate" src={scene.art} alt="" />
    {claimed && <p role="status">{name} rests in your hand.</p>}
    {claimed && <CardView cardId={reward} size="offer" isPreview />}
    <div className="fortune-coin-pick">
      <ChainButton label="Leave" detail="Take the road again." onClick={onClose} />
      {advance && scene.next && <ChainButton label={scene.next} detail={scene.spoken ? 'Take the vial and go quietly.' : 'Keep the glass steady on the way back.'} onClick={advance} primary />}
      {claim && <ChainButton label={claimLabel} detail="Take it from her waiting hand." onClick={claim} primary />}
      {claimed && <ChainButton label="Restart" onClick={reset} accessibleLabel={progress + ', restart'} />}
    </div>
  </section>;
}

const rollTarget = () => 4 + Math.floor(Math.random() * 3);
type MatchOutcome = 'stopped' | 'matches' | WorldCurseId;

export function LittleMatchGirlDemo({ onClose }: Props) {
  const [visit, setVisit] = useState(1);
  const [target, setTarget] = useState(rollTarget);
  const [ending, setEnding] = useState<MatchGirlEnding>();
  const [outcome, setOutcome] = useState<MatchOutcome>();
  const finale = visit >= target;
  const scene = finale ? MATCH_GIRL_ENDINGS[ending ?? 'awake'] : MATCH_GIRL_CLUES[visit - 1]!;
  const artKey = ending === 'awake' ? 'little-match-girl-gift' : scene.art;
  const curse = outcome === undefined || outcome === 'stopped' || outcome === 'matches' ? undefined : worldCurseFor(outcome);
  const aside = outcome === 'stopped' ? 'The wind smooths the last footprint.' :
    outcome === 'matches' ? 'The matchbox is cold in your palm.' :
    curse ? 'The seal holds. Something knocks from the other side.' : scene.text;
  return <section className="demo-table event-prototype fortune-chain match-girl-demo" aria-label={MATCH_GIRL_TITLE}>
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration(artKey) ?? snow} alt="" />
    <header className="demo-table-heading">
      <h1>{MATCH_GIRL_TITLE}</h1>
      {finale && !ending ? <EncounterDialogue text={aside} /> : <p>{aside}</p>}
    </header>
    {outcome === 'matches' && <CardView cardId="finalMatch" size="offer" isPreview usesSpent={ending === 'asleep' ? 2 : 0} />}
    {curse && <div className="match-girl-curse-reveal">
      <WorldSeal curse={curse} /><strong>{curse.name}</strong><WorldCurseEffects curse={curse} />
    </div>}
    <div className="fortune-coin-pick">
      {outcome ? <>
        <ChainButton label="Leave" detail="Take the road again." onClick={onClose} />
        <ChainButton label="Restart" onClick={() => { setVisit(1); setOutcome(undefined); setEnding(undefined); setTarget(rollTarget()); }} />
      </> : !finale ? <>
        <ChainButton label="Stop Following" detail="Let the snow cover the trail." onClick={() => setOutcome('stopped')} />
        <ChainButton label="Follow the Trail" detail="Follow before the snow fills the tracks." primary onClick={() => setVisit(current => Math.min(target, current + 1))} />
      </> : !ending ? <>
        <ChainButton label="Hold out your hand" detail="Kneel where she can see you." primary onClick={() => setEnding('awake')} />
        <ChainButton label="Steal the matches" detail="Reach while her eyes are closed." onClick={() => setEnding('asleep')} />
      </> : <>
        <ChainButton label="Take the matchbox" detail="Cup the little box in your hands." primary onClick={() => setOutcome('matches')} />
        <ChainButton label="Seal the Matches" detail="Press the lid shut." onClick={() => setOutcome(WORLD_CURSES[Math.floor(Math.random() * WORLD_CURSES.length)]!.id)} />
      </>}
    </div>
  </section>;
}

const lustScenes = [
  { where: 'Lust’s Lair', art: lust, spoken: true, text: "Take this to the abandoned chapel. Set it on the altar. I trust you to bring it back. I don't trust you to drink from it.", next: 'Accept the vial' },
  { where: 'Abandoned Chapel', art: eventIllustration('lust-angel-heart-chapel') ?? shrine, text: 'Behind the altar, a pale drop falls into the vial. It stays cold even as the glass warms in Wraith’s hand.', next: 'Return to Lust' },
  { where: 'Lust’s Lair', art: eventIllustration('lust-angel-heart-reward') ?? lust, spoken: true, text: "You brought it back unopened. How disappointing. Here, darling. Now it's yours to waste." },
] as const satisfies readonly Scene[];

export function LustElixirChainDemo({ onClose }: Props) {
  const [step, setStep] = useState(0);
  const [reward, setReward] = useState<readonly CardId[]>([]);
  const last = step === lustScenes.length - 1;
  const claimed = reward.includes('pilgrimStep');
  return <ChainDemo onClose={onClose} title="The Unopened Vial" scene={lustScenes[step]!}
    progress={'Stage ' + (step + 1) + ' of ' + lustScenes.length}
    reward="pilgrimStep" claimLabel="Accept her gift" claimed={claimed}
    {...(!last && { advance: () => setStep(value => Math.min(lustScenes.length - 1, value + 1)) })}
    {...(last && !claimed && { claim: () => setReward(['pilgrimStep']) })}
    reset={() => { setStep(0); setReward([]); }} />;
}
