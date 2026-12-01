import type { ComponentPropsWithoutRef } from 'react';
import './fantasyFrame.css';
import { FantasyOrnament } from './FantasyOrnament';
import './speechBubble.css';

type SpeechBubbleProps = ComponentPropsWithoutRef<'p'> & { tail?: 'left' | 'right' | 'up-left' | 'up-right' };

/** The game's existing dialogue treatment, shared by the shop and Sin encounters. */
export function SpeechBubble({ className = '', tail = 'left', children, ...props }: SpeechBubbleProps) {
  return <p {...props} className={`fantasy-float game-speech-bubble ${className}`} data-tail={tail}><FantasyOrnament />{children}</p>;
}
