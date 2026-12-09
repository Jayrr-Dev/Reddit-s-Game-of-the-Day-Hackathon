# /// script
# requires-python = ">=3.12"
# dependencies = ["opencv-python-headless==5.1.0.95", "pillow==13.0.0"]
# ///
"""Create alpha-aware optical-flow death inbetweens for Villain Run.
Run from the repo with uv run scripts/interpolate_unit_deaths.py [--unit UnitID] [--preview path].
Source death-NN.webp files are never modified. A preview writes no game assets.
"""
from __future__ import annotations

import argparse
from pathlib import Path
import re

import cv2
import numpy as np
from PIL import Image

NAME = re.compile(r"death-(\d\d)\.webp$")
COUNT = 5
MAX_SIZE = 800
FLOW_SIZE = 448


def fetch(path, size=None):
    with Image.open(path) as source:
        src = source.convert("RGBA")
        if size is not None and src.size != size:
            src = src.resize(size, Image.Resampling.LANCZOS)
        return np.asarray(src, dtype=np.float32) / 255


def flow_image(rgba):
    alpha = rgba[..., 3]
    gray = cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2GRAY)
    # Alpha is part of the motion signal as well as the matte.
    return np.uint8(np.clip((gray * 0.72 + 0.28) * alpha, 0, 1) * 255)


def flow_pair(a, b):
    h, w = a.shape[:2]
    ratio = min(1, FLOW_SIZE / max(h, w))
    sw, sh = max(16, round(w * ratio)), max(16, round(h * ratio))
    samples = [cv2.resize(flow_image(p), (sw, sh), interpolation=cv2.INTER_AREA) for p in (a, b)]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    dis.setVariationalRefinementIterations(8)
    for start, end in (samples, samples[::-1]):
        f = dis.calc(start, end, None)
        f = cv2.resize(f, (w, h), interpolation=cv2.INTER_LINEAR)
        yield f * (1 / ratio)


def inverse_map(flow, fraction, gx, gy):
    dx, dy = flow[..., 0], flow[..., 1]
    mx, my = gx.copy(), gy.copy()
    # Iterate toward x(t) = x(0) + t*v(x(0)); damping avoids divergent edges.
    for _ in range(4):
        nx = gx - fraction * cv2.remap(dx, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        ny = gy - fraction * cv2.remap(dy, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        mx, my = (mx + nx) * 0.5, (my + ny) * 0.5
    return mx, my


def signed_mask(alpha):
    active = (alpha >= 0.44).astype(np.uint8)
    inside = cv2.distanceTransform(active, cv2.DIST_L2, 3)
    outside = cv2.distanceTransform(1 - active, cv2.DIST_L2, 3)
    return inside - outside


def warp(pixels, mx, my, border=0):
    return cv2.remap(pixels, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=border)


def optical_frames(a, b):
    h, w = a.shape[:2]
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))

    def bounds(img):
        yy, xx = np.where(img[..., 3] >= 0.65)
        return np.float32([xx.min(), yy.min(), xx.max() + 1, yy.max() + 1])

    ra, rb = bounds(a), bounds(b)
    # First track the overall extent/anchor as it moves (e.g. tall airborne pose
    # to landed). Dense flow then solves the residual deformation of the shape.
    # This prevents the midpoint from crossfading the stranded original silhouette.
    ref = (ra + rb) * 0.5
    def remap_box(src, src_box, dst_box):
        x = src_box[0] + (gx - dst_box[0]) * ((src_box[2] - src_box[0]) / (dst_box[2] - dst_box[0]))
        y = src_box[1] + (gy - dst_box[1]) * ((src_box[3] - src_box[1]) / (dst_box[3] - dst_box[1]))
        return warp(src, x, y)

    def pre(img, bb):
        return remap_box(np.dstack((img[..., :3] * img[..., 3:4], img[..., 3])), bb, ref)

    pa, pb = pre(a, ra), pre(b, rb)
    def straight(p):
        return np.dstack((np.divide(p[..., :3], np.maximum(p[..., 3:4], 1e-5)), p[..., 3]))
    fab, fba = flow_pair(straight(pa), straight(pb))
    ma, mb = signed_mask(pa[..., 3]), signed_mask(pb[..., 3])
    for i in range(1, COUNT + 1):
        t = i / (COUNT + 1)
        ax, ay = inverse_map(fab, t, gx, gy)
        bx, by = inverse_map(fba, 1 - t, gx, gy)
        wa, wb = warp(pa, ax, ay), warp(pb, bx, by)
        sa, sb = warp(ma, ax, ay, -100), warp(mb, bx, by, -100)
        cap = max(5, round(max(w, h) * 0.025))
        mask = np.clip(np.clip(sa, -cap, cap) * (1 - t) + np.clip(sb, -cap, cap) * t + 0.5, 0, 1)
        mixed = (1 - t) * wa + t * wb
        rgb = np.divide(mixed[..., :3], np.maximum(mixed[..., 3:4], 1e-5))
        alpha = np.minimum(mask, np.maximum(wa[..., 3], wb[..., 3]))
        morph = np.dstack((rgb * alpha[..., None], alpha))
        follow = (1 - t) * ra + t * rb
        rgba = straight(remap_box(morph, ref, follow))
        rgba[rgba[..., 3] < 0.008] = 0
        yield Image.fromarray(np.uint8(np.clip(rgba, 0, 1) * 255 + 0.5), "RGBA")

