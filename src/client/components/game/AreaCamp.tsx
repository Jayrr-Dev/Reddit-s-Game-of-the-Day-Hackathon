import { isLastRegion, PURGATORY_ARENA_TITLE, REST_FRACTION } from '../../../shared/game/conquestAreas';
import { areaVisitedRooms } from '../../../shared/game/areaMap';
import { healingAmount } from '../../../shared/game/character';
import type { RunAction, RunState } from '../../../shared/game/run';
import { Button } from '../ui/Button';
import { getCard } from '../../../shared/game/cards';
import { LocalAreaMap } from './LocalAreaMap';

/** Returns to the same map after battle and opens its optional visit points. */
export function AreaCamp({ run, onAction, mapToolbar }: { run: RunState; onAction: (action: RunAction) => void; mapToolbar?: HTMLElement | null | undefined }) {
  const { area, phase } = run;
  if (!area || phase.kind !== 'area-camp') return null;
  const { explored, event } = phase;
  const clearedBranchRoom = area.branchWon?.visitManually && area.branchWon.battle === area.battle ? area.branchWon.room : undefined;
  const roomCard = event?.cardOffer ?? (event?.reward ? [...run.deck].reverse().find(id => 'Found: ' + getCard(id).name === event.result) : undefined);
  const heal = Math.min(run.maxHp - run.hp, healingAmount(Math.ceil(run.maxHp * REST_FRACTION), run.character));
  const continuing = area.battle + 1 < area.battles.length ? area.approach !== undefined ? 'Face boss' : area.battles[area.battle + 1]?.villageStage === 'patrol' ? 'Village Patrol' : 'Next battle'
    : area.site.kind === 'capital' && isLastRegion(run.stop) ? 'Finish conquest' : 'Leave area';
  const finalArea = area.site.kind === 'capital' && isLastRegion(run.stop);
  return <LocalAreaMap key={area.battle} mapToolbar={mapToolbar} restRoom={area.restRoom} mapShops bonusShopRegion={run.bonusShopRegion} site={area.site} heading={finalArea ? PURGATORY_ARENA_TITLE : area.site.name} battles={area.battles} clearedBranchRoom={clearedBranchRoom} interaction={{
    battle: area.battle,
    ...(area.approach !== undefined && { approach: area.approach }),
    visited: areaVisitedRooms(explored, phase.visited),
    travelledRooms: area.travelledRooms,
    onVisit: room => onAction({ type: 'areaCamp', choice: 'explore', room, chooseReward:true, eventLibrary:true, shopMap:true, worldStock:true, curatedEvents:true, manualCurio:true }),
  }} roomEvent={event} roomCard={roomCard} onRoomCardChoice={take => onAction({type:'roomReward',take})} passage={{ label: continuing, kind: area.battle + 1 < area.battles.length ? 'next' : 'exit',
    onProceed: () => onAction({ type: 'areaCamp', choice: 'continue', shopMap:true }) }} branchSeed={{ dailyKey: run.dailyKey, stop: run.stop, attempt: run.attempt, version: area.branchRules ?? run.conquestVersion }} currentRoom={areaVisitedRooms(explored, phase.visited).at(-1)}>
    {run.localMaps && !area.branchRules && (run.conquestVersion ?? 0) < 7 && <small className="local-area-fork-hint">
      New skirmish routes start at the next area. This area's saved paths stay fixed.
    </small>}
    {(run.conquestVersion ?? 0) < 3 && !explored && !!heal && <Button variant="menu" onClick={() => onAction({ type: 'areaCamp', choice: 'rest' })}>
      Rest (+{heal} HP)
    </Button>}
  </LocalAreaMap>;
}
