import { PLAYER_VIEW_HEADER } from '../../shared/game/features';

const STORAGE_KEY = 'villain-run:player-view';
let enabled = false;
try { enabled = sessionStorage.getItem(STORAGE_KEY) === '1'; } catch { /* Session only. */ }

export const isPlayerViewEnabled = () => enabled;

export function setPlayerViewEnabled(value: boolean) {
  enabled = value;
  try {
    if (value) sessionStorage.setItem(STORAGE_KEY, '1');
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch { /* The current page can still switch views. */ }
}

export function playerViewRequest(init?: RequestInit): RequestInit | undefined {
  if (!enabled) return init;
  const headers = new Headers(init?.headers);
  headers.set(PLAYER_VIEW_HEADER, '1');
  return { ...init, headers };
}
