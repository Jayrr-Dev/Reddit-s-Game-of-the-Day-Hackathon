"""TINT CITY STONE: recolour the grey city obstacle stonework (Wall, Gate, Blockage and their ruins)
to the warm grey-tan stone of the city battle backgrounds (Sam, 2026-12-08).

Why a gradient map: the art keeps its own shading (lit faces, shadow wedges, mortar lines), so we
read each grey pixel's lightness and repaint it from a dark-to-light tan ramp. Saturated pixels
(purple banners, wooden doors, gold) are left alone. A soft low-frequency mottle adds stone grain.
Run once on the originals: `python3 scripts/tint-city-stone.py`."""
import colorsys, sys
import numpy as np
from PIL import Image, ImageFilter

# --- CONSTANTS ---
ART = ['city-wall', 'city-wall-ruin', 'city-gate', 'city-gate-ruin', 'city-blockage']
DIR = 'src/client/assets/heroes/'
# Tan ramp sampled from the background stone: shadow, mid face, lit face.
RAMP = np.array([[34, 27, 24], [128, 110, 90], [186, 166, 136], [226, 210, 178]], float)
GREY_SATURATION = 0.38  # below this a pixel counts as stonework

def ramp(lightness):
    """Maps 0..1 lightness to the tan ramp."""
    pos = np.clip(lightness, 0, 1) * (len(RAMP) - 1)
    lo = np.floor(pos).astype(int).clip(0, len(RAMP) - 2)
    t = (pos - lo)[..., None]
    return RAMP[lo] * (1 - t) + RAMP[lo + 1] * t

def mottle(w, h, seed):
    """Soft stone grain: blurred noise, roughly +-6% lightness."""
    rng = np.random.default_rng(seed)
    noise = Image.fromarray((rng.random((h // 4 + 1, w // 4 + 1)) * 255).astype(np.uint8))
    noise = noise.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    return (np.asarray(noise, float) / 255 - 0.5) * 0.12

def tint(name, seed):
    """Repaints one obstacle's grey stone in tan."""
    path = DIR + name + '.webp'
    px = np.asarray(Image.open(path).convert('RGBA'), float)
    rgb = px[..., :3] / 255
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    stone = (sat < GREY_SATURATION) & (px[..., 3] > 0)
    light = (0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]) ** 1.25 * 1.14  # gamma keeps slits and mortar dark
    light = light + mottle(px.shape[1], px.shape[0], seed)
    out = px.copy()
    out[..., :3][stone] = ramp(light)[stone]
    Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(path, 'WEBP', quality=88, method=6)

if __name__ == '__main__':
    for i, n in enumerate(sys.argv[1:] or ART):
        tint(n, i)
