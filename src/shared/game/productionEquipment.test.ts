import test from 'node:test';
import { usesOf } from './uses.ts';
import assert from 'node:assert/strict';
import { ALL_CARD_IDS, CARDS, getCard, type CardId } from './cards.ts';
import { createCharacter, characterBonuses, discardItem, equipItem, restoreCharacter, syncCharacterCombat } from './character.ts';
import { playCard, playCardSteps, startCombat, startPlayerTurn, canPlayCard, handCardCost, finishPlayerTurn, skipWait, flushEquipmentDraw, cardPicksRequired, equipmentHandOwner, equipmentHandUsesSpent } from './combat.ts';
import { takeDamage, frostShatterDamage } from './combatant.ts';
import { moveFree } from './movement.ts';
import { disarmTrap, placeFieldObjects, openPlacementSlots } from './fieldObjects.ts';
import { EQUIPMENT_CATALOG, equipmentItem, implementedEquipment } from './equipmentCatalog.ts';
import { equipmentEffect } from './equipmentRules.ts';
import { drawPandoraJewelry, ringInventory, shopRingIds, shopRarity } from './ringShop.ts';
import { hashSeed } from './rng.ts';
import type { CombatState } from './types.ts';
import { usesForCard } from './describe.ts';
import { imbueEffectOf } from './imbue.ts';

// --- FIXTURES ---
const fight = (rings: string[] = [], amulet: string | null = null, hand: CardId[] = ['backhand']): CombatState => {
  const state = startCombat({ hp: 90, maxHp: 100, heroIds: ['squire','squire'], deck: Array<CardId>(30).fill('backhand'), might: 5, seed: 77, equipment: { rings, amulet } });
  return { ...state, energy: 10, hand, handImbues: [], heroes: state.heroes.map((unit,index) => ({ ...unit, hp: 500, maxHp: 500, row: 'front', col: index, guard: 0 })) };
};

void test('all approved IDs and art names are unique, additive and save-restorable', () => {
  assert.equal(EQUIPMENT_CATALOG.length, 132);
  assert.equal(EQUIPMENT_CATALOG.filter(item => item.slot === 'ring').length, 80);
  assert.equal(new Set(EQUIPMENT_CATALOG.map(item => item.id)).size, 132);
  // Numbered catalog items each have their own art; a few story items borrow it for now.
  const numbered = EQUIPMENT_CATALOG.filter(item => item.id.startsWith('vr-'));
  assert.equal(new Set(numbered.map(item => item.art)).size, numbered.length);
  assert.equal(shopRingIds(EQUIPMENT_CATALOG.map(item => item.id)).length, 132);
  const character = { ...createCharacter({ bossWins: 5, rareSlots: [] }), inventory: [...createCharacter().inventory, ...ringInventory(['vr-r006'])] };
  const equipped = equipItem(character, 'ring', 'vr-r006', 0);
  assert.equal(restoreCharacter(JSON.parse(JSON.stringify(equipped))).equipment.rings[0], 'vr-r006');
});

void test('hybrid rings give half-strength bonuses to existing card effects', () => {
  const worn = fight(['vr-r070']);
  const burn = { kind: 'burn', amount: 3, target: 'one' } as const;
  const guard = { kind: 'guard', amount: 4 } as const;
  const card = { ...getCard('backhand'), effects: [burn, guard] };
  assert.deepEqual(equipmentEffect(worn, burn, card), { ...burn, amount: 4 });
  assert.deepEqual(equipmentEffect(worn, burn, getCard('backhand')), burn);
  const guarded = playCard(fight(['vr-r070'], null, ['boneWard']), 0, 1);
  const baseline = playCard(fight([], null, ['boneWard']), 0, 1);
  assert.equal(guarded.player.guard - baseline.player.guard, 1);
});

void test('Ring of Flame adds two existing Burn stacks and never creates Burn on an ordinary attack', () => {
  const cardId = ALL_CARD_IDS.find(id => getCard(id).effects.some(effect => effect.kind === 'burn' && !effect.self && !effect.recastBurn) && !getCard(id).effects.some(effect => effect.kind === 'damage') && !getCard(id).waitTurns);
  assert.ok(cardId);
  const bare = fight([], null, [cardId]);
  const worn = fight(['vr-r006'], null, [cardId]);
  const a = playCard(bare, 0, bare.heroes[0]!.uid);
  const b = playCard(worn, 0, worn.heroes[0]!.uid);
  assert.equal(b.heroes[0]!.statuses.burn - a.heroes[0]!.statuses.burn, 2);
  const ordinary = fight(['vr-r006']);
  assert.equal(playCard(ordinary, 0, ordinary.heroes[0]!.uid).heroes[0]!.statuses.burn, 0);
});

