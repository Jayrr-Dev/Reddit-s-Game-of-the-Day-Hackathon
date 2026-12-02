import './typedSpeechText.css';

const START_MS = 200;
const STEP_MS = 42;
const FADE_MS = 220;
export const SPEECH_EXIT_MS = 360;

export function typedSpeechDuration(text: string): number {
  return START_MS + Math.max(0, text.replace(/\s/g, '').length - 1) * STEP_MS + FADE_MS;
}

/** Fade one character at a time while preserving normal word wrapping and readable text. */
export function TypedSpeechText({ text, accessible = true }: { text: string; accessible?: boolean }) {
  let index = 0;
  return <>
    {accessible && <span className="sr-only">{text}</span>}
    <span aria-hidden="true" data-typed-speech>{text.split(/(\s+)/).map((word, position) =>
      !word || /^\s+$/.test(word) ? word : <span key={position} className="typed-speech-word">
        {Array.from(word, (letter, local) => <span key={local}
          className="typed-speech-letter"
          style={{ animationDelay: START_MS + index++ * STEP_MS + 'ms', animationDuration: FADE_MS + 'ms' }}
        >{letter}</span>)}
      </span>
    )}</span>
  </>;
}
