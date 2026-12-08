import { GLOSSARY } from '../../../shared/game/describe';
import { KEYWORD_LOOK, STATUS_LOOK, type Look } from '../../content/visuals';
import { leadingGlossaryLook } from '../../content/glossaryLooks';
import { Glyph } from './Glyph';

const ICON_CLASS = 'mr-0.5 inline size-[1em] align-[-0.1em]';

const EXTRA_LOOKS: Readonly<Record<string, Look>> = {
  Place: { glyph: 'targeting', toneClass: 'text-ink' },
  Trigger: { glyph: 'hourglass', toneClass: 'text-ink' },
  Target: { glyph: 'targeting', toneClass: 'text-ink' },
  Hit: { glyph: 'ruleX', toneClass: 'text-ink' },
  Draw: { glyph: 'cards', toneClass: 'text-ink' },
  Energy: { glyph: 'bolt', toneClass: 'text-energy' },
  Turn: { glyph: 'hourglass', toneClass: 'text-ink' },
  Uses: KEYWORD_LOOK.exhaust,
};

const BUFF_LABELS = Object.values(GLOSSARY)
  .filter(({ label, group }) => group === 'buff' && label !== 'Guard')
  .map(({ label }) => label);

/** Small icons next to card rules, sized to match the text. */
export const CardRuleIcon = ({ line, onParchment = false }: { line: string; onParchment?: boolean }) => {
  const retaliate = line.startsWith('Reflect ') ? STATUS_LOOK.reflect
    : line.startsWith('Thorns ') ? STATUS_LOOK.thorns
      : line.startsWith('Sear ') ? STATUS_LOOK.sear : undefined;
  if (retaliate) return <Glyph name={retaliate.glyph}
    className={[ICON_CLASS, onParchment ? 'text-on-parchment' : retaliate.toneClass].join(' ')} />;
  const isBuff = /^Accuracy \+/.test(line)
    || BUFF_LABELS.some(label => line === label || line.startsWith(label + ' '));
  if (isBuff) {
    const ink = onParchment ? 'text-boosted' : 'text-heal';
    return <Glyph name="buffUp" className={`${ICON_CLASS} ${ink}`} />;
  }
  const isForward = line.startsWith('Forward ');
  const isBack = line.startsWith('Back ');
  if (isForward || (isBack && !line.startsWith('Back Step'))) {
    return <svg aria-hidden="true" viewBox="0 0 24 24"
      className={`${ICON_CLASS} ${onParchment ? 'text-on-parchment' : 'text-ink'}`}
      fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
      <path d={isForward ? "m5 15 7-7 7 7" : "m5 9 7 7 7-7"} strokeLinejoin="round" />
    </svg>;
  }
  const rule = /^Double Shock\b/.test(line) ? 'Shock' : line.split(' ', 1)[0] ?? '';
  const look = rule === 'Guard' ? STATUS_LOOK.guard : rule === 'Bleed' ? STATUS_LOOK.bleed : rule === 'Shock' ? STATUS_LOOK.shock
    : (Object.hasOwn(EXTRA_LOOKS, rule) ? EXTRA_LOOKS[rule] : undefined) ?? leadingGlossaryLook(line);
  if (!look) return null;
  const { glyph, toneClass } = look;
  const ink = !onParchment ? toneClass
    : rule === 'Guard' ? 'text-[color:color-mix(in_srgb,var(--color-guard)_70%,var(--color-on-parchment))]'
    : rule === 'Burn' || rule === 'Frost' || rule === 'Shock' ? `${toneClass} card-magic-icon`
    : rule === 'Hex' ? 'card-hex-icon'
    : rule === 'Cleanse' ? 'text-white card-cleanse-icon'
    : rule === 'Dispel' ? `${toneClass} card-magic-icon`
    : rule === 'Heal' ? 'text-boosted'
    : rule === 'Bleed' ? 'text-blood'
    : rule === 'Poison' ? 'text-[color:color-mix(in_srgb,var(--color-poison)_45%,var(--color-on-parchment))]'
    : rule === 'Remove' ? 'text-blood' : 'text-on-parchment';
  return <Glyph name={glyph} className={`${ICON_CLASS} ${ink}`} />;
};