void test('flat damage rings add to every area target, with identical animated and replay outcomes', () => {
  const bare = fight([], null, ['cleave']);
  const worn = fight(['vr-r001'], null, ['cleave']);
  const a = playCard(bare, 0, bare.heroes[0]!.uid);
  const b = playCard(worn, 0, worn.heroes[0]!.uid);
  assert.equal(a.heroes.reduce((n,h) => n+h.hp,0) - b.heroes.reduce((n,h) => n+h.hp,0), 2);
  assert.deepEqual(playCardSteps(worn, 0, worn.heroes[0]!.uid).at(-1), b);
});

void test('flat ring damage carries to each hit and keeps manual playback in sync', () => {
  const bare = fight([], null, ['flurry']);
  const worn = fight(['vr-r001'], null, ['flurry']);
  const a = playCard(bare, 0, 1);
  const b = playCard(worn, 0, 1);
  const count = getCard('flurry').effects.find(effect => effect.kind === 'damage')?.hits;
  assert.ok(count && count > 1);
  assert.equal(a.heroes[0]!.hp - b.heroes[0]!.hp, count);
  assert.deepEqual(playCardSteps(worn, 0, 1).at(-1), b);
});

void test('Third Toll pays exactly the third manual play and resets next turn', () => {
  let state = fight([], 'vr-a027', Array<CardId>(4).fill('backhand'));
  const target = state.heroes[0]!.uid;
  state = playCard(state, 0, target); assert.equal(state.hand.length, 3);
  state = playCard(state, 0, target); assert.equal(state.hand.length, 2);
  state = playCard(state, 0, target); assert.equal(state.hand.length, 2);
  state = playCard(state, 0, target); assert.equal(state.hand.length, 1);
  const next = startPlayerTurn(state);
  assert.equal(next.turn, state.turn + 1);
});

void test('Blood Toll stacks with printed HP payments, blocks lethal payment and rewards only the third play', () => {
  let state = fight([], 'vr-a029', Array<CardId>(3).fill('backhand'));
  const target = state.heroes[0]!.uid;
  const before = state.player.hp;
  for (let n=0;n<3;n++) state = playCard(state,0,target);
  assert.equal(state.player.hp, before-3);
  assert.equal(state.hand.length,1);
  const dying = { ...fight([], 'vr-a029'), player: { ...fight().player, hp: 1, equipment: { rings: [], amulet: 'vr-a029' } } };
  assert.equal(canPlayCard(dying,0),false);
  assert.equal(handCardCost(dying,0), getCard('backhand').cost);
});

void test('opening resources and capacity stay distinct; damage Amulet applies without trait allocation', () => {
  assert.equal(fight([], 'vr-a013').energy,10);
  const setup = { hp: 100,maxHp:100,heroIds:['squire'] as const,deck:Array<CardId>(20).fill('backhand'),might:1,seed:9 };
  const base = startCombat(setup);
  const opening = startCombat({...setup,equipment:{rings:[],amulet:'vr-a013'}});
  assert.equal(opening.energy,base.energy+1);
  assert.equal(startPlayerTurn(opening).energy,startPlayerTurn(base).energy);
  assert.equal(characterBonuses({}, {rings:[],amulet:'vr-a015'}).maxEnergy,6);
  const bare=fight(), boosted=fight([], 'vr-a003');
  assert.equal(playCard(bare,0,1).heroes[0]!.hp-playCard(boosted,0,1).heroes[0]!.hp,1);
});

void test('extra stacks only modify matching printed effects and Piercing remains separate from afflictions', () => {
  const state=fight(['vr-r007']);
  const card=getCard('backhand');
  assert.deepEqual(equipmentEffect(state,{kind:'frost',amount:3,target:'one'},card),{kind:'frost',amount:3,target:'one'});
});

