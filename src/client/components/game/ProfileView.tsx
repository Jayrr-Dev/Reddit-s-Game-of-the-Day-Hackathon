import { useEffect, useState } from 'react';
import type { ActiveQuestline } from '../../../shared/game/activeQuestlines';
import type { CarryCard } from '../../../shared/game/carryCards';
import { ringInventory, type ShopRingId } from '../../../shared/game/ringShop';
import type { BagLayout } from '../../../shared/game/bagLayout';
import { type RingProgress } from '../../../shared/game/character';
import {
  characterEdit,
  profileRun,
  type PlayerBuild,
} from '../../../shared/game/playerBuild';
import {
  runReducer,
  type RunAction,
} from '../../../shared/game/run';
import {
  starterDeck,
  starterNames,
  validStarter,
} from '../../../shared/game/starters';
import type { InitResponse, ShopReward } from '../../../shared/types/api';
import { MysteryReveal } from './menu/MysteryReveal';
import { respecBuildSkills } from '../../../shared/game/skillRespec';
import { getItem, itemQuantity, RESPEC_ITEM } from '../../../shared/game/items';
import { useInventoryLayout } from '../../hooks/useInventoryLayout';
import { usePlayerItems } from '../../hooks/usePlayerItems';
import { apiClient } from '../../lib/apiClient';
import { localBuild, storeBuild } from '../../lib/playerBuild';
import { Button } from '../ui/Button';
import { ProfileDeck, ProfileStrip, ProfileStats, ProfileQuestlines, type StoryTotals } from './profileParts';
import { AlbumPanel } from './inventory/AlbumPanel';
import { InventoryPanel } from './inventory/InventoryPanel';
import type { InventorySlot } from '../../../shared/game/inventory';
import { RunCharacterSheet } from './RunCharacterSheet';

