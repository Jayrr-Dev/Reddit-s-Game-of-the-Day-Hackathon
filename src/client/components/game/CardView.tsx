import { createCombatant } from '../../../shared/game/combatant';
import { isCardDisabled } from '../../../shared/game/cardAvailability';
import { CardDisabledIcon } from './CardDisabledIcon';
import { placeEffectOf } from '../../../shared/game/fieldObjects';
import { placeholderFor } from '../../lib/imagePlaceholders';
import { utilityItemArtOf } from '../../content/utilityItemArt';
// ===================================================================
// CARD VIEW
// One card face, laid out top to bottom like a classic battler card:
//   cost orb      energy cost, top-left, overlapping the frame
//   art window    an arched window with the type's glyph
//   name banner   the name across the middle in the display font
//   rules panel   parchment with the rules text, glossary words in
//                 bold, and the card's own keywords on the last line
//   rarity gem    a small V under the banner (starters have none)
//   type ribbon   the type (Melee, Range, Magic, Defend, Buff, Curse),
//                 with a Magic card's element icon (Fire, Ice) before it
// The frame and outer glow are coloured by type (see CARD_LOOK).
// The text comes from describeCard, so it always matches what the
// card really does (including live wrath/weaken math, and the hero it
// is aimed at while dragged). Keywords and Fades show as badges under
// the cost orb (CardBadges); every glossary word in the text is bold
// and explains itself on hover or long press.
// ===================================================================