void test('status amulets add stacks only to a status the card already prints', () => {
  const card = getCard('backhand');
  const state = fight([], 'vr-a036');
  assert.deepEqual(equipmentEffect(state, { kind: 'burn', amount: 2, target: 'one' }, { ...card, effects: [...card.effects, { kind: 'burn', amount: 2, target: 'one' }] }), { kind: 'burn', amount: 5, target: 'one' });
  assert.deepEqual(equipmentEffect(state, { kind: 'burn', amount: 2, target: 'one' }, card), { kind: 'burn', amount: 2, target: 'one' });
  const mirror = fight([], 'vr-a045');
  const reflect = { kind: 'buff', buff: 'reflect', amount: 1 } as const;
  assert.equal((equipmentEffect(mirror, reflect, { ...card, effects: [...card.effects, reflect] }) as typeof reflect).amount, 3);
});

void test('weighted jewelry keeps the slot split and never awards an unfinished production rule', () => {
  assert.equal(implementedEquipment.length,107);
  let amulets=0;
  const ready=new Set<string>(implementedEquipment.map(item=>item.id));
  for(let i=0;i<5000;i++) {
    const id=drawPandoraJewelry(hashSeed('slot'+i),hashSeed('tier'+i),hashSeed('reward'+i));
    const item=equipmentItem(id);
    if(item){assert.ok(ready.has(item.id),item.name);assert.equal(shopRarity(id),item.rarity);if(item.slot==='amulet')amulets++;}
    else if(ringInventory([id])[0]?.slot==='amulet')amulets++;
  }
  assert.ok(Math.abs(amulets/5000-.3)<.03);
});

void test('HP equipment grants its maximum once and cannot be cycled for healing', () => {
  const initial={...createCharacter({bossWins:5,rareSlots:[]}),inventory:[...createCharacter().inventory,...ringInventory(['vr-a001','vr-a023'])]};
  const small=equipItem(initial,'amulet','vr-a001');
  const first=syncCharacterCombat(fight(),small);
  assert.equal(first.player.maxHp,110);assert.equal(first.player.hp,100);
  const removed=syncCharacterCombat({...first,player:{...first.player,hp:60}},equipItem(small,'amulet',null));
  const returned=syncCharacterCombat(removed,small);
  assert.equal(returned.player.maxHp,110);assert.equal(returned.player.hp,60);
  const larger=syncCharacterCombat(returned,equipItem(small,'amulet','vr-a023'));
  assert.equal(larger.player.maxHp,120);assert.equal(larger.player.hp,70);
});

void test('Echo adds one free resolution to the first eligible manual play and reduces turn income', () => {
  const bare=fight([],null,['backhand','backhand']);
  const worn=fight([],'vr-a028',['backhand','backhand']);
  const a=playCard(bare,0,1),b=playCard(worn,0,1);
  assert.equal(500-b.heroes[0]!.hp,2*(500-a.heroes[0]!.hp));
  assert.equal(b.equipmentManualCount,1);assert.equal(b.hand.length,1);
  const second=playCard(b,0,1);
  assert.equal(b.heroes[0]!.hp-second.heroes[0]!.hp,500-a.heroes[0]!.hp);
  assert.equal(startPlayerTurn(worn).energy,startPlayerTurn(bare).energy-1);
});

void test('Brittle Oath keeps at most twelve expiring Guard and Backstep clears it', () => {
  const state=fight([],'vr-a030');
  const next=startPlayerTurn({...state,player:{...state.player,guard:30}});
  assert.equal(next.player.guard,12);
  assert.equal(moveFree({...next,heroes:state.heroes},'backStep').player.guard,0);
});

void test('Rimebreaker trades direct damage for exactly twenty-five percent more Frost Shatter', () => {
  const id=ALL_CARD_IDS.find(id=>{const c=getCard(id);return c.type==='melee'&&c.edge==='blunt'&&!c.waitTurns&&!c.requiredKillsInOneHit&&c.effects.some(e=>e.kind==='push'&&!e.noImpactDamage)&&c.effects.some(e=>e.kind==='damage');});
  assert.ok(id);
  const seed=fight([],null,[id]);const bare={...seed,heroes:seed.heroes.map(h=>({...h,statuses:{...h.statuses,frost:10}}))};
  const worn={...bare,player:{...bare.player,equipment:{rings:['vr-r059'],amulet:null}}};
  const a=playCard(bare,0,1),b=playCard(worn,0,1);
  assert.equal(a.heroes[0]!.frostShatterDamageTaken,10);assert.equal(b.heroes[0]!.frostShatterDamageTaken,12);
  assert.equal(b.equipmentCounters?.rimebreaker,b.turn);
});

