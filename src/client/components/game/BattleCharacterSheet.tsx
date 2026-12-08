// --- BATTLE CHARACTER SHEET ---
// The character sheet opened from the portrait mid-fight. It adds the
// same Profile and Inventory tabs the menu's Profile page has, so the
// sheet looks and works the same everywhere.
import { useContext, type ComponentProps } from 'react';
import type { RunArtifactId } from '../../../shared/game/hellArtifacts';
import type { PandoraArtifact } from '../../../shared/game/pandoraArtifacts';
import { RunArtifacts } from './RunArtifacts';
import type { CurioArtifactView } from '../../../shared/game/storyCurioArtifacts';
import type { CardId } from '../../../shared/game/cards';
import type { InventorySlot } from '../../../shared/game/inventory';
import { useSavedBag } from '../../hooks/useSavedBag';
import { useInventoryLayout } from '../../hooks/useInventoryLayout';
import { PlayerName } from '../../lib/playerName';
import { InventoryPanel } from './inventory/InventoryPanel';
import { AlbumPanel } from './inventory/AlbumPanel';
import { ProfileDeck, ProfileQuestlines, ProfileStrip, ProfileStats } from './profileParts';
import { RunCharacterSheet } from './RunCharacterSheet';
import type { RespecItem } from './RespecDialog';
import { getItem, itemQuantity, RESPEC_ITEM, type ItemBag, type ItemId } from '../../../shared/game/items';
import type { RespecTarget, RunAction, RunState } from '../../../shared/game/run';
import type { QuestProgressRow } from '../../../shared/game/activeRunQuestlines';
import type { RunStats } from '../../../shared/game/run';
import { hasRunGuardExpansion } from '../../../shared/game/guardExpansionAvailability';
import { runOverburden } from '../../../shared/game/overburden';
import type { RunCurseView } from '../../../shared/game/runCurses';

type Props = Omit<ComponentProps<typeof RunCharacterSheet>, 'profile' | 'deck' | 'inventory' | 'equipmentBelt' | 'album'> & {
  /** Safe stops allow packing the backpack; otherwise only belt cells can move. */
  allowRepack?: boolean;
  /** The deck in this fight, listed on the Deck tab. */
  deck: readonly CardId[];
  usesSpent?: import('../../../shared/game/types').UsesSpent | undefined;
  training?: boolean;
  runQuests?: readonly QuestProgressRow[] | undefined;
  runStats?: RunStats | undefined;
  /** Active Campaign snapshot for loot at risk. */
  run?: RunState | undefined;
  artifacts?: readonly RunArtifactId[] | undefined;
  /** Named event artifacts and Curio relics carried this run. */
  curioArtifacts?: readonly CurioArtifactView[] | undefined;
  standaloneArtifacts?: boolean;
  pandoraArtifact?: PandoraArtifact | undefined;
  /** Story runs only: the run's active curses for the Profile tab. */
  curses?: readonly RunCurseView[] | undefined;
  /** Story runs only: Tomes of Regret left for an in-run respec. */
  runTomes?: number | undefined;
};

// --- IN-RUN RESPEC ---
/** Trait and skill Respec controls that spend one of the run's Tomes through the run log. */
const runRespecProps = (owned: number, onAction: (action: RunAction) => void) => {
  const { name, pluralName, icon } = getItem(RESPEC_ITEM);
  const item: RespecItem = { name, pluralName, icon, owned, isFree: false };
  const respec = (target: RespecTarget) => onAction({ type: 'respec', target });
  return {
    respecItem: item,
    onRespec: () => respec('traits'),
    skillRespec: { item, pending: false, onConfirm: () => respec('skills') },
  };
};

/** Run character sheet plus the Profile and Inventory tabs. */
export const BattleCharacterSheet = ({ deck, usesSpent, artifacts, curioArtifacts, pandoraArtifact, standaloneArtifacts = false, training = false, allowRepack = training, runStats, runQuests, runTomes, curses, run, ...sheet }: Props) => {
  const username = useContext(PlayerName);
  const { ready, items, discard, layout: savedLayout, setLayout, carryCards, wins, gold, lifetimeStats, activeQuestlines } = useSavedBag(training);
  const { character, onAction } = sheet;
  const loot = !training && run ? runOverburden(run) : undefined;
  const bag: ItemBag = { ...items };
  for (const id of Object.keys(loot?.pendingItems ?? {}) as ItemId[]) {
    const pending = itemQuantity(loot?.pendingItems ?? {}, id);
    if (pending > 0) bag[id] = itemQuantity(items, id) + pending;
  }
  const { layout, onLayout } = useInventoryLayout({ character, bag }, savedLayout, ready, setLayout);

  /** Jewelry is dropped from the character; consumables from the saved bag. */
  const trash = (stack: InventorySlot) => {
    if (stack.kind === 'jewelry') onAction({ type: 'discardItem', itemId: stack.id });
    else if (stack.kind === 'item' && itemQuantity(loot?.pendingItems ?? {}, stack.id) === 0) void discard(stack.id);
  };

  return (
    <RunCharacterSheet
      {...sheet}
      {...(!training && runTomes !== undefined && runRespecProps(runTomes, onAction))}
      allowFreeSkillRefund={training}
      legacySkirmisher={!training && !!run && !hasRunGuardExpansion(run)}
      equipmentBelt={layout?.belt}
      profile={
        <>
          <ProfileStrip username={username} wins={wins} gold={gold} />
          <ProfileStats level={character.level} vitals={sheet.vitals} cards={deck.length} run={runStats} totals={lifetimeStats} practice={training} curses={training ? undefined : curses} />
          {!training && <ProfileQuestlines quests={activeQuestlines} items={items} runQuests={runQuests} />}
          <RunArtifacts artifacts={artifacts} curio={curioArtifacts} pandoraArtifact={pandoraArtifact} standalone={standaloneArtifacts} />
        </>
      }
      deck={
        <ProfileDeck compact title={training ? 'Training deck' : 'Deck in this fight'}
          note={training ? 'The cards in your current practice deck.' : 'Every card you carry into this battle.'} cards={deck} usesSpent={usesSpent} />
      }
      album={<AlbumPanel cards={carryCards} />}
      inventory={
        <InventoryPanel
          owner={{ character, bag }}
          atRisk={loot?.atRisk}
          pendingItems={loot?.pendingItems}
          layout={layout}
          allowRepack={allowRepack}
          onLayout={onLayout}
          onTrash={trash}
        />
      }
    />
  );
};