import { Fragment, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import antidoteArt from '../../assets/table/antidote.webp';
import curseArt from '../../assets/table/beckon.webp';
import buffArt from '../../assets/table/vanish.webp';
import defendArt from '../../assets/table/defend.webp';
import goldenAppleArt from '../../assets/table/golden-apple.svg';
import healingArt from '../../assets/table/healing-potion.webp';
import imbueArt from '../../assets/table/imbue.webp';
import meleeArt from '../../assets/table/melee.webp';
import pushArt from '../../assets/table/push.webp';
import rangeArt from '../../assets/table/range.webp';
import strideArt from '../../assets/table/stride.webp';
import tonicArt from '../../assets/table/swift-tonic.webp';
import thawingSalveArt from '../../assets/table/regional/thawing-salve.webp';
import witherTheRootsArt from '../../assets/table/regional/wither-the-roots.webp';
import wardbreakerArt from '../../assets/table/regional/wardbreaker.webp';
import siegeHookArt from '../../assets/table/regional/siege-hook.webp';
import skyAnchorArt from '../../assets/table/regional/sky-anchor.webp';
import { imbuedEnergyCost, imbueLimitFor } from '../../../shared/game/imbue';
import cinderWardArt from '../../assets/table/regional/cinder-ward.webp';
import starLanceArt from '../../assets/table/regional/star-lance.webp';
import crownOfCindersArt from '../../assets/table/regional/crown-of-cinders.webp';
import sunderingBlowArt from '../../assets/table/regional/sundering-blow.webp';
import { cardForCombat, cardCost, getCard, type CardId } from '../../../shared/game/cards';
import { stackedBuffTurnsOf } from '../../../shared/game/skills';
import { STACKING_BUFF_TURNS } from '../../../shared/game/rules';
import { MOVEMENTS } from '../../../shared/game/movement';
import {
  describeCard,
  describeCardSummon,
  describeCardDamagePenalties,
  describeFatigueRule,
  type CardDamagePenalty,
  describeCardUse,
  ALOFT_TARGET_LABEL,
  BACKLINE_ALOFT_LABEL,
  describeCardChannel,
  describeCardWait,
  KEYWORD_INFO,
  describeStackedCardRule,
  COUNTED_RULE_DESCRIBERS,
  cardConditionOf,
  isCardModifier,
  type StatusInfo,
  DURATION_INFO,
  GLOSSARY,
  isCurseKeyword,
} from '../../../shared/game/describe';
import type {
  CardRarity,
  Combatant,
  MovementId,
  HeroUnit,
  Imbue,
  MagicElement,
} from '../../../shared/game/types';
import {
  CARD_LOOK,
  MOVEMENT_LOOK,
  EDGE_ART,
  EDGE_LOOK,
  ELEMENT_LOOK,
  RARITY_GEM,
  STATUS_LOOK,
  rarityNameColor,
} from '../../content/visuals';
import { Glyph, type GlyphName } from '../ui/Glyph';
import { cardTargetDetailLabel, cardTargetDetailTerm, cardTargetRows, isCardTargetDetail } from '../../../shared/game/cardTargetCopy';
import { cardBadgesOf } from '../../content/cardBadges';
import { cardDecksetBadgeOf, type CardDecksetBadge } from '../../content/cardDecksetBadge';
import { decksetIconOf } from '../../content/decksetIcon';
import { Tooltip, TooltipKeyboardAccess, type TooltipContent } from '../ui/Tooltip';
import { CARD_PLATE_DESCRIPTION, cardPlateIdOf, cardPlateLabelOf, type CardPlateId } from '../../content/cardPlateInfo';
import { RichText } from '../ui/RichText';
import { CardBadges } from './CardBadges';
import { DamageIcon, damageRuleOf } from '../ui/DamageIcon';
import { CardRuleIcon } from '../ui/CardRuleIcon';
import { RarityGem } from '../ui/RarityGem';
import { cardRarityTooltipOf } from '../../content/cardRarityInfo';
import { legendaryCardArtFocus } from '../../content/legendaryCardArtFocus';
import './cardFace.css';

// --- TYPES ---
export type CardViewProps = {
  paidCost?: number | undefined;
  /** A paid Wait spell shows its seal countdown instead of its original cost. */
  hideEnergy?: boolean;
  /** Extra energy Fatigue puts on this card in hand this turn. */
  fatigue?: number;
  killsThisTurn?: number;
  killsThisFight?: number | undefined;
  followUpReady?: boolean | undefined;
  cardId: CardId;
  /** When given, damage numbers include this attacker's wrath and weaken. */
  attacker?: Combatant;
  /**
   * The hero the card is aimed at, if any: numbers then show what it
   * would really do to that hero (Range bonus, Reap's Hex, ...).
   */
  target?: HeroUnit | undefined;
  isDisabled?: boolean;
  disabledReason?: string | undefined;
  /** Lifted and outlined while the player is choosing its target. */
  isSelected?: boolean;
  /** Gifts this card carries from Imbue cards (shown as badges). */
  imbues?: readonly Imbue[];
  /** Uses already spent on an Exhaust card ("Uses 2/3" after one of three). */
  usesSpent?: number;
  repeatRemaining?: number | undefined;
  liveX?: number | undefined;
  /** Glows teal while an Imbue card could imbue it. */
  isImbueTarget?: boolean;
  /** Pulses while the imbue arrow points at it. */
  isImbueAimed?: boolean;
  /** True to fade the card back (it can't take the Imbue being aimed). */
  isFaded?: boolean;
  /** "fan" cards sit in the fanned hand; "offer" cards are full size. */
  size?: CardSize;
  /** An inert-in-game card face with focusable rule definitions. */
  isPreview?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  selected?: boolean;
  /** Accessible name when the card's click does something its text doesn't say (e.g. "Add Cleave"). */
  label?: string;
};

export type CardSize = 'fan' | 'offer';

/** Tailwind classes for each part of the card at one size. */
type SizeLook = {
  box: string;
  orb: string;
  art: string;
  glyph: string;
  name: string;
  rules: string;
  ribbon: string;
  /** The element icon on the ribbon. */
  ribbonIcon: string;
  /** The rarity gem above the name banner, on the artwork. */
  gem: string;
};

// --- CONSTANTS ---
/**
 * Classes every card face shares (playable cards and movement cards):
 * the textured, gilt-framed shell from cardFace.css plus layout.
 */
const FACE_CLASS =
  'card-face relative flex shrink-0 flex-col rounded-lg p-[3px] pb-[14px] text-center ring-1 ring-black/60 transition-transform enabled:hover:-translate-y-1';
/** Fan cards are small (the held one is scaled up by the hand). */
const SIZE_LOOK: Record<CardSize, SizeLook> = {
  fan: {
    box: 'h-28 w-[4.25rem]',
    orb: 'size-5 text-[11px] -left-1.5 -top-1.5',
    art: 'h-7',
    glyph: 'size-5',
    name: 'text-[7.5px] py-0.5',
    rules: 'text-[8px] leading-[1.15] px-0.5',
    ribbon: 'text-[7px] px-2 gap-0.5',
    ribbonIcon: 'size-2',
    gem: 'h-[8px] w-[11px]',
  },
  offer: {
    box: 'h-40 w-[6.5rem]',
    orb: 'size-7 text-sm -left-2 -top-2',
    art: 'h-12',
    glyph: 'size-8',
    name: 'text-[10px] py-0.5',
    rules: 'text-[10px] leading-snug px-1',
    ribbon: 'text-[8px] px-2 gap-1',
    ribbonIcon: 'size-2.5',
    gem: 'h-[10px] w-[14px]',
  },
};

/**
 * Words drawn bold in rules text: every glossary word (longest first,
 * so no word is cut short by a shorter one), plus ALL.
 */
const BOLD_WORDS = [...Object.keys(GLOSSARY), 'ALL', 'Use'].sort(
  (a, b) => b.length - a.length
);
/** Durations ("this turn"), drawn in italics after their gift. */
const DURATION_WORDS: readonly string[] = Object.values(DURATION_INFO).map(
  (info) => info.label
);
/**
 * Splits rules text into plain words and marked parts: bold keywords
 * or numbers, italic durations.
 */
const KEYWORD_PATTERN = new RegExp(
  `(\\d+|\\b(?:${[...BOLD_WORDS, ...DURATION_WORDS].join('|')})\\b)`,
  'g'
);

/**
 * Colour for a number on the live card compared with the printed one:
 * green when buffs raised it, red when debuffs lowered it, plain when
 * unchanged (or not a number).
 */
const changeClass = (live: string, printed: string | undefined): string => {
  const diff = Number(live) - Number(printed);
  if (printed === undefined || Number.isNaN(diff) || diff === 0) return '';
  return diff > 0 ? 'text-boosted' : 'text-weakened';
};

/** The idle card aura stays type-colored, or teal for legal Imbue targets. */
const glowOf = (glowVar: string, isImbueTarget: boolean): string => {
  if (isImbueTarget)
    return '0 0 0 2px var(--color-imbue), 0 0 14px var(--color-imbue)';
  return `0 0 6px color-mix(in srgb, ${glowVar} 70%, transparent)`;
};

// --- SUBCOMPONENTS ---
/** Short rules can stay on one line; prose should still wrap normally. */
const isCompactRule = (text: string): boolean => {
  if (text === 'Momentum:' || /^Energy \d+, Draw \d+$/.test(text)) return true;
  if (/^(?:HP \d+|Guard \d+\/(?:turn|Trigger)|Heal \d+%\/hit|Poison \d+ first hit)$/.test(text)) return true;
  const keyword = text.replace(/ (?:[+\-−]?\d+(?:\.\d+)?(?:%|\/\d+)?|\?|I{1,3}|IV)$/, '');
  return Object.hasOwn(GLOSSARY, keyword) || ['Accuracy', 'Double Shock', 'Double Burn', 'Energy Cost', 'Direct Damage', 'Use'].includes(keyword);
};

// --- RULES BOX FIT ---
/** The smallest the whole rules box may shrink to, as a share of its styled size. */
const RULES_MIN_SCALE = 0.7;
/** One shrink step, in pixels. */
const RULES_FIT_STEP_PX = 0.5;

/**
 * The parchment that holds a card's rules. When long effects wrap past its
 * height (Wardplate Retort's Damage and Brace lines slid under the name and
 * the type ribbon), the text shrinks step by step until every line fits.
 */
const FittedRules = ({ className, fitKey, children }: { className: string; fitKey: string; children: ReactNode }) => {
  const boxRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => {
      box.style.fontSize = '';
      const base = Number.parseFloat(getComputedStyle(box).fontSize);
      if (!(base > 0) || box.clientHeight <= 0) return;
      for (let size = base; box.scrollHeight > box.clientHeight + .5 && size - RULES_FIT_STEP_PX >= base * RULES_MIN_SCALE;) {
        size -= RULES_FIT_STEP_PX;
        box.style.fontSize = size + 'px';
      }
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [fitKey]);
  return <span ref={boxRef} className={className}>{children}</span>;
};

/** Only shrink when the rendered label is wider than its text column. */
const FittedRuleText = ({ children, text, italic = false }: { children: ReactNode; text: string; italic?: boolean }) => {
  const labelRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const label = labelRef.current;
    const measure = measureRef.current;
    const row = label?.parentElement;
    if (!label || !measure || !row) return;
    const fit = () => {
      const available = label.getBoundingClientRect().width;
      const width = measure.getBoundingClientRect().width;
      const base = Number.parseFloat(getComputedStyle(row).fontSize);
      const current = Number.parseFloat(getComputedStyle(label).fontSize);
      if (!(available > 0 && width > 0 && base > 0 && current > 0)) return;
      const natural = width * base / current;
      const next = natural <= available + .25 ? '' : `${Math.floor(base * available / natural * 10) / 10}px`;
      if (label.style.fontSize !== next) label.style.fontSize = next;
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(label);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [text]);
  return <span ref={labelRef} className={`card-rule-text card-rule-fit${italic ? ' italic' : ''}`}>
    <span ref={measureRef} className="card-rule-measure">{children}</span>
  </span>;
};

/**
 * One rules line with keywords and numbers in bold, durations in italics. `printed` is the
 * same line without the villain's statuses; both come from the same
 * template, so the Nth number of each lines up for the comparison.
 */
const RulesLine = ({ text, printed, useInfo = null, summonInfo, card, stackedTurns, legacyPerHitBleed, damagePenalties = [] }: {
  text: string;
  printed: string;
  useInfo?: StatusInfo | null;
  summonInfo?: StatusInfo | undefined;
  card?: ReturnType<typeof getCard>;
  stackedTurns?: number;
  legacyPerHitBleed?: boolean | undefined;
  damagePenalties?: readonly CardDamagePenalty[];
}) => {
  const condition = cardConditionOf(text);
  // IF SUB-LINE: "If Momentum" hangs under the effect it gates, like a target detail.
  if (/^If\s+/i.test(text)) return <span className="card-rule-line" data-card-target-detail data-card-if>
    <span className="card-rule-branch" aria-hidden="true">↳</span>
    <FittedRuleText text={text} italic>{text}</FittedRuleText>
  </span>;
  if (condition) {
    return <span className="card-rule-line" data-card-condition={condition.label}>
      <FittedRuleText text={text}>
        <Tooltip isInline content={{ title: condition.label, description: condition.description }}>{text}</Tooltip>
      </FittedRuleText>
    </span>;
  }
  if (isCardTargetDetail(text)) {
    const label = cardTargetDetailLabel(text);
    const term = cardTargetDetailTerm(label);
    const delayedFatigue = /^After Fatigue \d+$/.test(label) ? describeFatigueRule(label) : undefined;
    const description = delayedFatigue ? 'After this spell resolves: ' + delayedFatigue.description : term === BACKLINE_ALOFT_LABEL ? 'Targets Backline enemies or enemies with Aloft.'
      : term === ALOFT_TARGET_LABEL ? 'Targets enemies with Aloft.' : GLOSSARY[term]?.description;
    return <span className="card-rule-line" data-card-target-detail>
      <span className="card-rule-branch" aria-hidden="true">↳</span>
      <FittedRuleText text={label} italic>
        {description ? <Tooltip isInline content={{ title: label, description }}>{label}</Tooltip> : label}
      </FittedRuleText>
    </span>;
  }
  if (isCardModifier(text)) {
    const info = GLOSSARY[text];
    return <span className="card-rule-line" data-card-modifier={text}>
      <FittedRuleText text={text} italic>
        <Tooltip isInline content={{ title: text, description: text === BACKLINE_ALOFT_LABEL ? 'Targets Backline enemies or enemies with Aloft.' : text === ALOFT_TARGET_LABEL && card?.targetsAloft ? 'Targets enemies with Aloft, even if Melee normally cannot reach them.' : card?.backlineOnly && text === 'Backline' ? 'Can only target Backline units.' : info?.description ?? '' }}>{text}</Tooltip>
      </FittedRuleText>
    </span>;
  }
  if (summonInfo && /^Summon \d+$/.test(text)) return <span className="card-rule-line" data-card-summon="">
    <span className="card-rule-icon"><CardRuleIcon line={text} onParchment /></span>
    <FittedRuleText text={text}>
      <Tooltip content={{ title: summonInfo.label, description: summonInfo.description }} isInline>
        <b className="font-black">{text}</b>
      </Tooltip>
    </FittedRuleText>
  </span>;
  const isJoinedEffect = text.startsWith('& ');
  const effectText = isJoinedEffect ? text.slice(2) : text;
  const damage = damageRuleOf(effectText, card);
  const ruleText = damage?.text ?? effectText;
  const isDamageBuff = ruleText.startsWith('Damage +');
  const printedEffect = printed.startsWith('& ') ? printed.slice(2) : printed;
  const printedRule = damageRuleOf(printedEffect, card)?.text ?? printedEffect;
  const printedParts = printedRule.split(KEYWORD_PATTERN);
  const liveDamage = Number(ruleText.match(/\bDamage(?: [A-Z]+)* (\d+)/)?.[1]);
  const originalDamage = Number(printedRule.match(/\bDamage(?: [A-Z]+)* (\d+)/)?.[1]);
  const penalties: readonly CardDamagePenalty[] = damage && !isDamageBuff && liveDamage < originalDamage
    ? (damagePenalties.length ? damagePenalties : [{ kind: 'other', label: 'Reduced', percent: Math.round(100 * (1 - liveDamage / originalDamage)) }]) : [];
  const damageInfo: TooltipContent | undefined = damage && penalties.length ? {
    title: damage.title,
    description: [damage.description, ...penalties.map(({ label, percent, flat }) => label + ' -' + (flat ?? percent) + (flat === undefined ? '%' : ''))].join('\n'),
    body: <>
      <RichText text={damage.description} />
      {penalties.map(({ kind, label, percent, flat }) => (
        <div key={kind} className="mt-0.5 flex items-center gap-1 text-hp">
          <span aria-hidden="true">{'\u21b3'}</span>
          <Glyph name={kind === 'range' ? 'bow' : kind === 'imbue' ? 'enchantRune' : STATUS_LOOK[kind === 'other' ? 'weaken' : kind].glyph} className="size-[1em] shrink-0" />
          <strong>{label} -{flat ?? percent}{flat === undefined ? '%' : ''}</strong>
        </div>
      ))}
    </>,
  } : damage;
  const stackedInfo = describeStackedCardRule(ruleText, stackedTurns);
  // CONSUME LINE: "Devour:" stays plain bold; only the consumed curse (Hex) gets its icon and purple.
  const isConsumeLine = ruleText.startsWith('Devour: ');
  const parts = ruleText.split(KEYWORD_PATTERN).map((part, index) => index % 2 === 1 ? (
    <MarkedPart key={index} part={part} useInfo={useInfo} damageInfo={damageInfo} showDamagePenalty={penalties.length > 0 && Number(part) === liveDamage && changeClass(part, printedParts[index]) === 'text-weakened'} waitTurns={card?.waitTurns}
      stackedInfo={stackedInfo}
      isInlineCurse={isConsumeLine && isCurseKeyword(part)}
      legacyPerHitBleed={legacyPerHitBleed}
      countedInfo={part === 'Lasting' && card?.effects.some(effect => effect.kind === 'place' && effect.object === 'kilnWitness')
        ? { label: 'Lasting', description: `The summon vanishes after **${ruleText.slice('Lasting '.length)} turns**.` }
        : COUNTED_RULE_DESCRIBERS[part]?.(ruleText)}
      changeClassName={changeClass(part, printedParts[index])} />
  ) : <Fragment key={index}>{part}</Fragment>);
  return (
    <span className="card-rule-line"
      data-protection-duration={/^Lasts \d+ turns?$/.test(ruleText) || undefined}
      data-card-shock={/^(?:Double )?Shock\b/.test(ruleText) || undefined}
      data-card-hex={isCurseKeyword(ruleText) || undefined}
      data-damage-type={isDamageBuff ? undefined : damage?.kind}>
      <span className="card-rule-icon">
        {isJoinedEffect ? <><span className="sr-only">then </span><Glyph name="ruleThen" className="mr-0.5 inline size-[1em] align-[-0.1em] text-on-parchment" /></>
          : damage ? <DamageIcon kind={damage.kind} isBuff={isDamageBuff} onParchment /> : <CardRuleIcon line={text} onParchment />}
      </span>
      {isCompactRule(ruleText) || ruleText === 'Devour All Burn' || /^\d+ Turns?$/.test(ruleText) || (card && groupRulesOf(card) && ruleText.includes(', '))
        ? <FittedRuleText text={ruleText}>{parts}</FittedRuleText>
        : <span className="card-rule-text">{parts}</span>}
    </span>
  );
};

/**
 * A marked part of a rules line: a duration in italics (no tooltip, to
 * keep cards calm), else a bold word or number; a glossary word
 * explains itself on hover.
 */
const MarkedPart = ({
  part,
  changeClassName,
  useInfo,
  damageInfo,
  showDamagePenalty = false,
  waitTurns,
  stackedInfo,
  countedInfo,
  legacyPerHitBleed,
  isInlineCurse = false,
}: {
  part: string;
  changeClassName: string;
  useInfo: StatusInfo | null;
  damageInfo?: TooltipContent | undefined;
  showDamagePenalty?: boolean;
  waitTurns?: number | undefined;
  stackedInfo?: StatusInfo | undefined;
  countedInfo?: StatusInfo | undefined;
  legacyPerHitBleed?: boolean | undefined;
  /** A curse named mid-line ("Devour: Hex"): its own icon and purple, apart from the line. */
  isInlineCurse?: boolean;
}) => {
  if (DURATION_WORDS.includes(part)) return <i className="block whitespace-nowrap">{part}</i>;
  const plainBold = <b data-rule-number={/^\d+$/.test(part) || undefined} className={`font-black ${part === 'Burn' ? 'card-burn-label' : ''} ${changeClassName}`}>{part}</b>;
  const bold = isInlineCurse ? <span className="card-inline-curse"><CardRuleIcon line={part} onParchment />{plainBold}</span> : plainBold;
  const info = part === 'Wait' && waitTurns ? describeCardWait(waitTurns)
    : part === 'Channel' && waitTurns ? describeCardChannel(waitTurns)
    : part === 'Longrange' ? { ...KEYWORD_INFO.longRange, label: 'Longrange' }
    : part === 'Bleed' && legacyPerHitBleed ? { label: 'Bleed', description: 'Each landed **Melee** or **Range** hit adds one third of Bleed as damage (round up). Deal the total after the attack, then lose **1** stack.' }
    : countedInfo ? countedInfo
    : stackedInfo?.label.startsWith(part + ' ') ? stackedInfo : useInfo?.label === part ? useInfo : GLOSSARY[part];
  if (showDamagePenalty && damageInfo) return <Tooltip content={damageInfo} isInline>{bold}</Tooltip>;
  if (!info) return bold;
  return (
    <Tooltip
      content={part === 'Damage' && damageInfo ? damageInfo : { title: info.label, description: info.description }}
      isInline
    >
      {bold}
    </Tooltip>
  );
};

type LegendaryArtMotion = 'drift' | 'lift' | 'pulse';

let legendaryArtObserver: IntersectionObserver | undefined;
/** One observer keeps idle card art off the compositor until it's on-screen. */
const observeLegendaryArt = (node: HTMLSpanElement | null) => {
  if (!node) return;
  if (typeof IntersectionObserver === 'undefined') {
    node.setAttribute('data-legendary-art-visible', '');
    return;
  }
  legendaryArtObserver ??= new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      target.toggleAttribute('data-legendary-art-visible', isIntersecting);
    }
  });
  const observer = legendaryArtObserver;
  observer.observe(node);
  return () => {
    observer.unobserve(node);
    node.removeAttribute('data-legendary-art-visible');
  };
};

