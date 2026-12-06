import { createHash, randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';

const hash = (payload: string) => createHash('sha256').update(payload).digest('hex');
const missing = (error: unknown) => !!error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT';

export type LocalPreviewStateStore<T> = {
  readonly saved: T | undefined;
  save(state: T, previous: T): void;
};

/** Both options are explicit. Other preview ports keep their ordinary disposable state. */
export function localPreviewStateFile(port: number | undefined, env: NodeJS.ProcessEnv): string | undefined {
  const directory = env.VILLAIN_RUN_PREVIEW_STATE_DIR;
  const forPort = env.VILLAIN_RUN_PREVIEW_STATE_PORT;
  if (!directory || !forPort || !port || String(port) !== forPort) return;
  if (!isAbsolute(directory)) throw new Error('Villain Run preview state directory must be an absolute path.');
  return join(directory, 'preview-' + port + '.json');
}

function atomicWrite(file: string, contents: string) {
  mkdirSync(dirname(file), { recursive: true });
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    const descriptor = openSync(temp, 'wx', 0o600);
    try {
      writeFileSync(descriptor, contents, 'utf8');
      fsyncSync(descriptor);
    } finally { closeSync(descriptor); }
    // The prior file is never opened for writing. The rename replaces it as a unit.
    renameSync(temp, file);
  } catch (error) {
    try { unlinkSync(temp); } catch { /* There may be no temporary file to remove. */ }
    throw error;
  }
}

/** A malformed or unreadable save fails closed rather than silently replacing progress. */
export function openLocalPreviewState<T>(file: string, port: number, decode: (value: unknown) => T | undefined): LocalPreviewStateStore<T> {
  let saved: T | undefined;
  let savedPayload: string | undefined;
  try {
    const raw: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (!raw || typeof raw !== 'object' || !('version' in raw) || raw.version !== 1 ||
        !('port' in raw) || raw.port !== port || !('payload' in raw) || typeof raw.payload !== 'string' ||
        !('digest' in raw) || raw.digest !== hash(raw.payload)) throw new Error('Invalid preview state envelope.');
    saved = decode(JSON.parse(raw.payload));
    if (saved === undefined) throw new Error('Invalid preview state contents.');
    savedPayload = raw.payload;
  } catch (error) {
    if (!missing(error)) throw new Error('Could not restore Villain Run preview state; the existing file was preserved.', { cause: error });
  }
  return {
    get saved() { return saved; },
    save(state, previous) {
      const payload = JSON.stringify(state);
      if (payload === (savedPayload ?? JSON.stringify(previous))) return;
      atomicWrite(file, JSON.stringify({ version: 1, port, digest: hash(payload), payload }));
      savedPayload = payload;
      saved = state;
    },
  };
}
