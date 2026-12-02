import { useId, type ReactNode } from 'react';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import './encounterScene.css';

export function EncounterScene({ title, kicker = 'Encounter', art, description, result, children, fullBleed = false }: {
  title:string; kicker?:string; art:ReactNode; description?:ReactNode; result?:ReactNode; children?:ReactNode; fullBleed?: boolean;
}) {
  const titleId = useId();
  return <section className="encounter-scene" data-full-bleed={fullBleed || undefined} aria-labelledby={titleId}>
    <div className="encounter-illustration">{art}</div>
    <div className="encounter-side">
      <div className="encounter-copy">
        <small>{kicker}</small>
        <h1 id={titleId}>{title}</h1>
        {description && <div className="encounter-description">{description}</div>}
        {result && <div className="encounter-result" aria-live="polite">{result}</div>}
      </div>
      {children && <div className="encounter-options">{children}</div>}
    </div>
  </section>;
}
export function EncounterImage({ src, alt = '' }: {src:string;alt?:string}) {
  return <ProgressiveImg src={src} alt={alt} className="encounter-image" />;
}
export function EncounterChoice({ label, detail, icon, onClick, disabled, autoFocus }: {
  label:string; detail?:string; icon?:ReactNode; onClick:()=>void; disabled?:boolean; autoFocus?:boolean;
}) {
  return <button type="button" className="encounter-choice" data-choice-icon={icon ? '' : undefined}
    onClick={onClick} disabled={disabled} autoFocus={autoFocus}>
    {icon && <span className="encounter-choice-icon" aria-hidden="true">{icon}</span>}
    <strong>{label}</strong>{detail && <span>{detail}</span>}
  </button>;
}