const legendaryMotionOf = (id: CardId, card: ReturnType<typeof getCard>): LegendaryArtMotion | undefined => {
  if (card.rarity !== 'legendary' || id === 'corruptedSun') return;
  if (card.element === 'fire' || card.element === 'lightning' || card.type === 'curse' || card.type === 'magic') return 'pulse';
  if (card.type === 'melee' || card.type === 'range' || card.type === 'movement') return 'drift';
  return 'lift';
};

/** The arched art window with the type's glyph. */
const ArtWindow = ({
  glyph,
  glowVar,
  look,
  picture,
  previewPicture,
  artMotion,
  artFocus,
  blueArt = false,
  appleFraming,
  showGlyph = true,
  icon,
}: {
  glyph: GlyphName;
  glowVar: string;
  look: SizeLook;
  picture?: string | undefined;
  previewPicture?: string | undefined;
  artMotion?: LegendaryArtMotion | undefined;
  artFocus?: string | undefined;
  blueArt?: boolean;
  appleFraming?: 'golden' | 'enchanted' | undefined;
  showGlyph?: boolean;
  icon?: ReactNode;
}) => (
  <span
    className={`card-window grid ${look.art} w-full shrink-0 place-items-center rounded-t-full bg-surface-sunken`}
    ref={artMotion ? observeLegendaryArt : undefined}
    data-legendary-art-motion={artMotion}
    data-card-illustrated={picture ? '' : undefined}
    data-card-art-preview={previewPicture ? '' : undefined}
    data-art-tone={blueArt ? 'blue' : undefined}
    data-art-framing={appleFraming}
    style={{
      backgroundImage: `radial-gradient(circle at 50% 70%, color-mix(in srgb, ${glowVar} 55%, transparent), transparent 70%)`,
      ...(picture && { '--card-picture': `url("${picture}")` }),
      ...(previewPicture && { '--card-picture-preview': `url("${previewPicture}")` }),
      ...(artFocus && { '--card-art-focus': artFocus }),
    } as CSSProperties}
  >
    {icon ?? ((!picture || showGlyph) && <Glyph
      name={glyph}
      className={`${look.glyph} text-ink drop-shadow-[0_1px_1px_rgb(0_0_0/0.8)]`}
    />)}
  </span>
);

