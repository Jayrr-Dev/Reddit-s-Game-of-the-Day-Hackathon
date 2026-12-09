import { locationDisplayName } from '../../lib/locationDisplayName';
import { isLastRegion, PURGATORY_ARENA_TITLE, REST_FRACTION } from '../../../shared/game/conquestAreas';
import { battleNeedsRest } from '../../../shared/game/restSites';
import { dailyMapRegion } from '../../../shared/game/rankedDailyRules';
import { areaVisitedRooms } from '../../../shared/game/areaMap';
import { MILE_MARKER_DRAFT_CONQUEST_VERSION } from '../../../shared/game/mapVisits';
import { healingAmount } from '../../../shared/game/character';
import { useState } from 'react';
import { KEMOR_QUEST_ROOM } from '../../../shared/game/storyCurioKemor';
import { FORGE_LIFT_ROOM, FORGE_LIFT_NAME } from '../../../shared/game/storyCurioFourthShadow';
import { fourthShadowLiftRef, kemorQuestMapRef, sinCurioGold, townWellId, type DraftPick, type RunAction, type RunState } from '../../../shared/game/run';
import { Button } from '../ui/Button';
import { getCard } from '../../../shared/game/cards';
import { TownWellDialog } from './menu/FortuneEventDemos';
import { LocalAreaMap } from './LocalAreaMap';
import { MatchGirlEncounter } from './MatchGirlEncounter';
import { ShinigamiEncounter } from './ShinigamiEncounter';
import { StoryCurioEncounter } from './StoryCurioEncounter';
import { MileMarkerDraft } from './MileMarkerDraft';

// --- MAP ACTIONS ---
/** The explore action the map sends, with every current rule flag; a Mile Marker pick adds its slot. */
const exploreRoom = (room: number, eventDraft: boolean, draftPick?: DraftPick): RunAction => ({ type: 'areaCamp', choice: 'explore', room, chooseReward:true,
  eventLibrary:true, shopMap:true, worldStock:true, curatedEvents:true, manualCurio:true, manualShop:true, currentShopStock:true, discountLimitedUses:true,
  ...(eventDraft && { eventDraft: true }), ...(draftPick !== undefined && { draftPick }) });

/** Returns to the same map after battle and opens its optional visit points. */
export function AreaCamp({ run, onAction, mapToolbar }: { run: RunState; onAction: (action: RunAction) => void; mapToolbar?: HTMLElement | null | undefined }) {
  const [wellOpen, setWellOpen] = useState(false);
  const { area, phase } = run;
  if (!area || phase.kind !== 'area-camp') return null;
  if (phase.matchGirlScene) return <MatchGirlEncounter key={run.matchGirl?.visit} run={run} onAction={onAction}/>;
  if (phase.shinigamiScene) return <ShinigamiEncounter run={run} onAction={onAction}/>;
  if (phase.storyCurio) return <StoryCurioEncounter run={run} scene={phase.storyCurio} onAction={onAction}/>;
  const { curioDraft } = phase;
  if (curioDraft) return <MileMarkerDraft options={curioDraft.options} onPick={pick => onAction(exploreRoom(curioDraft.room, true, pick))}/>;
  const { explored, event } = phase;
  const clearedBranchRoom = area.branchWon?.visitManually && area.branchWon.battle === area.battle ? area.branchWon.room : undefined;
  const roomCard = event?.cardOffer ?? (event?.reward ? [...run.deck].reverse().find(id => 'Found: ' + getCard(id).name === event.result) : undefined);
  const heal = Math.min(run.maxHp - run.hp, healingAmount(Math.ceil(run.maxHp * REST_FRACTION), run.character));
  const continuing = area.battle + 1 < area.battles.length ? area.approach !== undefined && battleNeedsRest(area.battles[area.battle + 1]) ? 'Face boss' : area.battles[area.battle + 1]?.villageStage === 'patrol' ? 'Village Patrol' : 'Next battle'
    : area.site.kind === 'capital' && isLastRegion(run.stop) ? 'Finish conquest' : 'Leave area';
  const finalArea = area.site.kind === 'capital' && isLastRegion(run.stop);
  const well = townWellId(run);
  const lift = fourthShadowLiftRef(run);
  const trail = kemorQuestMapRef(run);
  return <><LocalAreaMap paletteRegion={dailyMapRegion(run)} {...(well && { onTownWell: () => setWellOpen(true) })} key={area.battle} mapToolbar={mapToolbar} restRoom={area.restRoom} mapShops bonusShopRegion={run.bonusShopRegion} site={area.site} heading={finalArea ? PURGATORY_ARENA_TITLE : locationDisplayName(area.site.name)} battles={area.battles} clearedBranchRoom={clearedBranchRoom} interaction={{
    battle: area.battle,
    ...(area.approach !== undefined && { approach: area.approach }),
    visited: areaVisitedRooms(explored, phase.visited),
    travelledRooms: area.travelledRooms,
    onVisit: room => onAction(exploreRoom(room, (run.conquestVersion ?? 0) >= MILE_MARKER_DRAFT_CONQUEST_VERSION)),
  }} specialCurio={trail ? { id: trail.stageId, room: KEMOR_QUEST_ROOM, label: trail.label } : lift ? { id: lift.stageId, room: FORGE_LIFT_ROOM, label: FORGE_LIFT_NAME } : undefined} roomEvent={event} roomCard={roomCard} onRoomCardChoice={take => onAction({type:'roomReward',take})} passage={{ label: continuing, kind: area.battle + 1 < area.battles.length ? 'next' : 'exit',
    onProceed: () => onAction({ type: 'areaCamp', choice: 'continue', shopMap:true }) }} branchSeed={{ dailyKey: run.dailyKey, stop: run.stop, attempt: run.attempt, version: area.branchRules ?? run.conquestVersion, rulesVersion: run.conquestVersion, shortTrials: run.shortBattleTrials }} currentRoom={areaVisitedRooms(explored, phase.visited).at(-1)}>
    {run.localMaps && !area.branchRules && (run.conquestVersion ?? 0) < 7 && <small className="local-area-fork-hint">
      New skirmish routes start at the next area. This area's saved paths stay fixed.
    </small>}
    {(run.conquestVersion ?? 0) < 3 && !explored && !!heal && <Button variant="menu" onClick={() => onAction({ type: 'areaCamp', choice: 'rest' })}>
      Rest (+{heal} HP)
    </Button>}
  </LocalAreaMap>{well && wellOpen && <TownWellDialog gold={sinCurioGold(run)} result={run.townWellVisits?.[well]}
    onWish={amount => onAction({ type: 'townWish', amount })} onClose={() => setWellOpen(false)}/>}</>;
}
