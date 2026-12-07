import { bossRecoveryDeck, isBossRecoveryRunId } from './bossRecovery.ts';
import { issuedLocalRunVersion, localRunId } from './conquestAreas.ts';
import type { RunAction } from './run.ts';
import { restoreLoggedRun } from './runSave.ts';

/** Reuse an existing localhost-only browser save when the preview server lost its
 * in-memory baseline. This does not register a normal wallet/score/profile run. */
export function restoredPreviewRecovery(day: string, runId: string, baseline: unknown, actions: readonly RunAction[]) {
  const version = issuedLocalRunVersion(runId);
  const receipt = runId.slice(runId.indexOf(':') + 1);
  if (version === undefined || !isBossRecoveryRunId(receipt) || localRunId(version, receipt) !== runId ||
      !baseline || typeof baseline !== 'object' || !actions.length ||
      !('profile' in baseline) || !('initialRings' in baseline) || !('attempt' in baseline)) return;

  const log = JSON.stringify({
    profile: baseline.profile, initialRings: baseline.initialRings, attempt: baseline.attempt,
    traitRuleVersion: 10, actions,
  });
  const saved = restoreLoggedRun(day, { length: 1, key: () => null,
    getItem: key => key === 'villain-arc:run:' + day ? log : null,
    setItem: () => { /* The original browser save is not written or replaced. */ },
  }, true);

  if (saved.profile?.id !== runId || saved.profile.conquestVersion !== version || saved.run.earnedNextStashBoon ||
      saved.run.sealedHexCards?.length) return;
  const deck = bossRecoveryDeck(saved.run);
  if (deck) return { run: saved.run, receipt, deck };
}