const CARD_PICTURES: Partial<Record<CardId, string>> = {
  healingPotion: healingArt, antidote: antidoteArt, rushPotion: tonicArt,
  swiftTonic: tonicArt, forcePush: pushArt,
  thawingSalve: thawingSalveArt,
  witherTheRoots: witherTheRootsArt,
  wardbreaker: wardbreakerArt,
  siegeHook: siegeHookArt,
  skyAnchor: skyAnchorArt,
  cinderWard: cinderWardArt,
  starLance: starLanceArt,
  crownOfCinders: crownOfCindersArt,
  sunderingBlow: sunderingBlowArt,
};
/** Keep the icon in the existing artwork corner; inspecting it never plays the card. */
const DecksetCornerIcon = ({ badge, icon }: { badge: CardDecksetBadge; icon: string }) => (
  <Tooltip opensOn="hover-or-tap" triggerClassName="card-deckset-icon"
    content={{ title: badge.name, description: badge.blurb }}>
    <img src={icon} alt="" draggable={false} />
  </Tooltip>
);

const DECKSET_PICTURES = import.meta.glob<string>('../../assets/table/decksets/*.webp', {
  eager: true, query: '?url', import: 'default',
});
const decksetPictureOf = (id: CardId) => {
  const stem = id.replace(/[A-Z]/g, char => '-' + char.toLowerCase());
  return DECKSET_PICTURES['../../assets/table/decksets/' + stem + '.webp'];
};

