import { equipmentRuleLines, equipmentRuleTone } from '../../../shared/game/equipmentCopy';
import { CardRuleIcon } from '../ui/CardRuleIcon';
import { Glyph } from '../ui/Glyph';
import { GLOSSARY } from '../../../shared/game/describe';
import { Tooltip, TooltipKeyboardAccess } from '../ui/Tooltip';

// Match the card glossary, favouring complete phrases over shorter terms.
const keywordLabels = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
const escaped = keywordLabels.map(label => label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const equipmentKeywordPattern = new RegExp(
  '\\b((?:Energy Cost|Energy Gain|Opening Energy|Reserve Energy|Max Energy|Energy per Turn)|' +
  [...escaped, 'trap'].join('|') + ')\\b',
  'g',
);

function EquipmentRuleText({ text }: { text: string }) {
  return text.split(equipmentKeywordPattern).map((part, index) => {
    const info = index % 2 === 1 ? GLOSSARY[part === 'trap' ? 'Trap' : part] : undefined;
    return info ? <Tooltip key={index} isInline content={{ title: info.label, description: info.description }}>
      <b className="font-black decoration-current/50 underline decoration-dotted underline-offset-2">{part}</b>
    </Tooltip> : part;
  });
}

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
      <span data-keyword={keyword}>{!modifier && <CardRuleIcon line={text} />} {sectioned ? <EquipmentRuleText text={text} /> : text}</span>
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
  return <TooltipKeyboardAccess.Provider value={true}><div className={'equipment-rules equipment-rule-sections ' + (className ?? '')}>
    {benefits.length > 0 && <div><span className="equipment-rule-heading">Effects</span>
      <ul className="grid gap-0.5">{benefits.map(row => row.node)}</ul>
    </div>}
    {drawbacks.length > 0 && <div><span className="equipment-rule-heading" data-cost>Drawbacks</span>
      <ul className="grid gap-0.5">{drawbacks.map(row => row.node)}</ul>
    </div>}
  </div></TooltipKeyboardAccess.Provider>;
}
