import { GLOSSARY } from '../../../shared/game/describe';
import { KEYWORD_LOOK, STATUS_LOOK, type Look } from '../../content/visuals';
import { leadingGlossaryLook } from '../../content/glossaryLooks';
import { Glyph } from './Glyph';

const ICON_CLASS = 'mr-0.5 inline size-[1em] align-[-0.1em]';

const EXTRA_LOOKS: Readonly<Record<string, Look>> = {
  Place: { glyph: 'targeting', toneClass: 'text-ink' },
  Trigger: { glyph: 'hourglass', toneClass: 'text-ink' },
  Repair: { glyph: 'hourglass', toneClass: 'text-heal' },
  Target: { glyph: 'targeting', toneClass: 'text-ink' },
  Hit: { glyph: 'ruleX', toneClass: 'text-ink' },
  Energy: { glyph: 'bolt', toneClass: 'text-energy' },
  Strained: STATUS_LOOK.strained,
  'Strained:': STATUS_LOOK.strained,
  Turn: { glyph: 'hourglass', toneClass: 'text-ink' },
  Uses: KEYWORD_LOOK.exhaust,
  Use: KEYWORD_LOOK.exhaust,
};

const BUFF_LABELS = Object.values(GLOSSARY)
  .filter(({ label, group }) => group === 'buff' && label !== 'Guard')
  .map(({ label }) => label);

/** Curse rules printed in Hex's purple, icon and text (Disrupt and Weaken are curses too). */
export const HEX_PURPLE_RULES: ReadonlySet<string> = new Set(['Hex', 'Disrupt', 'Weaken']);

/** Small icons next to card rules, sized to match the text. */
export const CardRuleIcon = ({ line, onParchment = false }: { line: string; onParchment?: boolean }) => {
  if (line.startsWith('& ')) return <Glyph name="ruleThen" className={ICON_CLASS + ' ' + (onParchment ? 'text-on-parchment' : 'text-ink')} />;
  if (/^Random \d/.test(line)) return <svg aria-hidden="true" viewBox="0 0 24 24" className={ICON_CLASS + ' ' + (onParchment ? 'text-on-parchment' : 'text-ink')} fill="currentColor">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2.7" />
    <circle cx="8" cy="8" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="16" cy="16" r="1.5" />
  </svg>;
  const retaliate = line.startsWith('Reflect ') ? STATUS_LOOK.reflect
    : line.startsWith('Thorns ') ? STATUS_LOOK.thorns
      : /^Retaliate \d/.test(line) ? STATUS_LOOK.retaliate : undefined;
  if (retaliate) return <Glyph name={retaliate.glyph}
    className={[ICON_CLASS, onParchment ? 'text-on-parchment' : retaliate.toneClass].join(' ')} />;
  const isBuff = /^Accuracy \+/.test(line)
    || BUFF_LABELS.some(label => line === label || line.startsWith(label + ' '));
  if (isBuff) {
    const ink = onParchment ? 'text-boosted' : 'text-heal';
    return <Glyph name={/^Brace\b/.test(line) ? STATUS_LOOK.brace.glyph : 'buffUp'} className={`${ICON_CLASS} ${ink}`} />;
  }
  const isForward = line.startsWith('Forward ');
  const isBack = line.startsWith('Back ');
  if (isForward || isBack) {
    return <svg aria-hidden="true" viewBox="0 0 24 24"
      className={`${ICON_CLASS} ${onParchment ? 'text-on-parchment' : 'text-ink'}`}
      fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
      <path d={isForward ? "m5 15 7-7 7 7" : "m5 9 7 7 7-7"} strokeLinejoin="round" />
    </svg>;
  }
  const rule = /^Double (Shock|Burn)\b/.exec(line)?.[1] ?? (line.split(' ', 1)[0] ?? '');
  const look = rule === 'Guard' ? STATUS_LOOK.guard : rule === 'Bleed' ? STATUS_LOOK.bleed : rule === 'Shock' ? STATUS_LOOK.shock
    : (Object.hasOwn(EXTRA_LOOKS, rule) ? EXTRA_LOOKS[rule] : undefined) ?? leadingGlossaryLook(line);
  if (!look) return null;
  const { glyph, toneClass } = look;
  const ink = !onParchment ? toneClass
    : rule === 'Guard' ? 'text-[color:color-mix(in_srgb,var(--color-guard)_70%,var(--color-on-parchment))]'
    : rule === 'Burn' || rule === 'Frost' || rule === 'Shock' ? `${toneClass} card-magic-icon`
    : HEX_PURPLE_RULES.has(rule) ? 'card-hex-icon'
    : rule === 'Cleanse' ? 'text-white card-cleanse-icon'
    : rule === 'Dispel' ? `${toneClass} card-magic-icon`
    : rule === 'Heal' ? 'text-boosted'
    : rule === 'Bleed' ? 'text-blood'
    : rule === 'Poison' ? 'text-[color:color-mix(in_srgb,var(--color-poison)_45%,var(--color-on-parchment))]'
    : rule === 'Remove' ? 'text-blood' : 'text-on-parchment';
  return <Glyph name={glyph} className={`${ICON_CLASS} ${ink}`} />;
};