// --- INDIVIDUAL ILLUSTRATIONS ---
const ILLUSTRATIONS = import.meta.glob<string>('../../assets/table/illustrations/*.webp', {
  eager: true, query: '?url', import: 'default',
});

// Standard card paintings replace the earlier generic and icon-only faces.
const STANDARD_CARD_PAINTINGS = new Set<CardId>([
  'penumbra', 'starhook', 'hoarfrostFlask', 'graveGlass', 'paperOath',
  'cinderMirror', 'objection', 'sillSpike', 'pineLoop', 'reedSickle',
  'reedWick', 'thornHusk', 'clayShell', 'glasswingFlask', 'roostTongs',
  'whiteEmberFlask', 'offcutBandage', 'spareWedge', 'woundThread', 'snowSlits',
  'marshCounterdose', 'hailkeepersKnuckle', 'foldStar', 'shadeclutch', 'cinderSutures',
  'goldenApple', 'arcaneBolt', 'arrowShot', 'backhand', 'darkCloak',
  'healingPotion', 'bloodmossTonic', 'galeTonic', 'bastionDraught', 'starheartElixir',
  'mourningCurse', 'chainsOfGrief', 'firstLightSigil', 'cryobomb', 'iceBeacon',
  'iceWard', 'iceBenny', 'iceGolem', 'iceWall', 'returningEdge',
  'ebbAndFlow', 'emberCask', 'rimeGlobe', 'stormLantern', 'sootcapCenser',
  'cinderPip', 'frostBead', 'duskAmpoule',
]);

// Keep intentional starter fallbacks unless a dedicated painting exists.
const ILLUSTRATED_BASIC_CARDS = new Set<CardId>(['volley', 'arcaneBurst', 'chargingBash', 'boltShot', 'arcaneBolt', 'arrowShot', 'backhand', 'darkCloak', 'healingPotion', 'mourningCurse', 'chainsOfGrief']);
const COMPACT_PREVIEW_ILLUSTRATIONS = new Set<CardId>([
  ...STANDARD_CARD_PAINTINGS, ...ILLUSTRATED_BASIC_CARDS, 'recoilCut', 'feintAndSlip', 'rimeRam', 'rimeFamiliar',
  'wintersGrasp', 'avalancheBell', 'fallenDown', 'repellingShot', 'arrowRain', 'curaga',
  'protectionBarrier', 'sunderingBlow',
]);

/** Unfinished cards fall back to their current art, including older Basic starters. */
const illustrationOf = (id: CardId): string | undefined => {
  if (getCard(id).rarity === 'basic' && !ILLUSTRATED_BASIC_CARDS.has(id)) return undefined;
  const stem = id === 'bloodTithe' ? 'cursed-doll' : id === 'winterTithe' ? 'panic'
    : id.replace(/[A-Z]/g, (char) => '-' + char.toLowerCase());
  const replacement = id === 'tyrantsStance' ? 'tyrants-draught' : id === 'sinWrathEpic' ? 'old-wrath-red-verdict'
    : id === 'sinWrathLegendary' ? 'old-wrath-ruin-unbound'
    : id === 'protectionBarrier' ? 'protection-barrier-v2' : undefined;
  const picture = (key: string) => ILLUSTRATIONS['../../assets/table/illustrations/card-illustration-' + key + '.webp'];
  return (replacement ? picture(replacement) : undefined) ?? picture(stem) ?? (id === 'goldenApple' ? goldenAppleArt : undefined);
};

