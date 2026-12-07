import { useState } from 'react';
import type { PandoraArtifact, PandoraArtifactIcon } from '../../../shared/game/pandoraArtifacts';
import { ModalDialog } from '../ui/ModalDialog';
import './pandoraArtifact.css';

// Each silhouette is distinct at HUD size; the lack of a frame matches other artifacts.
const SYMBOLS = {
  prism: ['#c6a6fa', 'm12 2 7 6v9l-7 5-7-5V8ZM5 8l7 4 7-4M12 12v10'],
  sword: ['#e9a686', 'm5 18 3-3m-4-3 8 8m-4-5L17 4l4-1-1 4-9 11'],
  arrow: ['#e8cd78', 'm3 21 17-17m-7 1 7-1-1 7M3 15h6v6M5 12h7v7'],
  blight: ['#a7c573', 'M9 3h6m-5 0v6L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 16h8m-4-3v6'],
  thorn: ['#ee7a83', 'M6 22 18 2m-7 11L6 7l1 9m7-8 6 1-5 5m-6 3-5 2'],
  eye: ['#76dec7', 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  plate: ['#b8cce7', 'm5 5 4-2 3 3 3-3 4 2 2 5-3 3v7H6v-7l-3-3Zm3 9h8m-4-5v11'],
  shield: ['#92c2f6', 'm12 2 8 4v6c0 4-4 8-8 10-4-2-8-6-8-10V6Zm0 5v9m-4-4h8'],
  vial: ['#85e5b1', 'M9 3h6m-5 0v5l-4 5v6l3 2h6l3-2v-6l-4-5V3M9 15h6m-3-3v6'],
  lightning: ['#ffda71', 'm13 2-8 11h6l-1 9 9-12h-6Z'],
  book: ['#aab1f6', 'M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2ZM12 7v14M6 9l3 1m6 0 3-1'],
  crystal: ['#9bdffa', 'm12 2 6 6v10l-6 4-6-4V8Zm0 0 2 8-2 12m-6-14 8 2 4-2'],
  lantern: ['#f6b161', 'M9 5a3 3 0 0 1 6 0m-7 1h8l4 5-2 9H6l-2-9Zm4 3c-1 4-3 4-3 7h6c0-3-2-3-3-7Z'],
  heartstone: ['#f783ad', 'm12 21-9-9V6l5-3 4 3 4-3 5 3v6Zm0 0V6M3 12h18'],
  bloodseed: ['#fa918f', 'M12 2C10 8 5 11 5 16a7 7 0 0 0 14 0c0-5-5-8-7-14Zm0 7v10m-4-4 4 2 4-2'],
  'ward-seal': ['#a1d1fe', 'm8 8 4-4 4 4v5l-4 4-4-4ZM3 3h3m12 0h3M3 21h3m12 0h3M3 9v6m18-6v6'],
  'mend-seal': ['#aff0ad', 'M7 3h10l4 4v10l-4 4H7l-4-4V7Zm5 5v8m-4-4h8'],
  'wild-seal': ['#df9eff', 'm12 2 2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5ZM5 3l1 3m13 13 1 3M3 19l3-1m12-13 3-1'],
  'strike-seal': ['#ffad7f', 'M5 3h14l2 4-4 14H7L3 7Zm3 13 8-8m-7 1 7-1-1 7'],
  heart: ['#ef91a4', 'M12 21 4 13C0 8 6 2 12 8c6-6 12 0 8 5Zm0-12v6m-3-3h6'],
  hourglass: ['#d6b2eb', 'M5 3h14M5 21h14M7 3v4l5 5-5 5v4m10-18v4l-5 5 5 5v4m-7-3h4'],
  toll: ['#ffd27d', 'M3 7h14v10H3zm4-3h14v10m-11-4 2 2-2 2-2-2Z'],
  crown: ['#ffd68e', 'm3 7 5 5 4-8 4 8 5-5-2 12H5Zm3 9h12'],
  shackles: ['#eecc89', 'M8 9l3-3a5 5 0 0 1 7 7l-3 3m1-1-3 3a5 5 0 1 1-7-7l3-3m0 7 6-6'],
  flare: ['#fda974', 'M12 2c1 7 7 8 7 13a7 7 0 0 1-14 0c0-4 4-7 7-13Zm0 9c-1 4-3 5-3 7h6c0-2-2-3-3-7Z'],
} as const satisfies Record<PandoraArtifactIcon, readonly [string, string]>;

/** An ornamental, borderless icon shared by reward, draft, and battle. */
export function PandoraArtifactArt({ icon, className }: { icon: PandoraArtifactIcon; className?: string }) {
  const [color, path] = SYMBOLS[icon];
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d={path} fill={color} fillOpacity=".15" stroke="#251625" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
    <path d={path} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
  </svg>;
}

/** Use the existing artifact inspection dialog in the draft and on the battlefield. */
export function PandoraArtifactButton({ artifact, compact = false }: { artifact: PandoraArtifact; compact?: boolean }) {
  const [inspect, setInspect] = useState(false);
  return <>
    <button type="button" className={compact ? undefined : 'pandora-draft-artifact'} title={artifact.name}
      aria-haspopup="dialog" aria-label={'Inspect ' + artifact.name} onClick={() => setInspect(true)}>
      <PandoraArtifactArt icon={artifact.icon} className={compact ? 'atlas-artifact-object' : 'size-5 shrink-0'} />
      {!compact && <span>{artifact.name}</span>}
    </button>
    {inspect && <ModalDialog title={artifact.name} onDismiss={() => setInspect(false)} showClose>
      <div className="atlas-artifact-inspection">
        <span className="sin-artifact-kind m-0">{artifact.rarity ? artifact.rarity[0]!.toUpperCase() + artifact.rarity.slice(1) + ' ' : ''}Artifact · This run</span>
        <PandoraArtifactArt icon={artifact.icon} className="hell-gift-preview-art" />
        <p>{artifact.effect}</p>
        {artifact.price && <p>{artifact.price}</p>}
      </div>
    </ModalDialog>}
  </>;
}
