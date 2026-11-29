import './combat-fx.css';

// --- DISPEL SEAL ---
const RUNES = Array.from({ length: 12 }, (_, index) => 30 * index);

/** A cyan ward snaps open over the target and dissolves from the inside out. */
export const DispelCircle = () => (
  <span className="dispel-circle" aria-hidden="true">
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeLinejoin="round">
      <g className="dispel-circle-rim">
        <circle cx="60" cy="60" r="53" strokeWidth="1" opacity=".65" />
        <circle cx="60" cy="60" r="47" strokeWidth="2.2" strokeDasharray="26 11" />
        <circle cx="60" cy="60" r="38" strokeWidth="1" strokeDasharray="2 3.4" />
        {RUNES.map(angle => <path key={angle} transform={`rotate(${angle} 60 60)`} d="m60 7 4 5-4 4-4-4z M60 20v3" strokeWidth="1.3" />)}
      </g>
      <g className="dispel-circle-seal" strokeWidth="1.6">
        <path d="m60 26 34 34-34 34-34-34z M60 36l24 24-24 24-24-24z" opacity=".7" />
        <path d="M42 60c0-10 8-18 18-18m0 36c10 0 18-8 18-18M48 72l24-24" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path className="dispel-circle-cut" d="M25 86 95 34" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  </span>
);