const APPROVED_ITEM_ILLUSTRATIONS = new Set<CardId>([
  'sinGreedEpic', 'sinGreedLegendary', 'sinSlothEpic', 'sinSlothLegendary', 'sinGluttonyEpic', 'sinGluttonyLegendary',
  'purge', 'seethe', 'bloodPact', 'tyrantsStance', 'antidote', 'ascendance', 'clearMind',
  'crosswindStep', 'explodingBarrel', 'steadyHand', 'swiftTonic', 'vengeance',
]);

const TYPE_PICTURES: Readonly<Partial<Record<keyof typeof CARD_LOOK, string>>> = {
  imbue: imbueArt, defend: defendArt, movement: strideArt, curse: curseArt,
  buff: buffArt, magic: pushArt, melee: meleeArt, range: rangeArt,
};

/** The same artwork used on the playable card, without its interactive frame. */
export const CardArtwork = ({ cardId, size = 'offer', showGlyph = true, deckset }: {
  cardId: CardId; size?: CardSize; showGlyph?: boolean; deckset?: CardDecksetBadge | undefined;
}) => {
  const card = getCard(cardId);
  const decksetIcon = deckset && decksetIconOf(deckset.id);
  const look = CARD_LOOK[card.type];
  const illustration = illustrationOf(cardId);
  const itemArt = utilityItemArtOf(cardId);
  const customArt = STANDARD_CARD_PAINTINGS.has(cardId) || APPROVED_ITEM_ILLUSTRATIONS.has(cardId) ? illustration ?? itemArt : itemArt ?? illustration;
  const picture = customArt ?? decksetPictureOf(cardId) ?? CARD_PICTURES[cardId] ?? TYPE_PICTURES[card.type];
  const previewPicture = picture && illustration === picture && COMPACT_PREVIEW_ILLUSTRATIONS.has(cardId)
    ? placeholderFor(picture)?.src : undefined;
  return <ArtWindow
    glyph={(card.edge && EDGE_ART[card.edge]) ?? look.glyph}
    glowVar={look.glowVar}
    look={SIZE_LOOK[size]}
    picture={picture}
    previewPicture={previewPicture}
    artMotion={picture ? legendaryMotionOf(cardId, card) : undefined}
    artFocus={picture && card.rarity === 'legendary' ? legendaryCardArtFocus(cardId) : undefined}
    blueArt={cardId === 'foldingGuard'}
    appleFraming={cardId === 'goldenApple' && illustration === goldenAppleArt ? 'golden' : cardId === 'enchantedGoldenApple' ? 'enchanted' : undefined}
    showGlyph={showGlyph}
    icon={showGlyph && deckset && decksetIcon ? <DecksetCornerIcon badge={deckset} icon={decksetIcon} /> : undefined}
  />;
};

/**
 * The ribbon under the rules: its type, after an icon for a Magic
 * card's element or a Melee card's edge (Sharp or Blunt).
 */
const TypeRibbon = ({
  plateId,
  element,
  look,
}: {
  plateId: CardPlateId;
  element: MagicElement | undefined;
  look: SizeLook;
}) => {
  const typeName = cardPlateLabelOf(plateId);
  const edge = plateId === 'sharp' || plateId === 'blunt' ? plateId : undefined;
  const projectile = plateId === 'arrow' || plateId === 'bolt' || plateId === 'other' ? plateId : undefined;
  const iconLook = element
    ? ELEMENT_LOOK[element]
    : edge
      ? EDGE_LOOK[edge]
      : projectile
        ? { glyph: (projectile === 'bolt' ? 'targeting' : 'arrowhead') as GlyphName, toneClass: '' }
        : null;
  return (
    <span
      className={`card-type-plaque absolute bottom-px left-1/2 flex -translate-x-1/2 items-center justify-center whitespace-nowrap font-bold uppercase leading-none ${look.ribbon}`}
    >
      {iconLook && (
        <Glyph
          name={iconLook.glyph}
          className={`${look.ribbonIcon} ${iconLook.toneClass}${element ? ' card-magic-icon' : edge === 'sharp' ? ' card-sharp-icon' : ''}`}
        />
      )}
      {/* TYPE PLATE TOOLTIP: hover (tap on touch) explains the type in its class's terms. */}
      <Tooltip content={{ title: typeName, description: CARD_PLATE_DESCRIPTION[plateId] }} isInline>{typeName}</Tooltip>
    </span>
  );
};

/** Centres the rarity gem just above the name banner, on the art. */
const GEM_PLACEMENT = 'absolute bottom-[calc(100%_+_2px)] left-1/2 z-10 -translate-x-1/2';

/** The name banner anchors the rarity gem on the art side. */
const NameBanner = ({
  name,
  frameClass,
  gemClass,
  rarity,
  look,
}: {
  name: ReactNode;
  frameClass: string;
  gemClass: string | null;
  rarity?: CardRarity;
  look: SizeLook;
}) => (
  <span
    className={`card-banner relative -mx-[3px] shrink-0 ${frameClass} font-display font-black uppercase leading-none tracking-tight text-ink [text-shadow:0_1px_1px_rgb(0_0_0/0.8)] ${look.name}`}
  >
    <span className="card-banner-label" data-name-gradient={rarity !== undefined && rarity !== 'basic' && rarity !== 'common' || undefined}
      data-name-shimmer={rarity === 'legendary' || undefined}
      style={rarity ? { color: rarityNameColor(rarity) } : undefined}>{name}</span>
    {gemClass && (rarity ? (
      // RARITY GEM TOOLTIP: hover (long press on touch) names the rarity, then a flavour line.
      <Tooltip content={cardRarityTooltipOf(rarity)} triggerClassName={`${GEM_PLACEMENT} ${look.gem}`}>
        <RarityGem gemClass={gemClass} className="absolute inset-0" />
      </Tooltip>
    ) : <RarityGem gemClass={gemClass} className={`${GEM_PLACEMENT} ${look.gem}`} />)}
  </span>
);

