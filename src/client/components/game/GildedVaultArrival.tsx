import { useState } from 'react';
import vault from '../../assets/terrain/boss/secret/gilded-vault.webp';
import { useSinTheme } from '../../lib/mapAudio';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
type VaultArrivalProps = { onEnter: () => void; onLeave: () => void };
export function GildedVaultArrival({ onEnter, onLeave }: VaultArrivalProps) {
  const [ready, setReady] = useState(false);
  useSinTheme('greed', true);
  return <EncounterScene title="The Gilded Vault" kicker="Secret encounter" art={<EncounterImage src={vault} />}
    description={<p>{ready ? 'The door is ajar. No one has invited you in.'
      : 'You step into a narrow antechamber. Beyond a half-open door, torchlight glints off heaps of gold. You hear someone counting.'}</p>}>
    {ready ? <>
      <EncounterChoice key="enter" autoFocus label="Go inside" detail="Step past the brass threshold." onClick={onEnter} />
      <EncounterChoice key="not-enter" label="Walk away" detail="Leave the door in shadow." onClick={onLeave} />
    </> : <EncounterChoice autoFocus label="Next" detail="Wait for the dust to settle." onClick={() => setReady(true)} />}
  </EncounterScene>;
}
