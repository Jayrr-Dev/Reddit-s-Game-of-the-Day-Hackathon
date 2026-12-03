import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import type { redTrailVisit } from '../../../shared/game/redTrail';
import { WRATH_DIALOGUE } from '../../../shared/game/wrathDialogue';
import reliquary from '../../assets/terrain/event-unclaimed-reliquary.webp';
import { EncounterChoice, EncounterDialogue, EncounterImage, EncounterScene } from './EncounterScene';
import { SinRoomArt } from './SinRoomArt';

export function RedTrailScene({ visit, revealed, service, onChoose }: {
  visit: ReturnType<typeof redTrailVisit>;
  revealed: boolean;
  service: 'inn' | 'shop';
  onChoose: (accept: boolean) => void;
}) {
  const leave = 'Continue to the ' + service;
  const leaveFlavor = service === 'inn' ? 'Follow the glow of the hearth.' : 'Go back to the waiting merchant.';
  if (revealed) return <EncounterScene fullBleed title="Red Trail" kicker="Quest complete"
    art={<SinRoomArt sin="wrath" />} offerCard="sinWrathEpic" description={<EncounterDialogue text={WRATH_DIALOGUE.key} />}
    result="Tantrum and an unmarked key are yours.">
    <EncounterChoice label={leave} detail={leaveFlavor} onClick={() => onChoose(false)} />
  </EncounterScene>;
  if (visit?.kind === 'curse') {
    const curse = hellCurseRule(visit.id);
    if (!curse) return null;
    return <EncounterScene fullBleed title="A Seal in the Ash" art={<EncounterImage src={reliquary} />}
      description={<p>A wax seal lies warm among the cinders. Something within it presses back.</p>}>
      <EncounterChoice label={'Take ' + curse.name} detail="Lift the seal from the cinders." onClick={() => onChoose(true)} />
      <EncounterChoice label={leave} detail={leaveFlavor} onClick={() => onChoose(false)} />
    </EncounterScene>;
  }
  const turnIn = visit?.kind === 'turnIn';
  return <EncounterScene fullBleed title="Red Trail" kicker="A stranger" art={<SinRoomArt sin="wrath" />}
    description={<EncounterDialogue text={turnIn ? WRATH_DIALOGUE.turnIn : WRATH_DIALOGUE.offer} />}>
    <EncounterChoice questAccept={!turnIn} label={turnIn ? 'Take what he offers' : 'Accept his challenge'} detail={turnIn ? 'Take it from his outstretched hand.' : 'Meet his eyes without flinching.'}
      onClick={() => onChoose(true)} />
    <EncounterChoice label={leave} detail={leaveFlavor} onClick={() => onChoose(false)} />
  </EncounterScene>;
}
