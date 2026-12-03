// Shared across Story choices, event results, and playable Dev event screens.
const EVENT_KEYWORDS = /\b(max HP|HP|Heal(?:s|ing|ed)?|Guard|Energy|Gold|Coins?|Burn|Frost|Shock|Bleed|Poison|Hex|Pin|Magic|Imbues?|Protection|Might|Cleanse|Dispel|Disrupt|Fatigue|Movement|Damage|Events?|Ambush(?:es)?|Curios?|Legendary|Epic|Rare|Uncommon|Common|Curses?|Judgements?|Artifacts?|Utility|World Items?|Draw|Rerolls?|Knockback|Charge|Momentum|Rampage|Destroy|Rush|Opening|Lasting|Accuracy)\b/gi;
const HP_ACTIONS = /\b(heals?|healing|healed|restores?|recover(?:s|ed)?|regain(?:s|ed)?|gain(?:s|ed)?|loses?|lost|spend(?:s|ing)?|spent|pay(?:s|ing)?|paid|cost(?:s)?|damage)\b/gi;
const HEAL_ACTIONS = /^(?:heal|restore|recover|gain|regain)/i;
const NEUTRAL = /^(?:events?|ambush(?:es)?|curios?|common)$/;
const STATUS_COLORS: Readonly<Record<string, string>> = {
  damage: 'hp', gold: 'energy', coin: 'energy', coins: 'energy', protection: 'guard',
  might: 'buff', imbues: 'imbue', curses: 'curse', judgements: 'judgement',
};

export type EventRuleToken = { text: string; tone?: string };

/** Give HP the nearest mechanical context, so a line can show a red cost and green healing. */
function eventKeywordTone(word: string, before: string) {
  const key = word.toLowerCase();
  if (/hp$/.test(key)) {
    const clause = before.split(/[.!?;\n]/).at(-1) ?? '';
    const action = Array.from(clause.matchAll(HP_ACTIONS)).at(-1)?.[0];
    return action && HEAL_ACTIONS.test(action) ? 'heal' : 'hp';
  }
  if (key.startsWith('heal')) return 'heal';
  if (NEUTRAL.test(key)) return 'neutral';
  return STATUS_COLORS[key] ?? key;
}

/** Preserve punctuation and case; only recognized gameplay words receive formatting. */
export function eventRuleTokens(text: string): EventRuleToken[] {
  const tokens: EventRuleToken[] = [];
  let cursor = 0;
  for (const match of text.matchAll(EVENT_KEYWORDS)) {
    const index = match.index;
    if (index > cursor) tokens.push({ text: text.slice(cursor, index) });
    tokens.push({ text: match[0], tone: eventKeywordTone(match[0], text.slice(0, index)) });
    cursor = index + match[0].length;
  }
  if (cursor < text.length) tokens.push({ text: text.slice(cursor) });
  return tokens;
}
