import { bossBoonNeedsTarget, bossEquipmentOf, type BossEquipment } from './bossEquipment.ts';
import type { CardDef, CombatState, HeroUnit, StatusId } from './types.ts';

const landedOn = (before: HeroUnit, next: HeroUnit) =>
  next.hp < before.hp || next.guard < before.guard || next.damageTaken > before.damageTaken;

/** Use actual results so a miss, empty field, or failed summon cannot spend the proc. */
export function bossCardProcs(before: CombatState, after: CombatState, card: CardDef, picks: readonly number[], waitRelease: boolean) {
  const equipment = after.player.equipment;
  if (!equipment || after.player.hp <= 0) return { state: after, procs: [] };
  const items = [...new Set([...equipment.rings, equipment.amulet])]
    .flatMap(id => { const item = id?.startsWith('vr-boss-') ? bossEquipmentOf(id) : undefined; return item ? [item] : []; });
  if (!items.length) return { state: after, procs: [] };
  const turn = after.turn;
  const counters = { ...after.equipmentCounters };
  const has = (kind: CardDef['effects'][number]['kind']) => card.effects.some(effect => effect.kind === kind);
  const damage = has('damage') || has('reap');
  const landed = after.heroes.filter(unit => {
    const old = before.heroes.find(target => target.uid === unit.uid);
    return old !== undefined && landedOn(old, unit);
  });
  const aimed = after.heroes.filter(unit => picks.includes(unit.uid));
  const primary = (pool: readonly HeroUnit[]) => pool.find(unit => unit.uid === picks[0] && unit.hp > 0) ?? pool.find(unit => unit.hp > 0);
  const affected = (status: StatusId) => after.heroes.filter(unit => unit.statuses[status] > (before.heroes.find(old => old.uid === unit.uid)?.statuses[status] ?? 0));
  const element = (status: 'burn' | 'frost' | 'shock') => primary([...affected(status), ...landed]);
  const multi = card.effects.some(effect => effect.kind === 'damage' && effect.hits > 1);
  if (items.some(item => item.trigger === 'trinity') && ['melee','range','magic'].includes(card.type)) counters['boss:' + card.type] = turn;
  const procs: { item: BossEquipment; uid?: number }[] = [];
  for (const item of items) {
    const spent = item.trade?.[0] === 'once' ? -1 : turn;
    if (counters[item.id] === spent) continue;
    let foe: HeroUnit | undefined;
    let eligible: boolean;
    switch (item.trigger) {
      case 'multi': case 'multiMagic': eligible = landed.length > 0 && multi && (item.trigger === 'multi' || card.type === 'magic'); foe = primary(landed); break;
      case 'range': eligible = card.type === 'range' && damage && landed.length > 0; foe = primary(landed); break;
      case 'sharp': eligible = card.type === 'melee' && card.edge === 'sharp' && damage && landed.length > 0; foe = primary(landed); break;
      case 'guard': eligible = has('guard') && after.player.guard > before.player.guard; break;
      case 'heal': eligible = has('heal'); break;
      case 'knockback': eligible = card.effects.some(effect => effect.kind === 'push' && !effect.noImpactDamage) && landed.length > 0; foe = primary(landed); break;
      case 'wait': eligible = waitRelease; break;
      case 'hex': foe = primary([...affected('hex'), ...aimed].filter(unit => unit.statuses.hex > 0)); eligible = !!foe; break;
      case 'poison': foe = primary([...affected('poison'), ...aimed].filter(unit => unit.statuses.poison > 0)); eligible = !!foe; break;
      case 'bleed': foe = primary(affected('bleed')); eligible = has('bleed') && !!foe; break;
      case 'summon': eligible = has('place') && (after.fieldObjects ?? []).some(object => !object.kind.endsWith('Trap') && !(before.fieldObjects ?? []).some(old => old.uid === object.uid)); break;
      case 'charge': eligible = (has('charge') || card.keywords.includes('charge')) && damage && landed.length > 0; break;
      case 'fire': foe = element('burn'); eligible = (has('burn') || card.element === 'fire') && (!!foe || landed.length > 0); break;
      case 'frost': foe = element('frost'); eligible = (has('frost') || card.element === 'ice') && (!!foe || landed.length > 0); break;
      case 'shock': foe = element('shock'); eligible = (has('shock') || card.element === 'lightning') && (!!foe || landed.length > 0); break;
      case 'trinity': eligible = ['melee','range','magic'].every(type => counters['boss:' + type] === turn); break;
      case 'protection': eligible = has('protect') && after.player.statuses.protection > before.player.statuses.protection; break;
      case 'kill': eligible = after.slain > before.slain || after.heroes.some(unit => unit.hp <= 0 && before.heroes.some(old => old.uid === unit.uid && old.hp > 0)); break;
    }
    if (!eligible || (bossBoonNeedsTarget(item.boon) && !foe)) continue;
    procs.push({ item, ...(foe && { uid: foe.uid }) });
  }
  return { state: { ...after, equipmentCounters: counters }, procs };
}
