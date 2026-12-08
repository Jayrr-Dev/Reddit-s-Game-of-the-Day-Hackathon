// ===================================================================
// MOVE EFFECT (MOLECULE)
// One effect of a hero's move, drawn the same way everywhere it is
// explained (the unit info window and the intent chip popovers): the
// effect's battlefield icon and colour (INTENT_LOOK), its headline with
// the numbers bold and bright, and any rules text muted underneath,
// with the tooltips' formatting (RichText: keyword colours and icons,
// white key words, coloured percentages and tier numerals).
// ===================================================================

import type { Intent } from '../../../shared/game/describe';
import { INTENT_LOOK } from '../../content/visuals';
import { splitNumbers } from '../../../shared/utils/numberParts';
import { Glyph } from '../ui/Glyph';
import { RichText } from '../ui/RichText';

// --- SUBCOMPONENTS ---
/** One line of text with its numbers in bold, bright figures. */
export const WithNumbers = ({ text }: { text: string }) =>
  splitNumbers(text).map((part, index) =>
    part.isNumber ? <b key={index} className="unit-move-number">{part.text}</b> : part.text
  );

// --- COMPONENT ---
/** One effect line: icon and coloured headline, then muted details. */
export const MoveEffect = ({ intent, signature }: { intent: Intent; signature?: boolean }) => {
  const { glyph, toneClass } = INTENT_LOOK[intent.kind];
  const tone = intent.disrupted ? 'text-hp' : toneClass;
  const [headline = '', ...details] = intent.label.split('\n');
  return (
    <li className="unit-move-effect" data-intent-disrupted={intent.disrupted}>
      <span className="inline-flex" data-signature-ink={signature || undefined}>
        <Glyph name={glyph} className={'size-4 ' + (signature ? '' : tone)} />
      </span>
      <span className={'font-semibold ' + (signature ? '' : tone)} data-signature-ink={signature || undefined}><WithNumbers text={headline} /></span>
      {details.length > 0 && <div className="unit-move-detail"><RichText text={details.join('\n')} /></div>}
      {intent.hitChance !== undefined && <div className="unit-move-detail">{Math.min(99, Math.round(intent.hitChance * 100))}% hit chance</div>}
    </li>
  );
};
