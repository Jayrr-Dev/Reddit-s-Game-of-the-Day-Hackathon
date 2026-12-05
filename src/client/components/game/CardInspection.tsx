import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CARD_POOL_LABELS, getCard, isKeywordOn, type CardId } from '../../../shared/game/cards';
import { cardConditionOf, describeCardRules, describeCardChannel, describeCardUse, describeCardWait, describeDrawRule, describeBurnRule, describePinRule, describeMightRule, describePiercingRule, describeReinforceRule, describeDispelRule, describeStrainedRule, describeGuardRule, describeHitRule, describeKnockbackRule, describePullRule, describePushRule, isCardModifier, GLOSSARY, KEYWORD_INFO } from '../../../shared/game/describe';
import { cardTargetDetailLabel, cardTargetRows, isCardTargetDetail } from '../../../shared/game/cardTargetCopy';
import { CARD_LOOK, ELEMENT_LOOK, RARITY_LABEL, rarityNameColor } from '../../content/visuals';
import { RichText } from '../ui/RichText';
import { Glyph } from '../ui/Glyph';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import '../ui/fantasyFrame.css';
import { DamageIcon, damageRuleOf } from '../ui/DamageIcon';
import { CardRuleIcon } from '../ui/CardRuleIcon';
import { CardView, EnergyCost } from './CardView';
import './cardInspection.css';
import '../../semanticStats.css';
import { LegendaryText } from '../ui/LegendaryText';

const cardTerms = (id: CardId, lines: readonly string[]) => {
  const printed = ' ' + lines.join(' ').toLowerCase().replace(/[^a-z]+/g, ' ') + ' ';
  const card = getCard(id);
  const keywords = card.keywords.filter(isKeywordOn).map(key =>
    key === 'exhaust'
      ? (describeCardUse(id) ?? KEYWORD_INFO.exhaust)
      : key === 'wait' && card.waitTurns ? describeCardWait(card.waitTurns)
      : key === 'channel' && card.waitTurns ? describeCardChannel(card.waitTurns)
        : KEYWORD_INFO[key]);
  const effects = Object.values(GLOSSARY).filter(info => printed.includes(' ' + info.label.toLowerCase() + ' '))
    .map(info => {
      const describe = info.label === 'Push' ? describePushRule : info.label === 'Knockback' ? describeKnockbackRule : info.label === 'Hit' ? describeHitRule : info.label === 'Guard' ? describeGuardRule : info.label === 'Burn' ? describeBurnRule : info.label === 'Pin' ? describePinRule : info.label === 'Might' ? describeMightRule : info.label === 'Piercing' ? describePiercingRule : info.label === 'Reinforce' ? describeReinforceRule : info.label === 'Dispel' ? describeDispelRule : info.label === 'Strained' ? describeStrainedRule : info.label === 'Pull' ? describePullRule : info.label === 'Draw' ? describeDrawRule : undefined;
      return describe ? lines.map(describe).find(Boolean) ?? info : info;
    });
  return [...new Map([...effects, ...keywords].map(info => [info.label, info])).values()];
};

const effectTone = (line: string) => {
  if (/\bHP\b/i.test(line)) return 'hp';
  if (/\bheal\b/i.test(line)) return 'heal';
  if (/\b(guard|shield|brace|armor|protection)\b/i.test(line)) return 'guard';
  if (/\b(energy|cost)\b/i.test(line)) return 'energy';
  if (/\bdamage\b/i.test(line)) return 'damage';
  if (/\bdraw\b/i.test(line)) return 'draw';
  return 'status';
};

