import {
  currentDecksOnly,
  defaultBuild,
  isPlayerBuild,
  type PlayerBuild,
} from '../../shared/game/playerBuild';
import { isItemBag, type ItemBag } from '../../shared/game/items';

const key = (id?: string) => 'villain-run:build:' + (id ?? 'guest');
export function localBuild(id?: string): PlayerBuild {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key(id)) ?? 'null');
    if (isPlayerBuild(data)) return currentDecksOnly(data);
    if (data && typeof data === 'object' && 'build' in data && isPlayerBuild(data.build)) return currentDecksOnly(data.build);
  } catch { /* Ignore a missing or unreadable local save. */ }
  return defaultBuild();
}
export function localBuildItems(): ItemBag | undefined {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key()) ?? 'null');
    if (data && typeof data === 'object' && 'items' in data && isItemBag(data.items)) return data.items;
  } catch { /* Ignore a missing or unreadable local save. */ }
  return undefined;
}
export function storeBuild(build: PlayerBuild, id?: string, nextItems?: ItemBag) {
  const items = id ? undefined : nextItems ?? localBuildItems();
  localStorage.setItem(key(id), JSON.stringify(items ? { build, items } : build));
}