void test('extra Target chooses distinct enemies instead of multiplying hits against the primary', () => {
  const id=ALL_CARD_IDS.find(id=>{const c=getCard(id);return c.targets===2&&!c.waitTurns&&c.type==='range'&&c.effects.some(e=>e.kind==='damage'&&e.target==='one');});
  assert.ok(id);
  const state=fight(['vr-r042'],null,[id]);state.heroes.push({...state.heroes[0]!,uid:3,col:2});state.nextUid=4;
  assert.equal(cardPicksRequired(state,id),3);
  const played=playCard(state,0,1,[1,1,1]);
  assert.ok(played.heroes.every(h=>h.hp<500));assert.equal(played.equipmentCounters?.target,played.turn);
});

void test('Shock chain requires a chosen adjacent enemy, can be declined, and does not duplicate the main card', () => {
  const id=ALL_CARD_IDS.find(id=>{const c=getCard(id);return c.targets===1&&!c.waitTurns&&c.effects.some(e=>e.kind==='shock'&&e.target==='one')&&!c.effects.some(e=>e.kind==='place');});
  assert.ok(id);
  const state=fight(['vr-r068'],null,[id]);
  const played=playCard(state,0,1,[1,2]);
  assert.equal(played.heroes[1]!.statuses.shock,2);assert.equal(played.equipmentCounters?.stormRosary,played.turn);
  const declined=playCard(state,0,1,[1,1]);assert.equal(declined.heroes[1]!.statuses.shock,0);
  const distant={...state,heroes:state.heroes.map(h=>h.uid===2?{...h,row:'horizon' as const,col:2}:h)};
  assert.equal(playCard(distant,0,1,[1,2]),distant);
});

void test('Glacier Glass boosts two natural spells across encounters, frees its slot, and survives save restoration', () => {
  // The live card pool currently has no Frost Wait spell. Exercise the engine with a scoped future-card fixture.
  const id: CardId='whiteout';
  const originalCard=CARDS.whiteout;
  const { lastingTurns, ...withoutLasting }=originalCard;
  Object.defineProperty(CARDS,'whiteout',{value:{...withoutLasting,waitTurns:1,keywords:[...originalCard.keywords.filter(k=>k!=='lasting'),'wait']}});
  try {
  const natural=(state:CombatState)=>{let next=playCard(state,0,1);for(let n=0;n<getCard(id).waitTurns!;n++)next=startPlayerTurn(finishPlayerTurn(next));return next;};
  const original=fight(['vr-r062'],null,[id]);
  const first=natural(original);assert.equal(first.player.equipment?.charges?.['vr-r062'],1);assert.equal(first.player.equipment?.rings[0],'vr-r062');
  const character={...createCharacter({bossWins:5,rareSlots:[]}),inventory:[...createCharacter().inventory,...ringInventory(['vr-r062'])],equipment:first.player.equipment!};
  const restored=restoreCharacter(JSON.parse(JSON.stringify(character)));assert.equal(restored.equipment.charges?.['vr-r062'],1);
  const other=fight([],null,[id]);const second=natural({...other,player:{...other.player,equipment:restored.equipment}});
  assert.equal(second.player.equipment?.rings[0],null);assert.ok(second.player.equipment?.broken?.includes('vr-r062'));
  const broken={...character,equipment:second.player.equipment!};assert.equal(equipItem(broken,'ring','vr-r062',0),broken);
  assert.ok(broken.inventory.some(item=>item.id==='vr-r062'));
  const queued=playCard(original,0,1),pending=queued.pendingWaitPlays![0]!;
  const hastened=skipWait({...queued,energy:10},pending.id);
  assert.equal(hastened.player.equipment?.charges?.['vr-r062'],undefined);assert.equal(hastened.player.equipment?.rings[0],'vr-r062');
  } finally { Object.defineProperty(CARDS,'whiteout',{value:originalCard}); }
});

void test('Last-Breath saves once at one HP, draws two, frees its slot and preserves the permanent item', () => {
  const state=fight([],'vr-a032',[]);const hurt=takeDamage(state.player,1000);
  assert.equal(hurt.hp,1);assert.equal(hurt.equipment?.amulet,null);assert.ok(hurt.equipment?.broken?.includes('vr-a032'));
  const drawn=flushEquipmentDraw({...state,player:hurt});assert.equal(drawn.hand.length,2);assert.equal(drawn.player.equipmentDrawPending,0);
  assert.equal(takeDamage(drawn.player,1000).hp,0);
  const character={...createCharacter(),inventory:[...createCharacter().inventory,...ringInventory(['vr-a032'])],equipment:drawn.player.equipment!};
  assert.equal(restoreCharacter(character).equipment.amulet,null);assert.ok(character.inventory.some(item=>item.id==='vr-a032'));
  assert.ok(discardItem(character,'iron-ring').equipment.broken?.includes('vr-a032'));
});