// --- COMPONENT ---
/** A formation move occupies a temporary hand slot and spends its live movement cost. */
/** The movement a card makes (Charge or Backstep), so the table can preview its direction on hover. */
const cardMoveOf = (card: { effects: readonly { kind: string }[]; keywords: readonly string[] }): MovementId | undefined => {
  const effectMove = card.effects.find(effect => effect.kind === 'charge' || effect.kind === 'backStep')?.kind as MovementId | undefined;
  // Charging Slash and friends Charge through their keyword rather than an effect.
  return effectMove ?? (card.keywords.includes('charge') ? 'charge' : undefined);
};

export const MovementCard = ({ move, cost, usesRush = false, disabled, blockReason, onPlay }: {
  move: MovementId;
  cost: number;
  usesRush?: boolean;
  disabled: boolean;
  blockReason: string | null;
  onPlay: () => void;
}) => {
  const look = SIZE_LOOK.fan;
  const frame = CARD_LOOK.movement;
  const action = MOVEMENT_LOOK[move];
  const baseCost = MOVEMENTS[move].baseCost;
  const rules = move === 'backStep' ? ['Back 1'] : ['Forward 1', 'Momentum'];
  return (
    <button type="button" data-card-type="movement" data-card-size="fan" data-move={move}
      disabled={disabled} title={blockReason ?? undefined} onClick={onPlay}
      className={`${FACE_CLASS} ${look.box} ${frame.frameClass}`}>
      <EnergyCost cost={cost} base={baseCost} orbClass={look.orb} usesRush={usesRush} />
      <ArtWindow glyph={action.glyph} glowVar={frame.glowVar} look={look}
        icon={<MovementDirection move={move} />} />
      <NameBanner name={<Tooltip isInline content={{ title: action.label, description: blockReason ?? action.description, ...(blockReason ? { body: blockReason } : {}) }}>{action.label}</Tooltip>} frameClass={frame.frameClass} gemClass={null} look={look} />
      <span className={`card-rules flex w-full min-h-0 flex-1 flex-col justify-center rounded-b-sm bg-parchment text-on-parchment ${look.rules}`}>
        {blockReason ? <span className="card-rule-text text-center whitespace-normal">{blockReason}</span>
          : rules.map(line => <RulesLine key={line} text={line} printed={line} />)}
      </span>
      <TypeRibbon plateId="movement" element={undefined} look={look} />
    </button>
  );
};

/** Use the same down arrow as the Backstep keyword. */
const MovementDirection = ({ move }: { move: MovementId }) => (
  <span className="movement-direction" data-direction={move === 'backStep' ? 'down' : 'up'} aria-hidden="true">
    {move === 'backStep' ? <Glyph name="backstepDown" /> : <svg viewBox="0 0 24 24">
      <path d="M12 2 2 12h5v9h10v-9h5Z" />
    </svg>}
  </span>
);

/** Keep the gold orb and show why a movement costs less or more. */
export const EnergyCost = ({ cost, base, orbClass, usesRush = false, inline = false }: { cost: number; base: number; orbClass: string; usesRush?: boolean; inline?: boolean }) => (
  <span data-card-energy="" data-cost-increased={cost > base || undefined} data-rush-discount={usesRush || undefined}
    aria-label={`${cost} energy${usesRush ? ', discounted by Rush' : cost > base ? ', increased cost' : cost < base ? ', discounted cost' : ''}`}
    className={`${inline ? 'relative shrink-0' : 'absolute z-10'} flex ${orbClass} items-center justify-center font-display font-black`}>
    <span className="num-center">{cost}</span>
    {usesRush && <Glyph name="heartbeat" className="card-rush-discount" aria-hidden="true" />}
  </span>
);

/** Keep secondary keywords together on faces with multiple modifier rows. */
const groupRulesOf = (def: ReturnType<typeof getCard>) => def.backlineOnly ||
  def.effects.some(effect => effect.kind === 'strained' && !!effect.turns);

/** Give paired keywords their own rows so both glyphs stay in the left column. */
const cardRuleRows = (lines: readonly string[], groupKeywords = false): string[] => lines.flatMap(line => {
  const condition = line.match(/^(Momentum|Strained(?: \d+)?): (.+)$/);
  if (condition) return [condition[1] + ':', '& ' + condition[2]];
  if (groupKeywords || /^Energy \d+, Draw \d+$/.test(line)) return [line];
  const parts = line.split(/, | \u00b7 /);
  return parts.length > 1 && parts.slice(1).every(part => isCompactRule(part))
    ? parts : [line];
});

/** Match the printed lines even when Volley adds a Hit line to a one-hit card. */
const printedRulesFor = (printed: readonly string[], live: readonly string[]): string[] => {
  let offset = 0;
  return live.map((line, index) => {
    const base = printed[index - offset];
    if (line.startsWith('Hit ') && !base?.startsWith('Hit ')) {
      offset += 1;
      return line.replace(/^Hit \d+/, 'Hit 1');
    }
    return base ?? line;
  });
};

