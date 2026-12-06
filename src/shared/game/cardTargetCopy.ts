import type { CardDef } from './types.ts';

const INDENT = '↳ ';
const TARGET_LABELS = new Map([
  ['Frontline', 'Frontline Units'], ['All Frontline', 'All Frontline Units'],
  ['Midline', 'Midline Units'], ['Backline', 'Backline Units'],
  ['Aloft', 'Aloft Units'], ['Backline, Aloft', 'Backline or Aloft Units'],
  ['ALL units', 'All Units'], ['All units', 'All Units'],
  ['Randomly', 'Randomly'], ['All Randomly', 'All Randomly'],
]);

export const isCardTargetDetail = (line: string): boolean => line.startsWith(INDENT);
export const cardTargetDetailLabel = (line: string): string => line.slice(INDENT.length);

export function cardTargetDetailTerm(label: string): string {
  if (label === 'All Units') return 'ALL units';
  if (label === 'Backline or Aloft Units') return 'Backline, Aloft';
  return label.replace(/ Units$/, '');
}

const TARGET_COUNT = /^Target \d+$/;
const ATTACK_LINE = /^(?:& )?(?:Damage\b|.+\bdmg\b)/i;
const HOSTILE_LINE = /^(?:& )?(?:Damage|Poison|Bleed|Burn|Frost|Shock|Hex|Vex|Weaken|Knockback|Push|Pull|Pin|Malaise|Dispel|Disrupt|Shuffle|Reap)\b/i;

/** Present the same targeting rules beneath the action they describe, not as footnotes. */
export function cardTargetRows(lines: readonly string[], card: CardDef): string[] {
  const rows: string[] = [];
  const groups: { term: string; at?: number }[] = [];
  let targetRow: number | undefined;
  for (const line of lines) {
    if (TARGET_COUNT.test(line)) {
      targetRow = rows.push(line) - 1;
      continue;
    }
    if (TARGET_LABELS.has(line)) {
      const qualifier = line === 'Randomly' || line === 'All Randomly' || line === 'Backline' ||
        line === 'Aloft' || line === 'Backline, Aloft';
      groups.push({ term: line, ...(qualifier && targetRow !== undefined && { at: targetRow }) });
      continue;
    }
    const inline = line.match(/^(.*?)\s+(to Frontline|to every unit|Randomly)$/);
    const all = /^(\S+) ALL (\d.*)$/.exec(line);
    if (all) {
      rows.push(all[1] + ' ' + all[2]);
      groups.push({ term: 'ALL units', at: rows.length - 1 });
    } else if (inline) {
      rows.push(inline[1]!);
      if (TARGET_COUNT.test(inline[1]!)) targetRow = rows.length - 1;
      const term = inline[2] === 'to Frontline' ? 'Frontline' : inline[2] === 'to every unit' ? 'ALL units' : 'Randomly';
      groups.push({ term, ...(!/^Hit \d+/.test(inline[1]!) && { at: rows.length - 1 }) });
    } else rows.push(line);
  }
  const restriction = card.frontlineOnly ? 'Frontline' : card.targetsAloft ? (card.backlineOnly ? 'Backline, Aloft' : 'Aloft') : card.backlineOnly ? 'Backline' : undefined;
  if (restriction && !groups.some(group => group.term === restriction)) groups.push({ term: restriction, ...(targetRow !== undefined && { at: targetRow }) });
  const byRow = new Map<number, Set<string>>();
  const effectAt = (kind: string | undefined) =>
    kind ? rows.findIndex(line => line.toLowerCase().startsWith(kind.toLowerCase() + ' ')) : -1;
  const attack = rows.findIndex(line => ATTACK_LINE.test(line));
  const hostile = rows.findIndex(line => HOSTILE_LINE.test(line));
  const randomEffect = card.effects.find(effect => 'target' in effect && effect.target === 'random')?.kind;
  const allEffect = card.effects.some(effect => effect.kind === 'damage' && effect.target === 'all') ? 'damage'
    : card.effects.find(effect => 'target' in effect && effect.target === 'all')?.kind;
  const groupStrikes = card.effects.filter(effect => effect.kind === 'damage' && effect.target === 'all').length;
  for (const { term, at } of groups) {
    const allAt = effectAt(allEffect);
    const allAnchor = allEffect === 'damage' && allAt >= 0 && /^Hit \d+$/.test(rows[allAt + 1] ?? '') ? allAt + 1 : allAt;
    const preferred = at ?? (term === 'Randomly' ? effectAt(randomEffect) : term === 'ALL units' ? allAnchor : -1);
    const index = preferred >= 0 ? preferred : attack >= 0 ? attack : hostile >= 0 ? hostile : Math.max(0, rows.length - 1);
    // A card that strikes the group more than once (Leap Slam) names the target under every strike.
    const repeated = preferred < 0 && attack >= 0 && groupStrikes > 1
      ? rows.flatMap((line, at) => ATTACK_LINE.test(line) ? [at] : []) : [index];
    for (const at of repeated) {
      const attached = byRow.get(at) ?? new Set<string>();
      attached.add(INDENT + (TARGET_LABELS.get(term) ?? term));
      byRow.set(at, attached);
    }
  }
  return rows.length ? rows.flatMap((line, index) => [line, ...(byRow.get(index) ?? [])]) : [...(byRow.get(0) ?? [])];
}