def pose_pair(a, b):
    with Image.open(a) as aa, Image.open(b) as bb:
        # Family cels use the same logical aspect. Refuse unforeseen mismatches.
        if aa.size != bb.size:
            raise ValueError(f"{a.name} and {b.name} use different logical canvases: {aa.size} vs {bb.size}")
        scale = min(1, MAX_SIZE / max(aa.size))
        size = tuple(round(d * scale) for d in aa.size)
    return fetch(a, size), fetch(b, size)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=Path("src/client/assets/heroes/reactions"))
    ap.add_argument("--unit", action="append", default=[])
    ap.add_argument("--preview", type=Path)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    n, written, skipped = 0, 0, 0
    errors = []
    cv2.setNumThreads(2)
    for folder in sorted(args.root.iterdir()):
        if not folder.is_dir() or (args.unit and folder.name not in args.unit):
            continue
        if not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9]*", folder.name):
            continue
        poses = sorted(p for p in folder.glob("death-??.webp") if NAME.fullmatch(p.name))
        if len(poses) < 2:
            continue
        n += 1
        dest = (args.preview / folder.name) if args.preview else folder
        dest.mkdir(parents=True, exist_ok=True)
        try:
            for a, b in zip(poses, poses[1:]):
                number = int(NAME.fullmatch(a.name)[1])
                paths = [dest / f"death-inbetween-{number:02}-{i:02}.webp" for i in range(1, COUNT + 1)]
                left = [p for p in paths if args.force or not p.exists()]
                if not left:
                    skipped += COUNT
                    continue
                ra, rb = pose_pair(a, b)
                for path, frame in zip(paths, optical_frames(ra, rb)):
                    if path in left:
                        effect = frame.getbbox()
                        if effect is None:
                            raise ValueError(f"empty {path.name}")
                        # Intermediate art may be aggressively optimized; source cels remain full size.
                        tmp = path.with_suffix(".tmp")
                        frame.save(tmp, format="WEBP", quality=78, alpha_quality=92, method=5)
                        tmp.replace(path)
                        written += 1
                print(f"{folder.name}: {a.name} to {b.name}: {len(left)} motion frames")
        except (OSError, ValueError, cv2.error) as err:
            errors.append(f"{folder.name}: {err}")
    print(f"Death clips: {n}; new intermediate frames: {written}; existing intermediate frames: {skipped}")
    if errors:
        print("\n".join(errors))
        return 1
    if not n:
        print("No eligible motion clips in specified paths")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
