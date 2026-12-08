import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { DECKSET_EXPANSION_CARD_IDS, type CardId } from '../src/shared/game/cards.ts';
import { decksetOwnerOf } from '../src/shared/game/decksetCatalog.ts';

const seen = new Map<string, CardId>();
const missing = new Map<string, CardId[]>();
const invalid: string[] = [];
let ready = 0;

/** Use the same filename convention as CardArtwork, with no fallback counted as original. */
function illustrationOf(id: CardId) {
  const stem = id.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
  return new URL('../src/client/assets/table/illustrations/card-illustration-' + stem + '.webp', import.meta.url);
}

/** Use the WebP header to detect incorrect files, mislabeled formats, and tiny exports. */
function hasStandardWebpSize(bytes: Buffer): boolean {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') return false;
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8X' && bytes.length >= 30) {
    return bytes.readUIntLE(24, 3) + 1 === 560 && bytes.readUIntLE(27, 3) + 1 === 315;
  }
  if (chunk === 'VP8 ' && bytes.length >= 30) {
    return (bytes.readUInt16LE(26) & 0x3fff) === 560 && (bytes.readUInt16LE(28) & 0x3fff) === 315;
  }
  if (chunk === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
    const size = bytes.readUInt32LE(21);
    return (size & 0x3fff) + 1 === 560 && ((size >>> 14) & 0x3fff) + 1 === 315;
  }
  return false;
}

for (const id of DECKSET_EXPANSION_CARD_IDS) {
  const path = illustrationOf(id);
  if (!existsSync(path)) {
    const set = decksetOwnerOf(id) ?? 'unassigned';
    missing.set(set, [...(missing.get(set) ?? []), id]);
    continue;
  }
  const bytes = readFileSync(path);
  const hash = createHash('sha256').update(bytes).digest('hex');
  const previous = seen.get(hash);
  if (!hasStandardWebpSize(bytes)) invalid.push(id + ': expected a 560 x 315 WebP');
  else if (previous) invalid.push(id + ': same image as ' + previous);
  else ready++;
  seen.set(hash, id);
}

console.log(ready + '/' + DECKSET_EXPANSION_CARD_IDS.length + ' expansion cards have distinct 560 x 315 art');
for (const issue of invalid) console.error(issue);
for (const [set, ids] of missing) {
  console.log(set + ': ' + ids.length + ' missing' + (process.argv.includes('--list') ? ' (' + ids.join(', ') + ')' : ''));
}
if (invalid.length || (process.argv.includes('--strict') && missing.size)) process.exitCode = 1;

