import { execFileSync } from 'node:child_process';

const art = 'src/client/assets/heroes/regions/star-cleric.webp';
const output = 'src/client/assets/heroes/regions-rigs/star-cleric-';
const [width, height] = execFileSync('ffprobe', [
  '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', art,
]).toString().trim().split(',').map(Number);
const pixels = execFileSync('ffmpeg', [
  '-v', 'error', '-i', art, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1',
], { maxBuffer: 8_000_000 });

// The cutting guide is the 420 x 348 approved review. These two interior
// seams leave the arms, wrists and their frontal cloth on the central layer.
const seams = [
  [[148,0],[148,73],[165,85],[163,96],[158,105],[155,115],[132,123],[114,126],[110,136],[114,145],[131,152],[151,151],[154,160],[156,172],[154,196],[153,212],[149,232],[144,258],[134,274],[0,348],[0,0]],
  [[271,0],[271,74],[254,85],[257,99],[262,113],[277,120],[295,126],[305,131],[305,143],[295,151],[271,151],[266,154],[263,164],[264,188],[268,213],[275,245],[286,274],[420,348],[420,0]],
];

function includes(polygon, x, y) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = polygon[i], [c, d] = polygon[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

const layers = [Buffer.alloc(pixels.length), Buffer.alloc(pixels.length), Buffer.from(pixels)];
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const i = 4 * (y * width + x);
  const px = (x + 0.5) * 420 / width, py = (y + 0.5) * 348 / height;
  const wing = seams.findIndex(shape => includes(shape, px, py));
  if (wing < 0 || pixels[i+3] === 0) continue;
  pixels.copy(layers[wing], i, i, i+4);
  layers[2][i+3] = 0;
}

// Restore an overlap under each wing seam using only contiguous pixels from
// the same painted wing. The opaque torso remains in front throughout.
for (let y = 0; y < height; y++) for (let wing = 0; wing <= 1; wing++) {
  if (y < height * .235 || y > height * .61) continue;
  const direction = wing === 0 ? 1 : -1;
  for (let x = wing === 0 ? width - 1 : 0; x >= 0 && x < width; x -= direction) {
    const i = 4 * (y * width + x);
    if (layers[wing][i+3] < 200) continue;
    const px = x / width;
    if (px < .23 || px > .77) break;
    for (let offset = 1; offset <= Math.round(width*.023); offset++) {
      const target = i + 4*offset*direction;
      if (pixels[target+3] < 200 || layers[2][target+3] < 200) break;
      layers[wing].set(layers[wing].subarray(i, i+4), target);
    }
    break;
  }
}

for (const [index, name] of ['wing-left','wing-right','torso'].entries()) {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pixel_format', 'rgba',
    '-video_size', width+'x'+height, '-i', 'pipe:0', '-frames:v', '1', '-c:v', 'libwebp',
    '-quality', '88', output+name+'.webp'], { input: layers[index] });
}