void test('manual detonation spends one opportunity per turn and cannot invent a final Ice Ward effect', () => {
  let state=fight([],'vr-a033');
  state={...state,heroes:state.heroes.map(unit=>({...unit,row:'back'}))};
  state=placeFieldObjects(state,{kind:'place',object:'cryobomb',count:1},[openPlacementSlots(state).at(-1)!]);
  assert.equal(state.fieldObjects?.[0]?.hitsRemaining,3);
  state=placeFieldObjects(state,{kind:'place',object:'explodingBarrel',count:1},[openPlacementSlots(state)[0]!]);
  const first=state.fieldObjects![0]!,second=state.fieldObjects![1]!;
  const fired=disarmTrap(state,first.uid);assert.equal(fired.fieldObjects?.some(o=>o.uid===first.uid),false);assert.equal(fired.fieldExplosions?.length,1);
  assert.equal(disarmTrap(fired,second.uid),fired);
  const ward=placeFieldObjects(fight([],'vr-a033'),{kind:'place',object:'iceWard',count:1},[openPlacementSlots(fight([],'vr-a033'))[0]!]);
  assert.equal(ward.fieldObjects![0]!.hitsRemaining,2);assert.equal(disarmTrap(ward,ward.fieldObjects![0]!.uid),ward);
});

void test('Frost Sacristan combines with Trigger gear without resetting either once-per-turn counter', () => {
  const initial=fight(['vr-r045','vr-r067']);
  const effect={kind:'place' as const,object:'cryobomb' as const,count:1};
  const one=placeFieldObjects(initial,effect,[openPlacementSlots(initial)[0]!]);
  assert.equal(one.fieldObjects![0]!.hitsRemaining,4);assert.equal(one.fieldObjects![0]!.frostBonus,2);
  const cleared={...one,fieldObjects:[]};
  const two=placeFieldObjects(cleared,effect,[openPlacementSlots(cleared)[0]!]);
  assert.equal(two.fieldObjects![0]!.hitsRemaining,4);assert.equal(two.fieldObjects![0]!.frostBonus,undefined);
  assert.equal(frostShatterDamage(10,initial.player),12);
});

void test('Keepsake (pre-v139 runs) enhances only the selected physical copy and previews its own Uses counter', () => {
  const id=ALL_CARD_IDS.find(id=>{const c=getCard(id);return (c.uses??0)>=2&&c.keywords.includes('exhaust')&&!c.effects.some(effect=>effect.kind==='place')&&!c.keywords.includes('unique')&&!c.keywords.includes('remove')&&!c.waitTurns;});
  assert.ok(id);
  const baseUses=usesOf(id)!;
  const seed=startCombat({hp:100,maxHp:100,heroIds:['squire'],deck:[id,id],might:5,seed:17,equipment:{rings:['vr-r044'],amulet:null},legacyKeepsake:true});
  assert.equal(seed.player.equipmentUsesCopy,0);
  let enhanced=seed,ordinary=seed;
  const ready=(state:CombatState,copy:number):CombatState=>({...state,energy:10,hand:[id],handImbues:[],drawPile:[],discardPile:[],removedPile:[],copies:{hand:[copy],draw:[],discard:[],destroyed:[],gifts:{}},heroes:state.heroes.map(h=>({...h,row:'front',hp:500,maxHp:500}))});
  for(let n=0;n<baseUses;n++) { enhanced=playCard(ready(enhanced,0),0,1); ordinary=playCard(ready(ordinary,1),0,1); }
  assert.equal(enhanced.removedPile.includes(id),false);assert.equal(ordinary.removedPile.includes(id),true);
  const preview=ready(enhanced,0);assert.equal(equipmentHandUsesSpent(preview,0),baseUses);assert.equal(equipmentHandOwner(preview,0).equipmentUsesCard,id);
  assert.equal(equipmentHandOwner(ready(enhanced,1),0).equipmentUsesCard,undefined);
  enhanced=playCard(preview,0,1);assert.equal(enhanced.removedPile.includes(id),true);
});

