import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import type { redTrailVisit } from '../../../shared/game/redTrail';
import { WRATH_DIALOGUE } from '../../../shared/game/wrathDialogue';
import reliquary from '../../assets/terrain/event-unclaimed-reliquary.webp';
import { CardView } from './CardView';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { SinRoomArt } from './SinRoomArt';

export function RedTrailScene({ visit, revealed, service, onChoose }: {
  visit: ReturnType<typeof redTrailVisit>;
  revealed: boolean;
  service: 'inn' | 'shop';
  onChoose: (accept: boolean) => void;
}) {
  const leave = 'Continue to the ' + service;
  if (revealed) return <EncounterScene fullBleed title="Red Trail" kicker="Quest complete"
    art={<SinRoomArt sin="wrath" />} description={<p>“{WRATH_DIALOGUE.key}”</p>}
    result="Tantrum and an unmarked key are yours.">
    <CardView cardId="sinWrathEpic" isPreview />
    <EncounterChoice label={leave} onClick={() => onChoose(false)} />
  </EncounterScene>;
  if (visit?.kind === 'curse') {
    const curse = hellCurseRule(visit.id);
    if (!curse) return null;
    return <EncounterScene fullBleed title="A Seal in the Ash" art={<EncounterImage src={reliquary} />}
      description={<p>A wax seal lies warm among the cinders. Something within it presses back.</p>}>
      <EncounterChoice label={'Take ' + curse.name} detail={curse.detail} onClick={() => onChoose(true)} />
      <EncounterChoice label={leave} onClick={() => onChoose(false)} />
    </EncounterScene>;
  }
  const turnIn = visit?.kind === 'turnIn';
  return <EncounterScene fullBleed title="Red Trail" kicker="A stranger" art={<SinRoomArt sin="wrath" />}
    description={turnIn ? <p>“{WRATH_DIALOGUE.turnIn}”</p>
      : <><p>{WRATH_DIALOGUE.omen}</p><p>“{WRATH_DIALOGUE.offer}”</p></>}>
    <EncounterChoice label={turnIn ? 'Take what he offers' : 'Accept his challenge'}
      onClick={() => onChoose(true)} />
    <EncounterChoice label={leave} onClick={() => onChoose(false)} />
  </EncounterScene>;
}
