import { ModalDialog } from '../ui/ModalDialog';
import { hasSinTheme, useSinTheme } from '../../lib/mapAudio';
import { CURIO_SKILL_RULE } from '../../../shared/game/storyCurioSkillCards';
import { useEffect, useRef, useState } from 'react';
import { TypedSpeechText } from '../ui/TypedSpeechText';
import { HEAVEN_SERVICE_RELICS, STORY_CURIO_RELICS } from '../../../shared/game/storyCurioRelics';
import { curioArtifactView, curioRelicView, STORY_CURIO_ARTIFACTS } from '../../../shared/game/storyCurioArtifacts';
import { storyCurioStatText, type StoryCurioModifierDuration } from '../../../shared/game/storyCurioTimedModifiers';
import { CurioCups } from './CurioCups';
import { CurioWagerVisual, CURIO_WAGER_MS } from './CurioWagerVisual';
import { LOCKKEEPERS_COIN_ID, PALE_DEALERS_WHEEL_ID, THREE_CUPS_ID } from '../../../shared/game/storyCurioLuck';
import { CurioArtifactCard } from './CurioArtifactCard';
import { playAcquisitionSound, playCardStash } from '../../lib/acquisitionAudio';
import { playShopCoinDrop } from '../../lib/gameAudio';
import { CombatView } from './CombatView';
import { BALANCED_TRAITS_CONQUEST_VERSION, COLOSSUS_CURIO_CONQUEST_VERSION, FIERY_CORRUPTION_CONQUEST_VERSION, type AreaSite } from '../../../shared/game/conquestAreas';
import { STOPS_PER_REGION } from '../../../shared/game/rules';
import { CAMPAIGN_REGION_NAMES } from '../../../shared/game/regionBalance';
import { CORRUPTED_KEY_CURIO_ID, CORRUPTION_DISCOVERY_GOAL, FIERY_CORRUPTION_CURIOS } from '../../../shared/game/storyCurioFieryCorruption';
import { KEMOR_QUEST_GATE, KEMOR_QUEST_ID } from '../../../shared/game/storyCurioKemor';
import { bossArenaOf } from '../../content/bossArenas';
import { storyCurioChainEntry, storyCurioChainPreviewStages } from '../../../shared/game/storyCurioChains';
import { createRun, canChooseStoryCurio, isStoryCurioChoiceVisible, storyCurioChoiceBlockReason, storyCurioAlbumCandidates, storyCurioDeckWagerTargets, storyCurioDeckWagerLimits, storyCurioRevealedOffers, storyCurioDrawOrderTargets, storyCurioCopyTargets, storyCurioCupPosition, sinCurioGold, storyCurioRewardClasses, storyCurioSkillReshapeCount, runReducer, type RunAction, type RunState, type StoryCurioScene } from '../../../shared/game/run';
import type { StarterName } from '../../../shared/game/starters';
import { CURIO_LUCK_CONQUEST_VERSION, CURIO_MAX_HP_COST_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { getCard, type CardId } from '../../../shared/game/cards';
import { storyCurioEquipmentStakeChoices } from '../../../shared/game/storyCurioEquipment';
import type { CurioDeckCopy } from '../../../shared/game/storyCurioDeckOperations';
import { storyCurioFor, storyCurioChoices, storyCurioChoiceDetail, storyCurioCostText, storyCurioHasMaxHpCost, STORY_CURIO_LEAVE_DETAIL } from '../../../shared/game/storyCurios';
import { SHRINE_DAMAGE_BONUS } from '../../../shared/game/shrineBlessing';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { EventCurseSeal, EventGainOverlay, type EventGain } from './EventGainOverlay';
import { playStoryCurioActionCue, useStoryCurioAudio } from '../../lib/storyCurioAudio';
import { capacityTiersForBag, curioBagSnapshot } from '../../../shared/game/capacityUpgrades';
import { getItem, startingBag } from '../../../shared/game/items';
import { Glyph } from '../ui/Glyph';
import { GoldAmount } from './GoldAmount';
import { JewelryInfo } from './JewelryInfo';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { storyCurioPellaRingOffers, storyCurioRareRingOffers, type CurioEquipmentOfferIndex } from '../../../shared/game/storyCurioEquipment';
import { CardView } from './CardView';
import { CurioImbueTransferPicker } from './CurioImbueTransferPicker';
import { worldCurseFor } from '../../../shared/game/worldCurses';
import { WorldCurseEffects, WorldSeal } from './menu/WorldCurseShowcase';
import './shinigamiEncounter.css';
import './storyCurio.css';
import { eventIllustration } from './menu/eventIllustrations';
import { SinRoomArt } from './SinRoomArt';
import { CURIO_DEPARTURE, terrainArt } from './storyCurioScenery';

/** Overlay kind and colour per stat; the words come from the shared stat text. */
const TIMED_REWARD_READOUT = {
  outgoingDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  chargeAttackDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  summonDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  openingTurnDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  magicDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  rangedDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  meleeDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  dodge: { kind: null, className: 'encounter-readout-guard' },
  bluntDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  bleedDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  movementDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  damageAfterMovement: { kind: 'damage', className: 'encounter-readout-damage' },
  fireDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  iceDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  afflictionDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  poisonDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  poisonApplied: { kind: null, className: 'encounter-readout-guard' },
  accuracy: { kind: null, className: 'encounter-readout-guard' },
  magicAccuracy: { kind: null, className: 'encounter-readout-guard' },
  guardGained: { kind: 'guard', className: 'encounter-readout-guard' },
  directAttackDamage: { kind: 'damage', className: 'encounter-readout-damage' },
  healingReceived: { kind: 'healing', className: 'encounter-readout-heal' },
} satisfies Record<NonNullable<NonNullable<StoryCurioScene['result']>['timedModifier']>['stat'], { kind: EventGain['kind'] | null; className: string }>;

/** How long a timed event boost lasts, as the tail of the readout sentence. */
const timedDurationText = (duration: StoryCurioModifierDuration) => duration.kind === 'run' ? ' for this run'
  : duration.kind === 'region' ? ' for the rest of this region' : duration.count === 1 ? ' in the next fight' : ' for the next ' + duration.count + ' fights';

type Choice = Extract<RunAction, { type: 'storyCurioChoice' }>['choice'];

/** Dev sees the same presentation and real reducer, but never touches a saved run. */
export function StoryCurioPreview({ id, onClose }: { id: string; onClose: () => void }) {
  const [run, setRun] = useState<RunState>(() => {
    const event = storyCurioFor(id);
    const colossusEvent = id === 'curio-the-grace-that-forgot-you';
    const previewSite: AreaSite = { name: 'Ancient Ruins', map: 'Ancient Ruins', kind: 'field', flavour: '' };
    const maxHpTrade = !!event && storyCurioHasMaxHpCost(event) || storyCurioChainPreviewStages(id).some(storyCurioHasMaxHpCost);
    const base = createRun('story-curio-preview:' + id, undefined, 0, 0, [], undefined, 1, undefined, false,
      id === LOCKKEEPERS_COIN_ID || id === PALE_DEALERS_WHEEL_ID || id === THREE_CUPS_ID ? CURIO_LUCK_CONQUEST_VERSION : maxHpTrade ? CURIO_MAX_HP_COST_CONQUEST_VERSION : colossusEvent ? COLOSSUS_CURIO_CONQUEST_VERSION : id === KEMOR_QUEST_GATE ? FIERY_CORRUPTION_CONQUEST_VERSION : event?.since && event.since > BALANCED_TRAITS_CONQUEST_VERSION ? event.since : BALANCED_TRAITS_CONQUEST_VERSION);
    const previewChoices = [...(event ? storyCurioChoices(event, base.conquestVersion ?? 0) : []), ...storyCurioChainPreviewStages(id).flatMap(stage => stage.choices)];
    const albumSample = previewChoices.some(choice => choice.effect.kind === 'albumTransfer');
    const wagers = previewChoices.flatMap(choice => choice.destroyCopies ? [choice.destroyCopies] : []);
    const isTransfer = previewChoices.some(choice => choice.effect.kind === 'imbueTransfer');
    const samples = previewChoices.some(choice => choice.effect.kind === 'copyDeckCard') ? (['quickJab', 'ruin'] as const) : isTransfer ? (['clearMind', 'quickJab'] as const) : previewChoices.some(choice => choice.effect.kind === 'mirrorRebirth') ? (['rimePassage', 'thunderheadArrow', 'gallowsReversal'] as const)
      : wagers.some(wager => wager.eligibility === 'epicPlus') ? (['rimePassage', 'thunderheadArrow'] as const)
      : wagers.some(wager => wager.eligibility === 'nonstarterAttack') ? (['ruin', 'scramble'] as const)
      : wagers.length ? (['purge', 'clearMind'] as const) : [];
    const gearSamples = previewChoices.some(choice => choice.equipmentStake) ? ['vr-r065', 'vr-a021', 'vr-r064'].flatMap(id => {
      const item = equipmentItem(id);
      return item ? [{ id: item.id, name: item.name, slot: item.slot }] : [];
    }) : [];
    const bag = startingBag();
    const gate = id === KEMOR_QUEST_GATE;
    const chain = storyCurioChainEntry(id, undefined, base.conquestVersion ?? 0);
    const region = event?.region ? CAMPAIGN_REGION_NAMES.indexOf(event.region) : 0;
    return { ...base, stop: region >= 0 && (gate || chain || previewChoices.some(choice => choice.effect.kind === 'revealedCard')) ? region * STOPS_PER_REGION + 1 : base.stop,
      ...(previewChoices.some(choice => choice.ivenBottle === 'consume') && { ivenBottle: 'held' as const }),
      character: { ...base.character, inventory: [...base.character.inventory, ...gearSamples] },
      deck: [...base.deck, ...samples, ...(albumSample ? (['purge', 'clearMind', 'thawingSalve'] as const) : [])],
      ...(isTransfer && { deckImbues: { ...base.deckImbues, [base.deck.length]: [{ gift: { kind: 'keyword', keyword: 'hold' } }] } }),
      ...(gate && { corruptedKey: true as const }),
      ...(id === CORRUPTED_KEY_CURIO_ID && { curioEventsSeen: FIERY_CORRUPTION_CURIOS.slice(0, CORRUPTION_DISCOVERY_GOAL).map(event => event.id) }),
      ...(albumSample && { facedRegionBoss: true as const }),
      startingCapacity: capacityTiersForBag(bag, 0, [], curioBagSnapshot(bag)),
      hp: Math.ceil(base.hp * .55), storyCurioGold: chain || event?.firstRegionIndex !== undefined ? 600 : 100,
      ...((colossusEvent || gate || id === KEMOR_QUEST_ID) && { area: { site: previewSite, stop: { kind: 'horde' as const, heroIds: [], site: previewSite }, battles: [], battle: 0, wave: 0 } }),
      phase: { kind: 'area-camp', explored: 1, storyCurio: { id, ...(chain && { chain }) } } };
  });
  if (run.phase.kind === 'combat') return <CombatView combat={run.phase.combat} character={run.character}
    deck={run.deck} terrainIndex={0} campaignLocation={(id === KEMOR_QUEST_ID || id === KEMOR_QUEST_GATE) ? 'Eclipse Basin' : 'Ancient Ruins'} where={(id === KEMOR_QUEST_ID || id === KEMOR_QUEST_GATE) ? 'The Gate Beneath Noon' : 'The Grace That Forgot You'} score={0}
    onAction={action => setRun(state => runReducer(state, action))} onExitBattle={onClose}/>;
  if (run.phase.kind === 'fallen') return <button type="button" onClick={onClose}>Back to events</button>;
  if (run.phase.kind !== 'area-camp' || !run.phase.storyCurio) return null;
  return <StoryCurioEncounter run={run} scene={run.phase.storyCurio} onAction={action => {
    if (action.type === 'storyCurioChoice' && action.choice === 'leave') { onClose(); return; }
    if (action.type === 'storyCurioChoice' && action.choice === 'continue') {
      const current = run.phase.kind === 'area-camp' && run.phase.storyCurio;
      const next = current && run.storyCurioChains?.pending.find(pending => pending.chainId === current.chain?.chainId);
      if (!current || !current.result || !next || run.hp <= 0) { onClose(); return; }
      // Simulate arrival at the next eligible Curio in this temporary Dev run only.
      setRun(state => ({ ...state, stop: next.earliestStop, phase: { kind: 'area-camp', explored: 1,
        storyCurio: { id: next.stageId, chain: { chainId: next.chainId, stageId: next.stageId } } } }));
    } else setRun(state => runReducer(state, action));
  }}/>;
}

/** Reveal flavor first; use actual granted values and reward art only after acceptance. */
export function StoryCurioEncounter({ run, scene, onAction }: { run: RunState; scene: StoryCurioScene; onAction: (action: RunAction) => void }) {
  const [stakePicker, setStakePicker] = useState<{ id: string; choice: 0 | 1 | 2; picked?: string }>();
  const [reshapePicker, setReshapePicker] = useState<{ id: string; choice: 0 | 1 | 2 }>();
  const [picker, setPicker] = useState<{ id: string; choice: 0 | 1 | 2; picked?: readonly CurioDeckCopy[] }>();
  const [offerPicker, setOfferPicker] = useState<{ id: string; choice: 0 | 1 | 2; picked?: CardId; donors?: readonly CurioDeckCopy[] }>();
  const [ringPicker, setRingPicker] = useState<{ id: string; choice: 0 | 1 | 2 }>();
  const [classPicker, setClassPicker] = useState<{ id: string; choice: 0 | 1 | 2; picked?: StarterName }>();
  const [retreatPicker, setRetreatPicker] = useState<{ id: string; choice: 0 | 1 | 2 }>();
  const [imbuePicker, setImbuePicker] = useState<{ id: string; choice: 0 | 1 | 2 }>();
  const [drawPicker, setDrawPicker] = useState<{ id: string; choice: 0 | 1 | 2; picked: readonly CurioDeckCopy[] }>();
  const [copyPicker, setCopyPicker] = useState<{ id: string; choice: 0 | 1 | 2; picked?: CurioDeckCopy }>();
  const [wagerAnimation, setWagerAnimation] = useState<string>();
  const rollingWager = wagerAnimation === scene.id && scene.result?.wagerFace !== undefined;
  const result = rollingWager ? undefined : scene.result;
  useEffect(() => {
    if (!rollingWager) return;
    const timer = window.setTimeout(() => setWagerAnimation(undefined),
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : CURIO_WAGER_MS);
    return () => window.clearTimeout(timer);
  }, [rollingWager]);
  const reshapeSelection = !result && reshapePicker?.id === scene.id ? reshapePicker : undefined;
  const reshapeCount = reshapeSelection ? storyCurioSkillReshapeCount(run) : 0;
  const goldGained = result?.gold ?? 0;
  const previousGold = useRef(goldGained);
  const previousItem = useRef(result?.worldItem);
  useEffect(() => {
    const gained = previousGold.current <= 0 && goldGained > 0;
    previousGold.current = goldGained;
    if (gained) playShopCoinDrop();
  }, [goldGained]);
  const event = storyCurioFor(scene.id);
  // SIN EVENT THEME: an event voiced by a Sin plays that Sin's song (Sam, 2026-12-08).
  const sinSpeaker = event?.speaker?.name.toLowerCase();
  useSinTheme(hasSinTheme(sinSpeaker) ? sinSpeaker : undefined, true);
  useStoryCurioAudio(event);
  const playedResult = useRef<typeof result | null>(null);
  useEffect(() => {
    if (!result) { previousItem.current = undefined; return; }
    if (playedResult.current === result) return;
    const claimedPrize = !!(playedResult.current?.riskCardOffer || playedResult.current?.offeringCards) && !!result.card;
    playedResult.current = result;
    if (!claimedPrize) playStoryCurioActionCue(scene.id, result.choice);
    const itemGained = !!result.worldItem && !previousItem.current;
    previousItem.current = result.worldItem;
    if (result.equipment) playAcquisitionSound(equipmentItem(result.equipment)?.rarity); if (result.relic) playAcquisitionSound(STORY_CURIO_RELICS[result.relic].rarity);
    const rewardKind = event && storyCurioChoices(event, run.conquestVersion ?? 0)[result.choice]?.effect.kind;
    if (result.card === 'cinderDecree' || result.card === 'corruptedSun') playAcquisitionSound(getCard(result.card).rarity);
    else if (result.card && result.riskNarration) playCardStash();
    if (itemGained) playAcquisitionSound();
    else if ((result.card && (rewardKind === 'offeringCard' || rewardKind === 'tieredCard' || rewardKind === 'utilityCard' || rewardKind === 'filteredCard' || rewardKind === 'revealedCard'))) {
      playCardStash();
    }
  }, [event, result, run.conquestVersion, scene.id]);
  if (!event) return null;
  const choices = storyCurioChoices(event, run.conquestVersion ?? 0);
  const cups = scene.id === THREE_CUPS_ID && choices.length > 0;
  const wagerVisual = choices.flatMap(choice => choice.effect.kind === 'curioRisk' && choice.effect.visual ? [choice.effect.visual] : [])[0];
  const curse = worldCurseFor(result?.curse ?? scene.holyRelicReveal?.curse);
  const blessedFights = run.shrineBlessedFights ?? 0;
  const worldItem = result?.worldItem;
  const item = worldItem && getItem(worldItem.item);
  const timed = result?.timedModifier;
  const finishedChoice = result && choices[result.choice];
  const wagerNarration = result?.riskNarration ?? (finishedChoice && finishedChoice.effect.kind === 'goldWager' && result?.goldWager?.gross === 0
    ? finishedChoice.effect.miss : finishedChoice && finishedChoice.outcome);
  const timedReadout = timed && TIMED_REWARD_READOUT[timed.stat];
  const stakeSelection = !result && stakePicker?.id === scene.id ? stakePicker : undefined;
  const stakeOption = stakeSelection && choices[stakeSelection.choice];
  const stakeCandidates = stakeOption ? storyCurioEquipmentStakeChoices(run, stakeOption) : [];
  const pickedStake = stakeCandidates.find(item => item.id === stakeSelection?.picked);
  const stakeWager = stakeOption?.effect.kind === 'equipmentSalvage' && stakeOption.effect.wager;
  const classSelection = !result && classPicker?.id === scene.id ? classPicker : undefined;
  const ringSelection = !result && ringPicker?.id === scene.id ? ringPicker : undefined;
  const equipmentReveal = !result ? scene.equipmentReveal : undefined;
  const holyRelicReveal = !result ? scene.holyRelicReveal : undefined;
  const pellaRingSelection = ringSelection && choices[ringSelection.choice]?.effect.kind === 'pellaRingOffer';
  const ringOptions = !ringSelection ? [] : pellaRingSelection ? storyCurioPellaRingOffers(run, scene.id) : storyCurioRareRingOffers(run, scene.id);
  const awardedRing = equipmentItem(result?.equipment);
  const copySelection = !result && copyPicker?.id === scene.id ? copyPicker : undefined;
  const copyOption = copySelection ? choices[copySelection.choice] : undefined;
  const copyCandidates = copySelection ? storyCurioCopyTargets(run) : [];
  const pickedCopy = copyCandidates.find(copy => copy.index === copySelection?.picked?.index && copy.card === copySelection?.picked?.card);
  const drawSelection = !result && drawPicker?.id === scene.id ? drawPicker : undefined;
  const drawEffect = drawSelection ? choices[drawSelection.choice]?.effect : undefined;
  const drawCandidates = drawEffect?.kind === 'drawOrder' ? storyCurioDrawOrderTargets(run, scene.id, drawEffect) : [];
  const retreatSelection = !result && retreatPicker?.id === scene.id ? retreatPicker : undefined;
  const imbueSelection = !result && imbuePicker?.id === scene.id ? imbuePicker : undefined;
  const selection = !result && picker?.id === scene.id ? picker : undefined;
  const offer = !result && offerPicker?.id === scene.id ? offerPicker : undefined;
  const offerOption = offer && choices[offer.choice];
  const revealed = offer && offerOption ? storyCurioRevealedOffers(run, scene.id, offer.choice, offerOption, offer.donors) : [];
  const pickedOffer = revealed.find(id => id === offer?.picked) ?? (revealed.length === 1 ? revealed[0] : undefined);
  const selecting = selection && choices[selection.choice];
  const selectingWeaponTrade = selecting?.destroyCopies?.eligibility === 'rareWeaponAttack';
  const selectingMirrorKeep = selecting?.effect.kind === 'keepFive';
  // Sin trades read as a meal or a sale, not a plain destruction.
  const sinTradeCopy = selecting?.effect.kind === 'gluttonyFeast' ? 'Choose one card for Gluttony to eat. It will not come back.'
    : selecting?.effect.kind === 'greedBuyout' ? 'Choose one card to sell to Greed. It will not come back.'
    : selecting?.effect.kind === 'envyCurse' ? 'Choose one card to give Envy. The finer the card, the kinder her Curse.' : undefined;
  const selectingMirrorReset = selecting?.effect.kind === 'mirrorRebirth';
  const stagedWager = selecting?.effect.kind === 'revealedCard' && selecting.effect.excludeWageredCards;
  const selectingAlbum = selecting?.effect.kind === 'albumTransfer' ? selecting.effect : undefined;
  const candidates = selectingAlbum ? storyCurioAlbumCandidates(run, selectingAlbum.count) : selecting ? storyCurioDeckWagerTargets(run, selecting) : [];
  const limits = selecting && storyCurioDeckWagerLimits(run, selecting);
  const minCount = selectingAlbum?.count ?? (limits ? limits.min : 1);
  const maxCount = selectingAlbum?.count ?? (limits ? limits.max : 1);
  const selected = (selection?.picked ?? []).filter(chosen => candidates.some(copy => copy.index === chosen.index && copy.card === chosen.card));
  const canConfirmSelection = selected.length >= minCount && selected.length <= maxCount;
  const isSelected = (copy: CurioDeckCopy) => selected.some(chosen => chosen.index === copy.index && chosen.card === copy.card);
  const act = (choice: Choice, deckCopies?: readonly CurioDeckCopy[], offeredCard?: CardId, curioEquipmentOfferIndex?: CurioEquipmentOfferIndex, curioRewardClass?: StarterName, curioEquipmentCopy?: string) =>
    onAction({ type: 'storyCurioChoice', choice, ...(deckCopies && { deckCopies }), ...(offeredCard && { offeredCard }), ...(curioEquipmentOfferIndex !== undefined && { curioEquipmentOfferIndex }), ...(curioRewardClass && { curioRewardClass }), ...(curioEquipmentCopy && { curioEquipmentCopy }) });
  const kuromori = choices.some(choice => choice.effect.kind === 'colossusDuel');
  const kuromoriOpening = 'Ash hides a broken ring. At its center, a stone seal is warm to the touch.';
  const rewardCard = result?.card ?? result?.riskCardOffer;
  const artifactReward = result?.artifact ? curioArtifactView(result.artifact) : result?.relic ? curioRelicView(result.relic) : undefined;
  const reward = awardedRing || rewardCard || artifactReward ? <>
    {artifactReward && <CurioArtifactCard artifact={artifactReward}/>}
    {awardedRing && <JewelryInfo id={result!.equipment!} name={awardedRing.name} slot={awardedRing.slot} compact/>}
    {rewardCard === 'colossus' ? <div className="kuromori-card-reveal"><CardView cardId={rewardCard} size="offer" isPreview/></div> : rewardCard && <CardView cardId={rewardCard} size="offer" isPreview/>}
  </> : undefined;
  // The picker dialog's confirm button (offer, destroy or transfer, by event).
  const selectionActions = selection ? <>
        {selectingAlbum ? <EncounterChoice label="Send to the Hell Coffin" {...(selecting?.cost?.kind === 'gold' ? { goldCost: selecting.cost.amount } : {})} disabled={!canConfirmSelection}
          onClick={() => canConfirmSelection && onAction({ copies: selected, type: 'curioAlbumTransfer', eventId: scene.id })}/>
        : <EncounterChoice label={selectingMirrorKeep ? 'Keep These Five' : selectingMirrorReset ? 'Break the Frame' : selectingWeaponTrade ? 'Offer the Blade' : stagedWager ? "Choose the Offering" : (selected.length || maxCount) === 1 ? "Destroy the Card" : "Destroy the Cards"} disabled={!canConfirmSelection}
          onClick={() => {
            if (!canConfirmSelection) return;
            if (!stagedWager) { act(selection.choice, selected); return; }
            setOfferPicker({ id: scene.id, choice: selection.choice, donors: selected });
            setPicker(undefined);
          }}/>}
  </> : null;
  return <EncounterScene title={event.title} kicker={event.rarity} reward={reward} fullBleed plainHeading choiceLayout="stack" uiPosition={event.uiPosition}
    art={event.sin ? <SinRoomArt sin={event.sin} roaming/> : <EncounterImage src={eventIllustration(event.id) ?? (cups ? eventIllustration('curio-two-cups-apart') : undefined) ?? (event.id === LOCKKEEPERS_COIN_ID ? eventIllustration('dire-coinflip') : undefined) ?? (event.id === KEMOR_QUEST_GATE ? bossArenaOf(['kemor'])?.image : undefined) ?? terrainArt[event.art]} lighting={event.artLighting}
      objectPosition={event.id === 'curio-bread-for-tomorrow' ? '38% center' : undefined}/>}
    description={<p className="story-curio-narration" aria-live="polite" aria-atomic="true">
      <span>{rollingWager ? (wagerVisual === 'coin' ? 'The coin is in the air…' : 'The wheel is spinning…') : reshapeSelection ? 'Replace ' + reshapeCount + (reshapeCount === 1 ? ' Attack card?' : ' Attack cards?') + ' ' + CURIO_SKILL_RULE : retreatSelection ? 'Turn back and end this run without a victory reward?' : classSelection ? 'The clay still holds the marks of other roads.' : holyRelicReveal ? 'One thing may leave this stair. Leave the other to keep its post.' : equipmentReveal ? 'The two pieces come into the light. Only one leaves with you.' : imbueSelection ? 'Dorr steadies both pieces against the anvil.' : copySelection ? 'Choose one card to copy. Its Imbues stay on the original.' : drawSelection ? 'The marks follow the order you lay them down.' : ringSelection ? (pellaRingSelection ? 'Pella opens her hand. Only one ring leaves it.' : 'Two rings lie where the silver clasp was. Only one comes loose.') : offer ? (revealed.length === 1 ? 'Inspect the card before you make the trade.' : 'Choose one card before you make the trade.') : selectingMirrorKeep ? 'Keep five cards. Every other card in this deck will be destroyed.' : selectingMirrorReset ? 'Sacrifice three cards. The mirror replaces every other unprotected card.' : selection && selecting?.destroyCopies?.eligibility === 'skillNonBound' ? CURIO_SKILL_RULE : selection ? (selectingAlbum ? (minCount === 1 ? 'Choose one card to send to the Hell Coffin. It will leave this run.' : 'Choose three cards to send to the Hell Coffin. They will leave this run.') : sinTradeCopy ? sinTradeCopy: selectingWeaponTrade ? 'Choose one Rare or better weapon Attack card to surrender.' : minCount === maxCount ? 'Choose ' + (minCount === 1 ? 'one card' : minCount + ' cards') + ' to destroy. This cannot be undone.' : 'Choose ' + minCount + ' to ' + maxCount + ' cards to destroy. This cannot be undone.') : result ? wagerNarration : event.speaker?.opening
        ? <><strong>{event.speaker.name}:</strong>{' '}<TypedSpeechText key={event.id} text={event.speaker.opening}/></>
        : kuromori ? kuromoriOpening : event.description}
        {holyRelicReveal && HEAVEN_SERVICE_RELICS.map(id => <span key={id}><br/><strong>{STORY_CURIO_RELICS[id].name}:</strong>{' '}{STORY_CURIO_RELICS[id].summary}</span>)}
        {!result && scene.id === 'plan-twin-eclipse-range-bridge-between-shadows' && <> A lost wager costs <strong className='text-hp'>35% Max HP</strong> and can kill you.</>}
        {worldItem && item && <> You gain <em><Glyph name={item.icon} className="inline-block size-4 align-middle"/> {worldItem.quantity === 1 ? item.name : worldItem.quantity + ' ' + item.pluralName}</em>.</>}
        {result?.relic && <> <strong>{STORY_CURIO_RELICS[result.relic].name}</strong> joins your artifacts.</>}{result?.orderedCopies && <> {result.orderedCopies === 1 ? 'Your chosen card leads' : 'Your chosen cards lead'} the next normal opening draw.</>}
        {result?.goldWager && <> You stake <em><GoldAmount amount={result.goldWager.stake}/></em>. {result.goldWager.gross > 0 && <>You receive <em><GoldAmount amount={result.goldWager.gross}/></em>.</>}</>}
        {result?.openingRush && <> <strong>+{result.openingRush.amount} Rush</strong> at the start of each of the next battle's first {result.openingRush.turns} turns.</>}
        {result?.openingGuard && <> <em className="encounter-readout-guard">+{result.openingGuard.amount} Guard</em> on turn one {result.openingGuard.fights === 1 ? 'of the next fight' : 'of the next ' + result.openingGuard.fights + ' fights'}.</>}
        {result && !result.goldWager && result.gold > 0 && <> You gain <em><GoldAmount amount={result.gold}/></em>.</>}
        {result && !result.goldWager && result.gold < 0 && <> You spend <em><GoldAmount amount={-result.gold}/></em>.</>}
        {result?.artifact && <> <strong>{STORY_CURIO_ARTIFACTS[result.artifact].name}</strong> joins your artifacts.</>}
        {result?.scornRanks && !result.artifact && <> <strong>+{result.scornRanks} Scorn</strong> for this run.</>}
        {result?.maxHpGrowth && !result.artifact && <> <em className="encounter-readout-heal">+{result.maxHpGrowth}% Max HP</em> for this run.</>}
        {result && result.hp > 0 && <> You recover <em className="encounter-readout-heal">{result.hp} HP</em>.</>}
        {result?.maxHpLost && <> You lose <em className="text-hp">{result.maxHpLost} Max HP</em> for the rest of this run.</>}
        {result && result.hp < 0 && !result.maxHpLost && <> You lose <em className="text-hp">{-result.hp} HP</em>.</>}
        {timed && timedReadout && !result?.artifact && <> <em className={timedReadout.className}>{storyCurioStatText(timed.stat, timed.percent)}</em>{timedDurationText(timed.duration)}.</>}
        {result?.openingGuard?.revive && <> A lethal hit during the blessing <em className="encounter-readout-heal">revives you once at 50% HP</em> and ends it.</>}
        {result?.lethalRevive && <> <em className="encounter-readout-heal">Revive once at 50% HP</em> on a lethal hit this run.</>}
        {result?.blessed && <> You deal <em className="encounter-readout-damage">{SHRINE_DAMAGE_BONUS}% more damage</em>{blessedFights > 0 ? ' for '+blessedFights+' '+(blessedFights === 1 ? 'battle' : 'battles') : ''}.</>}
      </span>
    </p>}
    result={curse && <div className="story-curio-reveal shinigami-curse-reveal">
      <EventCurseSeal key={curse.id} family={curse.family}><WorldSeal curse={curse}/></EventCurseSeal><div><strong>{curse.name}</strong><WorldCurseEffects curse={curse}/></div>
    </div>}>
    {wagerVisual && (!scene.result || scene.result.wagerFace !== undefined) &&
      <CurioWagerVisual kind={wagerVisual} face={scene.result?.wagerFace} moving={rollingWager}/>}
    {cups && <CurioCups key={scene.id} destination={storyCurioCupPosition(run)} picked={result?.choice}
      gold={sinCurioGold(run)} onStart={() => act('startCups')} onPick={act} onLeave={() => act('leave')}/>}
    {rollingWager || cups && !result ? null : result?.riskCardOffer ? <>
      <EncounterChoice label="Take the Card" onClick={() => act('takeRiskCard')}/>
      <EncounterChoice label="Leave" detail={CURIO_DEPARTURE[event.art]} onClick={() => act('continue')}/>
    </> : result?.offeringCards ? <div className="encounter-reward-card curio-wager-cards" role="group" aria-label="Choose one card from the altar">
      {result.offeringCards.map(card => <CardView key={card} cardId={card} size="offer"
        label={'Claim ' + getCard(card).name} onClick={() => act(result.choice, undefined, card)}/>)}
    </div> : result ? <EncounterChoice label="Continue" detail={CURIO_DEPARTURE[event.art]} onClick={() => act('continue')}/> :
      reshapeSelection ? <>
        <EncounterChoice label="Confirm Replacement" disabled={!reshapeCount}
          onClick={() => reshapeCount > 0 && onAction({ type: 'storyCurioChoice',
            choice: reshapeSelection.choice, confirmSkillReshape: reshapeCount })}/>
        <EncounterChoice label="Back" onClick={() => setReshapePicker(undefined)}/>
        <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
      </> : retreatSelection ? <>
        <EncounterChoice label="Confirm Retreat" onClick={() => onAction({ type: 'storyCurioChoice', choice: retreatSelection.choice, confirmRetreat: true })}/>
        <EncounterChoice label="Back" onClick={() => setRetreatPicker(undefined)}/>
        <EncounterChoice label="Leave" onClick={() => act('leave')}/>
      </> : imbueSelection ? <CurioImbueTransferPicker key={scene.id} run={run} price={choices[imbueSelection.choice]?.cost?.amount ?? 75}
        onBack={() => setImbuePicker(undefined)} onLeave={() => act('leave')}
        onConfirm={(donor, recipient, curioImbueIndex) => onAction({ type: 'storyCurioChoice', choice: imbueSelection.choice, deckCopies: [donor, recipient], curioImbueIndex })}/> :
      stakeSelection ? <>
        <div className="encounter-reward-card curio-equipment-offers" role="group" aria-label="Choose the equipment to put at stake">
          {stakeCandidates.map(item => <div key={item.id}>
            <JewelryInfo id={item.id} name={item.name} slot={item.slot} compact/>
            <EncounterChoice label={pickedStake?.id === item.id ? 'Selected: ' + item.name : 'Select ' + item.name}
              onClick={() => setStakePicker({ ...stakeSelection, picked: item.id })}/>
          </div>)}
        </div>
        <EncounterChoice label={stakeWager ? 'Wager This Gear' : 'Surrender This Gear'} disabled={!pickedStake}
          {...(stakeOption?.cost?.kind === 'gold' ? { goldCost: stakeOption.cost.amount } : {})}
          onClick={() => pickedStake && act(stakeSelection.choice, undefined, undefined, undefined, undefined, pickedStake.id)}/>
        <EncounterChoice label="Back" onClick={() => setStakePicker(undefined)}/>
        <EncounterChoice label="Leave" onClick={() => act('leave')}/>
      </> : classSelection ? <>
        {storyCurioRewardClasses(run).map(name => <EncounterChoice key={name} label={name}
          onClick={() => setClassPicker({ ...classSelection, picked: name })}/>)}
        {classSelection.picked && <EncounterChoice label={'Choose ' + classSelection.picked}
          goldCost={choices[classSelection.choice]?.cost?.amount ?? 0}
          onClick={() => act(classSelection.choice, undefined, undefined, undefined, classSelection.picked)}/>}
        <EncounterChoice label="Back" onClick={() => setClassPicker(undefined)}/>
        <EncounterChoice label="Leave" onClick={() => act('leave')}/>
      </> : holyRelicReveal ? <>
        {HEAVEN_SERVICE_RELICS.map((id, index) => <EncounterChoice key={id}
          label={STORY_CURIO_RELICS[id].name}
          onClick={() => act(holyRelicReveal.choice, undefined, undefined, index === 0 ? 0 : 1)}/>)}
        <EncounterChoice label="Leave" onClick={() => act('leave')}/>
      </> : equipmentReveal ? <>
        <div className="encounter-reward-card curio-equipment-offers" role="group" aria-label="Legendary equipment offers">
          {([0, 1] as const).map(index => {
            const item = equipmentItem(equipmentReveal.offers[index]);
            return item && <div key={item.id}>
              <JewelryInfo id={item.id} name={item.name} slot={item.slot} compact/>
              <EncounterChoice label={'Choose ' + item.name} onClick={() => act(equipmentReveal.choice, undefined, undefined, index)}/>
            </div>;
          })}
        </div>
        <EncounterChoice label="Leave" detail="Leave the pieces. The offering stays." onClick={() => act('leave')}/>
      </> : copySelection && copyOption ? <>
        <div className="encounter-reward-card curio-wager-cards" role="group" aria-label="Cards you can copy">
          {copyCandidates.map(copy => <CardView key={copy.index} cardId={copy.card} size="offer"
            selected={pickedCopy?.index === copy.index} label={'Select ' + getCard(copy.card).name + ' to copy'}
            onClick={() => setCopyPicker({ ...copySelection, picked: copy })}/>)}
        </div>
        <EncounterChoice label="Copy Card" {...(copyOption.cost?.kind === 'gold' ? { goldCost: copyOption.cost.amount } :
          copyOption.cost ? { detail: storyCurioCostText(copyOption.cost) } : {})}
          disabled={!pickedCopy || !canChooseStoryCurio(run, copyOption)}
          onClick={() => pickedCopy && act(copySelection.choice, [pickedCopy])}/>
        <EncounterChoice label="Back" onClick={() => setCopyPicker(undefined)}/>
        <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
      </> : drawSelection && drawEffect?.kind === 'drawOrder' ? <>
        <div className="encounter-reward-card curio-wager-cards" role="group" aria-label="Cards for the next opening draw">
          {drawCandidates.map(copy => {
            const pickIndex = drawSelection.picked.findIndex(pick => pick.index === copy.index);
            return <div key={copy.index} className="curio-draw-order-slot">
              <CardView cardId={copy.card} size="offer" imbues={run.deckImbues?.[copy.index] ?? []} selected={pickIndex >= 0}
                label={(pickIndex >= 0 ? 'Remove ' : 'Select ') + getCard(copy.card).name + ', deck position ' + (copy.index + 1)}
                onClick={() => setDrawPicker({ ...drawSelection, picked: pickIndex >= 0 ? drawSelection.picked.filter(pick => pick.index !== copy.index)
                  : drawSelection.picked.length < drawEffect.max ? [...drawSelection.picked, copy] : drawSelection.picked })}/>
              {pickIndex >= 0 && <strong className="curio-draw-order-position">{pickIndex + 1}</strong>}
            </div>;
          })}
        </div>
        <EncounterChoice label="Set the Draw Order" goldCost={choices[drawSelection.choice]?.cost?.amount ?? 0}
          disabled={drawSelection.picked.length === 0} onClick={() => act(drawSelection.choice, drawSelection.picked)}/>
        <EncounterChoice label="Back" onClick={() => setDrawPicker(undefined)}/>
        <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
      </> : ringSelection ? <>
        <div className="encounter-reward-card curio-equipment-offers" role="group" aria-label="Ring offers">
          {([0, 1, 2] as const).map(index => {
            const item = equipmentItem(ringOptions[index]);
            return item && <div key={item.id}>
              <JewelryInfo id={item.id} name={item.name} slot={item.slot} compact/>
              <EncounterChoice label={'Choose ' + item.name} goldCost={choices[ringSelection.choice]?.cost?.amount ?? 0}
                onClick={() => act(ringSelection.choice, undefined, undefined, index)}/>
            </div>;
          })}
        </div>
        <EncounterChoice label="Back" onClick={() => setRingPicker(undefined)}/>
        <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
      </> :
      offer && offerOption ? <>
        <div className="encounter-reward-card curio-wager-cards" role="group" aria-label="Cards offered">
          {revealed.map(card => <CardView key={card} cardId={card} size="offer" selected={pickedOffer === card}
            label={'Select ' + getCard(card).name} onClick={() => setOfferPicker({ ...offer, picked: card })}/>)}
        </div>
        <EncounterChoice label={offer.donors ? 'Destroy and Take the Card' : offerOption.cost?.kind === 'hp' ? 'Trade for the Card' : 'Buy the Card'} {...(offerOption.cost?.kind === 'gold' ? { goldCost: offerOption.cost.amount } : { detail: offerOption.cost?.kind === 'hp' ? 'Spend ' + offerOption.cost.amount + '% max HP (nonlethal).' : 'Seal the trade.' })}
          disabled={!pickedOffer || !canChooseStoryCurio(run, offerOption)}
          onClick={() => pickedOffer && act(offer.choice, offer.donors, pickedOffer)}/>
        <EncounterChoice label="Back" detail="Leave the trade unsealed." onClick={() => {
          if (offer.donors) setPicker({ id: scene.id, choice: offer.choice, picked: offer.donors });
          setOfferPicker(undefined);
        }}/>
        <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
      </> : selection ? <>
        {/* CARD PICKER DIALOG (Sam, 2026-12-08): the deck opens in a roomy dialog instead of a cramped inline strip. */}
        <ModalDialog title="Choose from your deck" subtitle={sinTradeCopy ?? undefined} isWide onDismiss={() => setPicker(undefined)}
          actions={<div className="curio-picker-actions">{selectionActions}</div>}>
        <div className="curio-picker-grid" role="group" aria-label={selectingAlbum ? 'Cards you can transfer' : selectingMirrorKeep ? 'Cards you can keep' : 'Cards you can destroy'}>
          {candidates.map(copy => <CardView key={copy.index} cardId={copy.card} size="offer"
            imbues={run.deckImbues?.[copy.index] ?? []} selected={isSelected(copy)}
            label={'Select ' + getCard(copy.card).name + ', deck position ' + (copy.index + 1)}
            onClick={() => setPicker({ ...selection, picked: isSelected(copy) ? selected.filter(chosen => chosen.index !== copy.index)
              : maxCount === 1 ? [copy] : selected.length < maxCount ? [...selected, copy] : selected })}/>)}
        </div>
        </ModalDialog>
        <EncounterChoice label="Back" detail="Keep every card." onClick={() => setPicker(undefined)}/>
        <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
      </> : <>
      {([0, 1, 2] as const).flatMap(index => {
        const option = choices[index];
        if (!option || !isStoryCurioChoiceVisible(run, option)) return [];
        // Keep the authored line even if the choice has a price or cannot be used.
        const blockedReason = storyCurioChoiceBlockReason(run, option);
        const flavour = storyCurioChoiceDetail(option, event.id, false);
        const detail = [flavour, blockedReason].filter(Boolean).join(' ');
        return [<EncounterChoice key={option.label} label={option.label} {...(option.cost?.kind === 'gold' && { goldCost:option.cost.amount })} detail={detail} disabled={blockedReason !== undefined} onClick={() => option.effect.kind === 'curioRisk' && option.effect.visual ? (setWagerAnimation(scene.id), act(index)) : option.effect.kind === 'skillReshape' ? setReshapePicker({ id: scene.id, choice: index }) : option.effect.kind === 'retreatForStash' ? setRetreatPicker({ id: scene.id, choice: index }) : option.effect.kind === 'imbueTransfer' ? setImbuePicker({ id: scene.id, choice: index }) : option.equipmentStake ? setStakePicker({ id: scene.id, choice: index }) : option.effect.kind === 'classPreference' ? setClassPicker({ id: scene.id, choice: index }) : option.effect.kind === 'copyDeckCard' ? setCopyPicker({ id: scene.id, choice: index }) : option.effect.kind === 'drawOrder' ? setDrawPicker({ id: scene.id, choice: index, picked: [] }) : (option.effect.kind === 'rareRingOffer' || option.effect.kind === 'pellaRingOffer') ? setRingPicker({ id: scene.id, choice: index }) : (option.destroyCopies || option.effect.kind === 'albumTransfer' || option.effect.kind === 'keepFive') ? setPicker({ id: scene.id, choice: index }) : option.effect.kind === 'revealedCard' ? setOfferPicker({ id: scene.id, choice: index }) : act(index)}/>];
      })}
      <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
    </>}
    {result && result.hp > 0 && <EventGainOverlay kind="heal" amount={result.hp}/>}
    {result && result.hp < 0 && !result.maxHpLost && !curse && <EventGainOverlay kind="hurt" amount={-result.hp}/>}
    {result?.openingGuard && <EventGainOverlay kind="guard" amount={result.openingGuard.amount} flat/>}
    {timed && timedReadout?.kind && <EventGainOverlay kind={timedReadout.kind} amount={timed.percent}/>}
    {result?.blessed && <EventGainOverlay kind="damage" amount={SHRINE_DAMAGE_BONUS}/>}
  </EncounterScene>;
}
