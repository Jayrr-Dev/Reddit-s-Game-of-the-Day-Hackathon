import { useState } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { Button } from '../../ui/Button';
import { FallToHellScene } from '../BossRecoveryPicker';

const sample = ['ruin', 'keenEdge', 'emberRune', 'wardingBolt', 'thornMail'] as const;

/** The preview exercises the live picker without granting a real Hell Coffin card. */
export function FallToHellPreview({ onClose }: { onClose: () => void }) {
  const [choice, setChoice] = useState<CardId | null>();
  if (choice === undefined) return <FallToHellScene cards={sample} onClaim={async card => setChoice(card)} />;
  return <div className="dev-event-review-bar" role="status">
    <span>{choice ? getCard(choice).name + ' recovered in preview.' : 'You left the cards behind.'} No saved changes.</span>
    <Button variant="menu" onClick={onClose}>Done</Button>
  </div>;
}
