import { execFileSync } from 'node:child_process';
import { readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SLOTS = new Map([
  ['inn', 'wayside-inn-backdrop'],
  ['forge', 'gar-fireforge-backdrop'],
]);
const QUALITY_STEPS = [89, 85, 81];
const TARGET_BYTES = 320 * 1024;
const MAX_BYTES = 450 * 1024;

async function run() {
  const [slot, input, option, ...extra] = process.argv.slice(2);
  const stem = SLOTS.get(slot);
  if (!stem || !input || (option && option !== '--dry-run') || extra.length) {
    throw new Error('Usage: npm run backdrop:replace -- <inn|forge> "<source-image>" [--dry-run]');
  }

  const destination = path.join(ROOT, 'src', 'client', 'assets', 'terrain', stem + '.webp');
  const source = await realpath(input);
  if (source.toLowerCase() === (await realpath(destination)).toLowerCase()) {
    throw new Error('Choose the approved original image, not the active game asset.');
  }
  const decoder = sharp(source, { limitInputPixels: 32_000_000 });
  const metadata = await decoder.metadata();
  if (!['png', 'jpeg', 'webp'].includes(metadata.format) || (metadata.pages ?? 1) !== 1) {
    throw new Error('Use a single-frame PNG, JPEG, or WebP.');
  }

  const canReuse = metadata.format === 'webp'
    && metadata.width <= 1920 && metadata.height <= 1200
    && (metadata.orientation ?? 1) === 1
    && !metadata.exif && !metadata.icc && !metadata.iptc && !metadata.xmp;
  const sourceBytes = canReuse ? await readFile(source) : undefined;
  let output = sourceBytes && sourceBytes.length <= TARGET_BYTES
    ? { data: sourceBytes, info: { width: metadata.width, height: metadata.height, size: sourceBytes.length } }
    : undefined;
  for (const quality of output ? [] : QUALITY_STEPS) {
    output = await decoder.clone().autoOrient()
      .resize({ width: 1920, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 6 }).toBuffer({ resolveWithObject: true });
    if (output.info.size <= TARGET_BYTES) break;
  }
  const { width, height, size } = output.info;
  if (size > MAX_BYTES) throw new Error('The art did not meet the 450 KiB limit; export a lighter source.');
  if (width < 960 || width < height) console.warn('Check the crop: a wide source of at least 960 px is recommended.');
  const summary = slot + ': ' + width + 'x' + height + ', ' + (size / 1024).toFixed(1) + ' KiB';
  if (option === '--dry-run') {
    console.log(summary + ' (no files changed)');
    return;
  }

  const previous = await readFile(destination);
  const staging = destination + '.' + process.pid + '.tmp';
  try {
    await writeFile(staging, output.data, { flag: 'wx' });
    await rename(staging, destination);
    try {
      execFileSync(process.execPath, ['scripts/generate-image-placeholders.mjs', '--only', stem], {
        cwd: ROOT, stdio: 'inherit',
      });
    } catch (error) {
      await writeFile(staging, previous);
      await rename(staging, destination);
      throw error;
    }
  } finally {
    await rm(staging, { force: true });
  }
  console.log(summary + ' installed. Check the encounter at wide and narrow preview sizes.');
}

run().catch((error) => { console.error(error.message); process.exitCode = 1; });