export const CardInspection = ({ id, onClose, closeLabel = 'Back to deck' }: {
  id: CardId; onClose: () => void; closeLabel?: string;
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const card = getCard(id);
  const printed = describeCardRules(id);
  const lines = cardTargetRows(printed, card);
  const terms = cardTerms(id, printed);
  const kind = CARD_LOOK[card.type];
  const element = card.element ? ELEMENT_LOOK[card.element] : undefined;
  const dismiss = () => { ref.current?.close(); onClose(); };
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="card-inspection fantasy-float fantasy-modal" aria-label={card.name + ' details'}
      onCancel={event => { event.preventDefault(); event.stopPropagation(); dismiss(); }}>
      <FantasyOrnament />
      <header>
        <div className="card-inspection-title">
          <span>Card details</span>
          <h2 style={{ color: rarityNameColor(card.rarity) }}>{card.name}</h2>
        </div>
        <button type="button" onClick={dismiss} autoFocus>{closeLabel}</button>
      </header>
      <div className="card-inspection-body">
        <div className="card-inspection-summary">
          <div className="card-inspection-preview" aria-hidden="true" inert><CardView cardId={id} /></div>
          <div className="card-inspection-rules">
            <div className="card-inspection-badges" aria-label="Card classification">
              <span className="card-inspection-badge" style={{ color: rarityNameColor(card.rarity) }}><LegendaryText text={RARITY_LABEL[card.rarity]} /></span>
              <span className="card-inspection-badge" data-type={card.type}><Glyph name={kind.glyph} />{kind.typeName}</span>
              {(card.element || card.edge) && <span className="card-inspection-badge" data-element={card.element ?? card.edge}>
                <Glyph name={element?.glyph ?? (card.edge === 'blunt' ? 'hammer' : 'sword')} />{card.element ?? card.edge}
              </span>}
            </div>
            <p className="card-inspection-energy stat-ink" data-stat="energy">
              <EnergyCost cost={card.cost} base={card.cost} orbClass="size-6 text-xs" inline /> <span aria-hidden="true">Energy</span>
            </p>
            <p className="card-inspection-meta">Card Pool: {CARD_POOL_LABELS[card.pool]}</p>
            <h3>Effects</h3>
            {lines.map((line, i) => {
              if (isCardTargetDetail(line) || /^If\s+/i.test(line)) return <p key={i} className="card-inspection-effect" data-card-target-detail>
                <span aria-hidden="true">↳</span><i>{isCardTargetDetail(line) ? cardTargetDetailLabel(line) : line}</i>
              </p>;
              const damage = damageRuleOf(line, card);
              const condition = cardConditionOf(line);
              return <p key={i} className="card-inspection-effect stat-ink" data-stat={effectTone(line)}
                data-card-condition={condition?.label}>
                {damage && <DamageIcon kind={damage.kind} isBuff={damage.text.startsWith('Damage +')} />}
                {condition && <Glyph name="ruleIf" className="card-rule-if" />}
                {!isCardModifier(line) && !condition && <CardRuleIcon line={line} />}
                {isCardModifier(line) ? <i>{line}</i> : condition ? <u>{line}</u> : damage?.text ?? (line.startsWith('& ') ? line.slice(2) : line)}
              </p>;
            })}
          </div>
        </div>
        {terms.length > 0 && <dl className="card-inspection-terms">
          {terms.map(info => <div key={info.label}><dt>{info.label}</dt><dd><RichText text={info.description} /></dd></div>)}
        </dl>}
      </div>
    </dialog>
  );
};

/** A small "i" beside a deck builder card, so inspecting a card leaves the deck untouched. */
export const InspectCardButton = ({ id }: { id: CardId }) => {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const card = getCard(id);
  return <>
    <button type="button" className="cde-inspect" ref={trigger} aria-haspopup="dialog"
      aria-label={'Inspect ' + card.name} onClick={() => setOpen(true)}>
      <span aria-hidden="true">i</span>
    </button>
    {open && createPortal(<CardInspection id={id} onClose={() => {
      setOpen(false);
      trigger.current?.focus({ preventScroll: true });
    }} />,
      trigger.current?.closest('.dueling-table') ?? document.body)}
  </>;
};