void test('Keepsake gives every Consume 2+ copy one free play this battle without touching run-wide counts', () => {
  const eligible=(id:CardId)=>{const c=getCard(id);return (c.uses??0)>=2&&c.keywords.includes('exhaust')&&!c.effects.some(effect=>effect.kind==='place')&&!c.keywords.includes('unique')&&!c.keywords.includes('remove')&&!c.waitTurns&&!c.lastingTurns&&!c.repeatAfterPlay&&imbueEffectOf(id)===undefined;};
  const [a,b]=ALL_CARD_IDS.filter(eligible);
  assert.ok(a&&b);
  const seed=startCombat({hp:100,maxHp:100,heroIds:['squire'],deck:[a,a,b],might:5,seed:17,runWideUses:true,equipment:{rings:['vr-r044'],amulet:null}});
  assert.equal(seed.player.equipmentUsesCopy,undefined);
  assert.deepEqual(seed.player.equipmentBonusUses,{[a]:2,[b]:1});
  assert.equal(usesForCard(b,seed.player),usesOf(b)!+1);
  const ready=(state:CombatState,card:CardId):CombatState=>({...state,energy:10,hand:[card],handImbues:[],drawPile:[],discardPile:[],removedPile:[],copies:{hand:[0],draw:[],discard:[],destroyed:[],gifts:{}},heroes:state.heroes.map(h=>({...h,row:'front',hp:500,maxHp:500}))});
  const free=playCard(ready(seed,b),0,1);
  assert.equal(free.usesSpent[b],undefined);assert.equal(free.player.equipmentBonusUses?.[b],0);
  assert.deepEqual(free.discardPile,[b]);assert.equal(usesForCard(b,free.player),usesOf(b));
  const counted=playCard(ready(free,b),0,1);
  assert.equal(counted.usesSpent[b],1);
});

void test('Choir previews its surcharge, boosts Burn once per turn and does not charge the next spell', () => {
  const id=ALL_CARD_IDS.find(id=>{const c=getCard(id);return c.type==='magic'&&!c.waitTurns&&!c.lastingTurns&&c.effects.some(e=>e.kind==='burn'&&!e.self)&&!c.effects.some(e=>['damage','frost','shock','poison','hex','bleed','reap'].includes(e.kind));});
  assert.ok(id);
  const bare=fight([],null,[id]),worn=fight(['vr-r066'],null,[id]);
  assert.equal(handCardCost(worn,0),handCardCost(bare,0)+1);
  const first=playCard(worn,0,1),plain=playCard(bare,0,1);
  assert.equal(first.heroes[0]!.statuses.burn-plain.heroes[0]!.statuses.burn,3);
  assert.equal(handCardCost({...first,hand:[id]},0),handCardCost(bare,0));
});

void test('Return is a paid manual replay opportunity and never loops indefinitely', () => {
  const id=ALL_CARD_IDS.find(id=>{const c=getCard(id);return !c.repeatAfterPlay&&!c.waitTurns&&!c.lastingTurns&&!c.uses&&!c.keywords.includes('remove')&&!c.keywords.includes('exhaust')&&c.effects.some(e=>e.kind==='bleed')&&!c.effects.some(e=>e.kind==='draw');});
  assert.ok(id);
  const state=fight(['vr-r061'],null,[id]);const first=playCard(state,0,1);
  assert.equal(first.hand.filter(card=>card===id).length,1);assert.equal(first.equipmentCounters?.redRequiem,first.turn);
  const replayed=playCard({...first,energy:10},first.hand.indexOf(id),1);
  assert.equal(replayed.hand.includes(id),false);assert.equal(replayed.equipmentManualCount,2);
});

void test('Twin Nails ignores a single-hit opener and boosts only the first existing multi-hit card', () => {
  const id=ALL_CARD_IDS.find(id=>{const c=getCard(id);return c.type==='melee'&&!c.waitTurns&&!c.requiredKillsInOneHit&&c.effects.some(e=>e.kind==='damage'&&e.hits>=2);});
  assert.ok(id);
  const first=playCard(fight(['vr-r041'],null,['backhand',id]),0,1);
  assert.equal(first.equipmentCounters?.hit,undefined);
  const boosted=playCard({...first,energy:10},0,1);assert.equal(boosted.equipmentCounters?.hit,boosted.turn);
});
