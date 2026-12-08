import { isPlayerViewEnabled, playerViewRequest } from './playerView';
// ===================================================================
// API CLIENT
// Typed wrappers around fetch for every /api route. Components and hooks
// call these instead of fetch so URLs and response types live in one place.
// ===================================================================

import type { ConquestFlag, EndlessRunFlag } from '../../shared/game/features';
import type { AppleQuestStage } from '../../shared/game/ringShop';
import type { ShopApple } from '../../shared/game/items';
import type {
  BuyRingRequest,
  BuyRingResponse,
  RingShopResponse,
  ApiErrorResponse,
  FinishRunRequest,
  FinishRunResponse,
  InitResponse,
  ProfileResponse,
  UseItemRequest,
  UseItemResponse,
  DiscardItemResponse,
  OpenBoxResponse,
  LeaderboardResponse,
  EndlessProgressResponse,
  ShareScoreRequest,
  ShareScoreResponse,
  SaveUnitStatsRequest,
  SaveUnitStatsResponse,
  StartRunResponse,
} from '../../shared/types/api';

// --- HELPERS ---

/** True when a parsed body is the server's error shape. */
const isApiError = (body: unknown): body is ApiErrorResponse =>
  typeof body === 'object' &&
  body !== null &&
  'status' in body &&
  body.status === 'error';

/** Performs a request and throws a readable error on any failure. */
const request = async <TResponse>(
  path: string,
  init?: RequestInit
): Promise<TResponse> => {
  const response = await fetch(path, playerViewRequest(init));
  const body: unknown = await response.json();
  if (!response.ok || isApiError(body)) {
    throw new Error(
      isApiError(body) ? body.message : `HTTP ${response.status}`
    );
  }
  // The server types this route with the same shared contract.
  return body as TResponse;
};

/** Sends a JSON POST. */
const postJson = <TResponse>(path: string, payload?: unknown) =>
  request<TResponse>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload ?? {}),
  });

/** Include the current test shop visit when opening the normal Hell Coffin. */
function albumProfilePath(accountId: string): string {
  if (isPlayerViewEnabled()) return '/api/profile';
  let visit: string | null = null;
  try { visit = sessionStorage.getItem('villain-arc:test-shop:' + accountId); } catch { /* Storage is optional. */ }
  return '/api/profile?album=1' + (visit ? '&testVisit=' + encodeURIComponent(visit) : '');
}

// --- ROUTES ---
export const apiClient = {
  ringShop: (testVisit?: string) => request<RingShopResponse>('/api/shop/rings' + (testVisit ? '?testVisit=' + encodeURIComponent(testVisit) : ''), { cache: 'no-store' }),
  completeAppleQuest: (stage: AppleQuestStage) => postJson<Pick<ProfileResponse, 'items'> & { cardId: 'goldenApple' | 'enchantedGoldenApple' }>('/api/shop/apple-quest/complete', { stage }),
  offerApple: (itemId: ShopApple, testVisit?: string) => postJson<Pick<ProfileResponse, 'items'> & { shop?: RingShopResponse }>('/api/shop/apple', { itemId, ...(testVisit && { testVisit }) }),
  buyRing: (payload: BuyRingRequest) => postJson<BuyRingResponse>('/api/shop/rings/buy', payload),
  profile: (albumAccountId?: string) => request<ProfileResponse>(albumAccountId ? albumProfilePath(albumAccountId) : '/api/profile', { cache: 'no-store' }),
  saveProfile: (build: import('../../shared/game/playerBuild').PlayerBuild) => postJson<{saved:boolean}>('/api/profile',build),
  respecSkills: (build: import('../../shared/game/playerBuild').PlayerBuild) =>
    postJson<{ build: import('../../shared/game/playerBuild').PlayerBuild; items: import('../../shared/game/items').ItemBag }>('/api/profile/respec-skills', build),
  useItem: (payload: UseItemRequest) => postJson<UseItemResponse>('/api/profile/use-item', payload),
  discardItem: (payload: UseItemRequest) => postJson<DiscardItemResponse>('/api/profile/discard-item', payload),
  openPandoraBox: () => postJson<OpenBoxResponse>('/api/profile/open-box', {}),
  init: () => request<InitResponse>('/api/init'),
  leaderboard: () => request<LeaderboardResponse>('/api/leaderboard'),
  shareScore: (payload: ShareScoreRequest) => postJson<ShareScoreResponse>('/api/share/score', payload),
  startRankedDaily: (starter: import('../../shared/game/starters').StarterName, picks: number[], bringCards: string[]) => postJson<StartRunResponse>('/api/daily-ranked/start', { starter, picks, bringCards }),
  startRun: (testVisit?: string, bringCards?: string[], starter?: import('../../shared/game/starters').StarterName) => postJson<StartRunResponse>('/api/run/start', { testVisit, bringCards, starter }),
  progress: (payload: FinishRunRequest) => postJson<{ saved: boolean; sealAction?: import('../../shared/game/run').SealHexBoxAction; albumAction?: import('../../shared/game/storyCurioAlbumTransfer').CurioAlbumTransferAction }>('/api/run/progress', payload),
  startEndlessRewards: (number: number) => postJson<import('../../shared/game/endlessPayout').EndlessRewardStart>('/api/endless/start', { number }),
  saveEndlessRewards: (payload: { runId: string; actions: FinishRunRequest['actions']; draftMoves: import('../../shared/game/endlessPayout').EndlessDraftMove[] }) =>
    postJson<EndlessProgressResponse>('/api/endless/progress', payload),
  finishRun: (payload: FinishRunRequest & { localRecovery?: import('../../shared/game/runSave').LocalRecoveryBaseline }) =>
    postJson<FinishRunResponse>('/api/run/finish', payload),
  transferCurioAlbum: (payload: FinishRunRequest & { transfer: import('../../shared/game/storyCurioAlbumTransfer').CurioAlbumTransferAction }) =>
    postJson<{ action: import('../../shared/game/storyCurioAlbumTransfer').CurioAlbumTransferAction }>('/api/run/curio-album', payload),
  openHexBox: (payload: import('../../shared/game/hexBox').HexBoxRequest) =>
    postJson<import('../../shared/game/hexBox').HexBoxResponse>('/api/run/hex-box', payload),
  claimBossRecovery: (payload: { runId: string; cardId: import('../../shared/game/cards').CardId | null }) =>
    postJson<{ cardId: import('../../shared/game/cards').CardId | null }>('/api/run/recovery', payload),
  saveFeatureFlags: (flags: ConquestFlag) => postJson<ConquestFlag>('/api/admin/feature-flags', flags),
  saveEndlessRun: (flags: EndlessRunFlag) => postJson<EndlessRunFlag>('/api/admin/endless-run', flags),
  saveUnitStats: (payload: SaveUnitStatsRequest) =>
    postJson<SaveUnitStatsResponse>('/api/admin/unit-stats', payload),
};
/** Read a bundled audio asset for gapless Web Audio playback. */
export async function readAudioAsset(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Map audio unavailable');
  return response.arrayBuffer();
}
