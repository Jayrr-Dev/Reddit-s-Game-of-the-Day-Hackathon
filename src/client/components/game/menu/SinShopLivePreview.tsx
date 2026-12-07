import { useState } from 'react';
import { WORLD_CURSES } from '../../../../shared/game/worldCurses';
import { implementedEquipment } from '../../../../shared/game/equipmentCatalog';
import { LATEST_CONQUEST_VERSION } from '../../../../shared/game/conquestAreas';
import { hashSeed } from '../../../../shared/game/rng';
import { blacksmithForgeTargets, createRun, runReducer, type RunAction, type RunState } from '../../../../shared/game/run';
import { rollRoamingSlothStock, rollSinCurioStock, type SinCurioScene } from '../../../../shared/game/sinCurios';
import { SinCurio } from '../SinCurio';

// --- PREVIEW RUN ---
const PREVIEW_GOLD = 400;

/**
 * A throwaway run standing at a roadside Sin shop, stocked so every service has
 * something to act on: spare Gold, a Curse, one imbued card, missing HP and found gear.
 */
function previewRun(sin: SinCurioScene): RunState {
  const fresh = createRun('roadside-preview:' + sin, undefined, 0, 0, [], undefined, 1, undefined, false, LATEST_CONQUEST_VERSION);
  const atSloth: RunState = { ...fresh, storyCurioGold: PREVIEW_GOLD, phase: { kind: 'sin-curio', sin: 'sloth', offers: [], explored: 1 } };
  const imbued = runReducer(atSloth, { type: 'sinService', service: 'imbue', index: blacksmithForgeTargets(atSloth)[0] ?? 0 });
  const gear = implementedEquipment.filter(item => !fresh.character.inventory.some(owned => owned.id === item.id)).slice(0, 4);
  const offers = sin === 'sloth' ? rollRoamingSlothStock(PREVIEW_GOLD, hashSeed('roadside-preview'))
    : rollSinCurioStock(sin, PREVIEW_GOLD, hashSeed('roadside-preview'), true, true, fresh.deck);
  return {
    ...fresh, storyCurioGold: PREVIEW_GOLD, hp: Math.ceil(fresh.maxHp / 3),
    ...(imbued.deckImbues && { deckImbues: imbued.deckImbues }),
    storyCurioCurses: [WORLD_CURSES[0]!.id],
    character: { ...fresh.character, inventory: [...fresh.character.inventory, ...gear.map(item => ({ id: item.id, name: item.name, slot: item.slot }))] },
    phase: { kind: 'sin-curio', sin, offers, explored: 1, roadside: true },
  };
}

// --- COMPONENT ---
/** The real roadside shop, playable in the admin Events library; leaving closes the preview. */
export function SinShopLivePreview({ sin, onClose }: { sin: SinCurioScene; onClose: () => void }) {
  const [run, setRun] = useState(() => previewRun(sin));
  const act = (action: RunAction) => {
    if (action.type === 'sinCurioExit') return onClose();
    setRun(current => runReducer(current, action));
  };
  return <div className="relative flex h-full w-full flex-col overflow-hidden"><SinCurio run={run} onAction={act}/></div>;
}