/** Renders a tappable card. */
export const CardView = ({
  cardId,
  killsThisTurn = 0,
  killsThisFight,
  paidCost,
  hideEnergy = false,
  fatigue = 0,
  followUpReady,
  attacker,
  target,
  isDisabled = false,
  disabledReason,
  isSelected = false,
  imbues = [],
  usesSpent = 0,
  repeatRemaining,
  liveX,
  isImbueTarget = false,
  isImbueAimed = false,
  isFaded = false,
  size = 'offer',
  isPreview = false,
  onClick,
  onDoubleClick,
  selected,
  label,
}: CardViewProps) => {
  const cardDef = cardForCombat(cardId, attacker?.legacyEnergyAccuracy, attacker?.legacyCardTuning, attacker?.legacyScytheEbb, attacker?.legacyAngelHeart, attacker?.legacyWhisperblade, attacker?.legacyFollowUp, attacker?.legacyBash, attacker?.legacyThinCut, attacker?.legacyRushNightshade, attacker?.legacyVeilbreaker, attacker?.legacyRuinShelter);
  const catalogDisabled = isCardDisabled(cardId, attacker?.legacyStoryPolish);
  const typeLook = CARD_LOOK[cardDef.type];
  const deckset = cardDecksetBadgeOf(cardId);
  // Compare against the same permanent progression, without active combat effects.
  const baseline = attacker && {
    ...createCombatant(attacker.hp, attacker.maxHp),
    ...(attacker.traits && { traits: attacker.traits }),
    ...(attacker.traitNodes && { traitNodes: attacker.traitNodes }),
    ...(attacker.skillPicks && { skillPicks: attacker.skillPicks }),
    ...(attacker.balancedTraitBoard && { balancedTraitBoard: attacker.balancedTraitBoard }),
    ...(attacker.legacyTraitLayout && { legacyTraitLayout: attacker.legacyTraitLayout }),
    ...(attacker.legacyEnergyAccuracy && { legacyEnergyAccuracy: attacker.legacyEnergyAccuracy }),
    ...(attacker.legacyElementalScaling && { legacyElementalScaling: attacker.legacyElementalScaling }),
    ...(attacker.legacyIceSummonDurability && { legacyIceSummonDurability: attacker.legacyIceSummonDurability }),
    ...(attacker.legacyIceSummonScaling && { legacyIceSummonScaling: attacker.legacyIceSummonScaling }),
    ...(attacker.legacyFrostSummons && { legacyFrostSummons: attacker.legacyFrostSummons }),
  };
  const compactModifiers = cardDef.effects.some(effect => effect.kind === 'strained' && !!effect.turns);
  const protection = cardDef.effects.find(effect => effect.kind === 'protect');
  const rules = cardRuleRows(cardTargetRows(describeCard(cardId, attacker, target, usesSpent, imbues, repeatRemaining, liveX), cardDef), groupRulesOf(cardDef));
  const printedLines = printedRulesFor(cardRuleRows(cardTargetRows(describeCard(cardId, baseline), cardDef), groupRulesOf(cardDef)), rules);
  const useInfo = describeCardUse(cardId, usesSpent, attacker);
  const summonInfo = describeCardSummon(cardDef, attacker);
  const damagePenalties = describeCardDamagePenalties(cardId, attacker, target, imbues);
  const look = SIZE_LOOK[size];
  const glow = glowOf(typeLook.glowVar, isImbueTarget);
  const Surface = isPreview ? 'div' : 'button';
  return (
    <TooltipKeyboardAccess.Provider value={isPreview}>
    <Surface
      {...(!isPreview ? { type: 'button', onClick, onDoubleClick, disabled: isDisabled, 'aria-pressed': selected ?? (isSelected || undefined) } : {})}
      aria-label={catalogDisabled ? (label ?? cardDef.name) + ', disabled' : label}
      aria-description={deckset ? deckset.name + ': ' + deckset.blurb : undefined}
      data-card-deckset={deckset?.id}
      data-card-disabled={catalogDisabled || undefined}
      data-card-highlighted={(isSelected || selected) || undefined}
      data-card-type={cardDef.type}
      data-card-id={cardId}
      data-move={cardMoveOf(cardDef)}
      data-card-rarity={cardDef.rarity}
      data-dense-rules={rules.length > 3 || undefined}
      data-dense-target-rules={(cardDef.laneSplitPull || rules.length >= 6 && rules.some(isCardTargetDetail)) ? (rules.length >= 7 ? 'extra' : 'dense') : undefined}
      data-card-size={size}
      data-compact-modifiers={compactModifiers || undefined}
      data-timed-protection={!!protection?.turns || undefined}
      data-timed-dense={!!cardDef.waitTurns && !!cardDef.lastingTurns && rules.length >= 5 || undefined}
      data-charge-combo={(cardDef.backlineOnly || cardId === 'nightshadeDance') && rules.length >= 5 ? (rules.length >= 6 ? 'tight' : 'packed') : undefined}
      title={catalogDisabled ? 'Disabled' : disabledReason}
      className={`${FACE_CLASS} ${look.box} ${typeLook.frameClass} disabled:opacity-40 disabled:saturate-50 ${placeEffectOf(cardDef) ? 'disabled:grayscale' : ''} animate-rise ${isFaded ? 'opacity-40 saturate-50' : ''}`}
      style={{ '--card-base-shadow': `${glow}, 0 6px 10px rgb(0 0 0 / 0.5)` } as CSSProperties}
    >
      {!hideEnergy && <EnergyCost cost={paidCost ?? imbuedEnergyCost(cardCost(cardId, killsThisTurn, followUpReady, attacker?.legacyCombatSkills,
        cardId === 'reaversGrip' && !attacker?.legacyRushNightshade ? killsThisFight : undefined), imbues) + fatigue}
        base={cardDef.cost} orbClass={look.orb} />}
      <CardArtwork cardId={cardId} size={size} deckset={deckset} />
      {catalogDisabled && <CardDisabledIcon className="card-disabled-icon" aria-hidden="true" /> }
      {isImbueAimed && (
        <span
          aria-hidden
          className="imbue-aim-pulse pointer-events-none absolute inset-0 rounded-lg"
        />
      )}
      <CardBadges badges={cardBadgesOf(cardId, imbues, attacker)} slots={imbueLimitFor(cardId)} size={size} />
      <NameBanner
        name={cardDef.name}
        frameClass={typeLook.frameClass}
        gemClass={RARITY_GEM[cardDef.rarity]}
        rarity={cardDef.rarity}
        look={look}
      />
      <FittedRules fitKey={rules.join('|')}
        className={`card-rules flex w-full min-h-0 flex-1 flex-col justify-center rounded-b-sm bg-parchment text-on-parchment ${look.rules}`}
      >
        {rules.map(
          (line, index) => (
            <RulesLine
              key={line + ':' + index}
              text={line}
              printed={printedLines[index] ?? line}
              useInfo={useInfo}
              summonInfo={summonInfo}
              damagePenalties={damagePenalties}
              card={cardDef}
              legacyPerHitBleed={attacker?.legacyPerHitBleed}
              stackedTurns={(protection?.turns ?? STACKING_BUFF_TURNS) + stackedBuffTurnsOf(attacker?.skillPicks)}
            />
          )
        )}
      </FittedRules>
      <TypeRibbon plateId={cardPlateIdOf(cardDef)} element={cardDef.element} look={look} />
      {/* LEGENDARY SHEEN: a soft light sweep across the card while hovered (cardFace.css). */}
      {cardDef.rarity === 'legendary' && <span className="card-legendary-sheen" aria-hidden="true" />}
    </Surface>
    </TooltipKeyboardAccess.Provider>
  );
};