export function ProfileView({
  data,
  rings,
  onClose,
  testJewelry = [],
}: {
  data: InitResponse;
  rings?: RingProgress | undefined;
  onClose: () => void;
  testJewelry?: readonly ShopRingId[];

}) {
  const [build, setBuild] = useState<PlayerBuild>(() =>
    localBuild(data.accountId)
  );
  const [wins, setWins] = useState(data.lifetimeWins ?? 0);
  const [activeQuestlines, setActiveQuestlines] = useState<ActiveQuestline[]>([]);
  const [lifetimeStats, setLifetimeStats] = useState<StoryTotals>();
  const [xpStartWins, setXpStartWins] = useState(data.xpStartWins);
  const [bonusXp, setBonusXp] = useState(data.bonusXp);
  const [shopRings, setShopRings] = useState<ShopRingId[]>([]);
  const [carry, setCarry] = useState<CarryCard[]>([]);
  const [testActions, setTestActions] = useState<RunAction[]>([]);
  const [testBag, setTestBag] = useState<BagLayout>();
  const [gold, setGold] = useState(data.gold ?? 0);
  const [loading, setLoading] = useState(!!data.accountId);
  const [saving, setSaving] = useState(false);
  const [respeccingSkills, setRespeccingSkills] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const { items, setItems, spend, discard } = usePlayerItems(data.accountId);
  // --- PANDORA'S BOX OPENING ---
  const [boxReward, setBoxReward] = useState<ShopReward>();
  const [openingBox, setOpeningBox] = useState(false);
  useEffect(() => {
    if (!data.accountId) return;
    let live = true;
    setLoading(true);
    setLoadError(false);
    setError('');
    apiClient
      .profile(data.accountId)
      .then((result) => {
        if (live) {
          setBuild(result.build);
          setWins(result.wins);
          setLifetimeStats(result.lifetimeStats);
          setActiveQuestlines(result.activeQuestlines ?? []);
          setXpStartWins(result.xpStartWins);
          setBonusXp(result.bonusXp);
          setGold(result.gold);
          setShopRings(result.shopRings);
          setCarry(result.carryCards ?? []);
          setItems(result.items);
        }
      })
      .catch(() => {
        if (live) {
          setError('Your profile could not be loaded.');
          setLoadError(true);
        }
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [data.accountId, retry, setItems]);
  const run = profileRun(data.dailyKey, { wins, xpStartWins, bonusXp, shopRings, rings }, build.character);
  const usesTestBag = testJewelry.length > 0;
  const temporary = ringInventory(testJewelry).filter(item => !run.character.inventory.some(real => real.id === item.id));
  const character = temporary.length ? testActions.reduce(runReducer, { ...run, character: {
    ...run.character, inventory: [...run.character.inventory, ...temporary],
  } }).character : run.character;
  const { layout: bagLayout, onLayout: updateBagLayout } = useInventoryLayout(
    { character, bag: items },
    usesTestBag ? testBag ?? build.bag : build.bag,
    !loading && !loadError,
    (bag) => usesTestBag ? setTestBag(bag) : setBuild(previous => ({ ...previous, bag })),
  );
  const name = build.selected;
  const cards = build.decks[name] ?? starterDeck(name);
  const valid = validStarter(name, cards);
  const decksValid = Object.entries(build.decks).every(([key, deck]) =>
    starterNames.some((style) => style === key && validStarter(style, deck))
  );
  async function save() {
    if (!valid || saving || respeccingSkills) return;
    setSaving(true);
    setError('');
    try {
      if (data.accountId) await apiClient.saveProfile(build);
      else storeBuild(build);
      onClose();
    } catch {
      setError('Could not save your changes. Try again.');
    } finally {
      setSaving(false);
    }
  }
  function changeCharacter(action: RunAction) {
    if (!characterEdit(action) || action.type === 'skillPath' || respeccingSkills) return;
    if (temporary.length && (action.type === 'equipItem' || (action.type === 'discardItem' && temporary.some(item => item.id === action.itemId)))) {
      setTestActions(previous => [...previous, action]);
      return;
    }
    const priced = action.type === 'buySkill' ? { ...action, currentProfilePrice: true as const } : action;
    setBuild((previous) => {
      const current = profileRun(data.dailyKey, { wins, xpStartWins, bonusXp, shopRings, rings }, previous.character);
      return runReducer(current, action) === current
        ? previous
        : { ...previous, character: [...previous.character, priced] };
    });
  }
  /** Spends a Tome of Regret (free for admins, checked by the server), then refunds every trait node. */
  async function respec() {
    setError('');
    if (!(await spend(RESPEC_ITEM)))
      return setError(`Could not use the ${itemName}. Try again.`);
    setBuild((previous) => ({
      ...previous,
      // A respec refunds every node and lifts the Save traits lock.
      character: previous.character.filter((a) => a.type !== 'setTraitNode' && a.type !== 'saveTraits'),
    }));
  }
  async function respecSkills() {
    if (respeccingSkills || saving || !valid || !decksValid) return;
    setRespeccingSkills(true);
    setError('');
    try {
      const result = data.accountId
        ? await apiClient.respecSkills(build)
        : respecBuildSkills(build, items, character);
      if (!result.build || !result.items) {
        setError('A Tome of Regret and allocated skills are required.');
        return;
      }
      if (!data.accountId) storeBuild(result.build, undefined, result.items);
      setBuild(result.build);
      setItems(result.items);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not respec skills. Try again.');
    } finally {
      setRespeccingSkills(false);
    }
  }
  /** Destroys a trashed stack: consumables on the server, jewelry through the saved build. */
  async function trash(stack: InventorySlot) {
    setError('');
    if (stack.kind === 'jewelry') return changeCharacter({ type: 'discardItem', itemId: stack.id });
    if (stack.kind === 'item' && !(await discard(stack.id)))
      setError(`Could not trash the ${stack.name}. Try again.`);
  }
  /** OPEN BOX: the server opens one Pandora's Box from the bag, then the reveal plays. */
  async function openBox() {
    if (!data.accountId || openingBox) return;
    setOpeningBox(true);
    setError('');
    try {
      const result = await apiClient.openPandoraBox();
      setItems(result.items);
      setGold(result.gold);
      setBoxReward(result.reward);
      // Jewelry and cards land in the shop wallet; reload them quietly for the Equipment and Hell Coffin tabs.
      const profile = await apiClient.profile(data.accountId);
      setShopRings(profile.shopRings);
      setCarry(profile.carryCards ?? []);
    } catch {
      setError("Could not open the Pandora's Box. Try again.");
    } finally {
      setOpeningBox(false);
    }
  }
  const { name: itemName, pluralName, icon } = getItem(RESPEC_ITEM);
  const respecItem = {
    name: itemName,
    pluralName,
    icon,
    owned: itemQuantity(items, RESPEC_ITEM),
    isFree: data.isAdmin,
  };
  /** Saves the build when it is valid, then leaves; a failed save keeps the sheet open. */
  async function leave() {
    if (respeccingSkills) return;
    if (!valid || !decksValid) return onClose();
    await save();
  }

  // --- LOADING AND LOAD ERRORS ---
  if (loading || loadError)
    return (
      <main className="profile-view">
        <header>
          <h1>Profile</h1>
        </header>
        {loading ? (
          <p>Loading character…</p>
        ) : (
          <Button variant="menu" onClick={() => setRetry(retry + 1)}>
            Retry
          </Button>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <Button variant="menu" onClick={onClose}>
            Back
          </Button>
        </footer>
      </main>
    );

  // --- CHARACTER SHEET, OPENING ON THE PROFILE TAB ---
  return (<>
    <RunCharacterSheet
      character={character}
      onAction={changeCharacter}
      onRespec={() => void respec()}
      respecItem={respecItem}
      skillRespec={{ item: { ...respecItem, isFree: false }, pending: respeccingSkills || saving || !valid || !decksValid, onConfirm: () => void respecSkills() }}
      album={<AlbumPanel cards={carry} />}
      equipmentBelt={bagLayout?.belt}
      inventory={
        <InventoryPanel
          owner={{ character, bag: items }}
          layout={bagLayout}
          onLayout={updateBagLayout}
          onTrash={(stack) => void trash(stack)}
          onOpenBox={data.accountId && !usesTestBag ? () => void openBox() : undefined}
        />
      }
      onClose={() => void leave()}
      profile={
        <>
          {temporary.length > 0 && <p className="text-xs text-ink-muted">Test jewelry does not transfer to the Campaign. Reopen the Shop to reset.</p>}
          <ProfileStrip username={data.username} wins={wins} gold={gold} bestScore={data.bestScoreToday ?? 0} />
          <ProfileStats level={character.level} cards={cards.length} totals={lifetimeStats} />
          <ProfileQuestlines quests={activeQuestlines} items={items} />
          <ProfileDeck title="Starter deck" note="Choose the deck for your next story run." cards={cards}>
            <div className="profile-classes">
              {starterNames.map((style) => (
                <Button
                  key={style}
                  variant={style === name ? 'menuPrimary' : 'menu'}
                  aria-pressed={style === name}
                  onClick={() => setBuild({ ...build, selected: style })}
                >
                  {style}
                </Button>
              ))}
            </div>
          </ProfileDeck>
          {saving && <p role="status">Saving…</p>}
          {error && <p role="alert">{error}</p>}
        </>
      }
    />
    {boxReward && <MysteryReveal reward={boxReward} onClose={() => setBoxReward(undefined)} />}
  </>);
}
