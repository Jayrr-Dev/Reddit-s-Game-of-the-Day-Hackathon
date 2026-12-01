import { equipmentRuleLines, equipmentRuleTone } from '../../../shared/game/equipmentCopy';
import { CardRuleIcon } from '../ui/CardRuleIcon';
import { Glyph } from '../ui/Glyph';

export function EquipmentRules({ id, className, sectioned = false }: { id: string; className?: string; sectioned?: boolean }) {
  const lines = equipmentRuleLines(id);
  if (!lines) return null;
  const rows = lines.map((line, index) => {
    const { text, modifier } = line;
    const style = equipmentRuleTone(line);
    const cost = style === 'drawback';
    const keyword = text.toLowerCase().split(/\s+/, 1)[0];
    return { style, node: <li key={index} className={'equipment-rule equipment-rule--' + style + ' grid items-start gap-1 ' +
      (modifier ? 'grid-cols-[.85em_minmax(0,1fr)] pl-3 italic text-ink/70' : 'grid-cols-[auto_minmax(0,1fr)] font-semibold')}>
      {modifier ? <Glyph name="ruleThen" className="mt-0.5 size-[0.85em]" /> :
        <span className="equipment-rule-sign" aria-label={cost ? 'Drawback' : 'Benefit'}>{cost ? '−' : '+'}</span>}
      <span data-keyword={keyword}>{!modifier && <CardRuleIcon line={text} />} {text}</span>
    </li> };
  });
  if (!sectioned) return <ul className={'equipment-rules grid min-w-0 gap-0.5 ' + (className ?? '')}>
    {rows.map(row => row.node)}
  </ul>;
  const benefits: typeof rows = [], drawbacks: typeof rows = [];
  let forDrawback = false;
  for (const row of rows) {
    if (row.style !== 'condition') forDrawback = row.style === 'drawback';
    (forDrawback ? drawbacks : benefits).push(row);
  }
  return <div className={'equipment-rules equipment-rule-sections ' + (className ?? '')}>
    {benefits.length > 0 && <div><span className="equipment-rule-heading">Effects</span>
      <ul className="grid gap-0.5">{benefits.map(row => row.node)}</ul>
    </div>}
    {drawbacks.length > 0 && <div><span className="equipment-rule-heading" data-cost>Drawbacks</span>
      <ul className="grid gap-0.5">{drawbacks.map(row => row.node)}</ul>
    </div>}
  </div>;
}
