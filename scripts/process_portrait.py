"""
Foreground-segmented, luminance-weighted particle buffer generator
for Ashiq Rahman S's Hero Three.js GLSL particle portrait.

Outputs:
  - public/data/portrait-particles.bin   (720 KB for 90,000 particles, 8 bytes/particle)
  - public/data/portrait-manifest.json   (metadata + aspect ratio)
  - public/images/portrait-fallback.webp (static stippled monochrome fallback for no-WebGL)
  - scripts/portrait_debug_preview.png   (3-panel visual QA sheet)
"""

import json
import os
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

SRC = "assets/personal/portrait.webp"
OUT_BIN = "public/data/portrait-particles.bin"
OUT_JSON = "public/data/portrait-manifest.json"
OUT_FALLBACK = "public/images/portrait-fallback.webp"
OUT_PHOTO = "public/images/portrait-photo.webp"
OUT_CUTOUT = "public/images/portrait-cutout.png"
OUT_DEBUG = "scripts/portrait_debug_preview.png"

PARTICLE_COUNT = 105000
SEED = 42


def remove_white_background(rgb: np.ndarray) -> np.ndarray:
    """Border-seeded flood fill removes outer pure-white background while keeping white shirt collar."""
    h, w, _ = rgb.shape
    lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    sat = rgb.max(axis=2) - rgb.min(axis=2)

    # Candidate background pixels: very bright and nearly neutral
    is_bg_cand = (lum > 234) & (sat < 26)

    # Label connected components of background candidates
    labeled, _ = ndimage.label(is_bg_cand)
    border_labels = set()
    border_labels.update(np.unique(labeled[0, :]).tolist())
    border_labels.update(np.unique(labeled[h - 1, :]).tolist())
    border_labels.update(np.unique(labeled[:, 0]).tolist())
    border_labels.update(np.unique(labeled[:, w - 1]).tolist())
    border_labels.discard(0)

    bg_mask = np.isin(labeled, list(border_labels))

    # Slightly expand into anti-aliased bright fringe pixels right next to background (defringe)
    near_bg = ndimage.binary_dilation(bg_mask, iterations=2)
    fringe = near_bg & (lum > 205) & (sat < 34)
    bg_mask = bg_mask | fringe

    # Smooth 0.9px feather with zero white halo
    fg = (~bg_mask).astype(np.float32)
    fg = ndimage.gaussian_filter(fg, sigma=0.85)
    fg = np.clip((fg - 0.18) / 0.82, 0.0, 1.0)
    return fg


def build_luminance_and_importance(rgb: np.ndarray, alpha: np.ndarray):
    """Build dramatic monochrome chiaroscuro luminance map + edge-enhanced sampling map."""
    h, w, _ = rgb.shape
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0

    # Local contrast enhancement (unsharp mask) to make eyes, glasses, hair, facial hair crisp
    lum_blur = ndimage.gaussian_filter(lum, sigma=9.0)
    lum_detail = lum - lum_blur
    lum_enhanced = np.clip(lum + lum_detail * 0.75, 0.0, 1.0)

    # Fine unsharp for glasses rim and eyelashes
    lum_fine_blur = ndimage.gaussian_filter(lum, sigma=1.8)
    lum_enhanced = np.clip(lum_enhanced + (lum - lum_fine_blur) * 0.85, 0.0, 1.0)

    # Sobel edge magnitude for crisp facial contours & glasses frame
    gx = ndimage.sobel(lum, axis=1)
    gy = ndimage.sobel(lum, axis=0)
    edges = np.hypot(gx, gy)
    edges = np.clip(edges / (np.percentile(edges[alpha > 0.5], 98.5) + 1e-6), 0.0, 1.0)

    # Dramatic chiaroscuro studio lighting: directional key light (left/top) + deep shadow carving on right
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ny = yy / h
    nx = (xx / w) - 0.5

    # Gentle bottom fade so suit torso dissolves cleanly behind "PORTFOLIO"
    bottom_fade = np.clip((0.98 - ny) / 0.28, 0.0, 1.0) ** 1.55

    # Strongly tame flat white shirt collar below chin so face & glasses command 100% attention
    shirt_damp = np.where(ny > 0.58, 0.42, 1.0)
    shirt_damp = ndimage.gaussian_filter(shirt_damp.astype(np.float32), sigma=16.0)

    # Directional chiaroscuro key light from upper-left (-0.22, 0.34) with falloff toward right cheek
    key_dist = np.hypot((nx + 0.16) * 1.45, (ny - 0.35) * 1.65)
    key_light = 0.52 + 0.72 * np.clip(1.0 - key_dist, 0.0, 1.0) ** 1.35
    # Subtle forehead hotspot suppression so forehead doesn't blow out
    forehead_tame = 1.0 - 0.24 * np.exp(-((nx / 0.16) ** 2 + ((ny - 0.25) / 0.07) ** 2))
    # Crisp eye & glasses contour lift without over-brightening skin inside lenses
    eye_pop = 1.0 + 0.06 * np.exp(-((nx / 0.21) ** 2 + ((ny - 0.36) / 0.055) ** 2))

    # ZERO artificial white outline — natural soft edge falloff
    mono = np.clip((lum_enhanced ** 1.55) * 1.06 * shirt_damp * key_light * forehead_tame * eye_pop, 0.0, 1.0)
    mono = np.clip(mono + edges * 0.45 * shirt_damp * eye_pop, 0.0, 1.0)

    # Minimal interior structure so dark hair & suit keep form without muddy gray noise
    dark_lift = np.where((alpha > 0.5) & (ny < 0.70), 0.032, 0.012)
    mono = np.maximum(mono, dark_lift * alpha)

    # Apply alpha mask and smooth bottom fade
    mono = mono * alpha * bottom_fade

    # Edge-aware importance sampling: concentrate particles on eyes, glasses, lips, hair curls, contours
    face_focus = 1.0 + 1.15 * np.exp(-(((nx) / 0.23) ** 2 + ((ny - 0.39) / 0.21) ** 2))
    eye_focus = 1.0 + 1.55 * np.exp(-(((nx) / 0.20) ** 2 + ((ny - 0.36) / 0.06) ** 2))

    importance = (mono ** 0.98) * face_focus * eye_focus + (edges * 0.95 * alpha * bottom_fade)
    importance = np.where(alpha > 0.22, importance, 0.0)
    return mono, importance


def sample_particles(mono: np.ndarray, importance: np.ndarray, count: int, seed: int):
    rng = np.random.default_rng(seed)
    h, w = mono.shape

    flat_imp = importance.ravel()
    total = flat_imp.sum()
    if total <= 0:
        raise RuntimeError("Importance map is empty — segmentation failed.")
    probs = flat_imp / total

    indices = rng.choice(flat_imp.size, size=count, replace=True, p=probs)
    py = indices // w
    px = indices % w

    # Sub-pixel jitter so grid lines never appear
    jx = px.astype(np.float32) + rng.uniform(-0.55, 0.55, size=count)
    jy = py.astype(np.float32) + rng.uniform(-0.55, 0.55, size=count)

    # Normalize coordinates into [-1, 1] range centered on portrait
    x = (jx / (w - 1)) * 2.0 - 1.0
    # Flip Y so +Y is up in Three.js
    y = 1.0 - (jy / (h - 1)) * 2.0

    # Sample luminance
    lum = mono[py, px].astype(np.float32)

    # Sculptural 3D relief depth (face convex dome + luminance lift)
    r_head = np.hypot(x / 0.52, (y - 0.20) / 0.62)
    dome = np.clip(1.0 - r_head ** 2, 0.0, 1.0) ** 0.7 * 0.22
    z = dome + (lum - 0.35) * 0.18 + rng.normal(0.0, 0.008, size=count)

    # Random seed per particle
    rand_val = rng.uniform(0.0, 1.0, size=count).astype(np.float32)

    # Shuffle order so any prefix slice (mobile / tablet / desktop) is balanced
    perm = rng.permutation(count)
    return x[perm], y[perm], z[perm], lum[perm], rand_val[perm]


def pack_binary(x, y, z, lum, rand_val, out_path: str):
    """Pack into compact 8-byte/particle binary: Int16 x, y, z + Uint8 lum, rand."""
    n = len(x)
    dtype = np.dtype([
        ("x", "<i2"),
        ("y", "<i2"),
        ("z", "<i2"),
        ("lum", "u1"),
        ("rand", "u1"),
    ])
    buf = np.empty(n, dtype=dtype)
    buf["x"] = np.clip(np.round(x * 32767.0), -32767, 32767).astype("<i2")
    buf["y"] = np.clip(np.round(y * 32767.0), -32767, 32767).astype("<i2")
    buf["z"] = np.clip(np.round(z * 32767.0), -32767, 32767).astype("<i2")
    buf["lum"] = np.clip(np.round(lum * 255.0), 0, 255).astype("u1")
    buf["rand"] = np.clip(np.round(rand_val * 255.0), 0, 255).astype("u1")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    buf.tofile(out_path)
    return os.path.getsize(out_path)


def render_stippled_image(x, y, lum, size=900):
    """Render crisp monochrome stippled portrait onto pure black canvas."""
    canvas = np.zeros((size, size), dtype=np.float32)
    px = np.clip(np.round((x * 0.5 + 0.5) * (size - 1)), 0, size - 1).astype(np.int32)
    py = np.clip(np.round((1.0 - (y * 0.5 + 0.5)) * (size - 1)), 0, size - 1).astype(np.int32)
    np.add.at(canvas, (py, px), lum * 0.92 + 0.14)
    canvas = np.clip(canvas, 0.0, 1.0)
    # Soft glow pass
    glow = ndimage.gaussian_filter(canvas, sigma=1.4) * 0.35
    out = np.clip(canvas + glow, 0.0, 1.0)
    img = Image.fromarray((out * 255).astype(np.uint8), mode="L").convert("RGB")
    return img


def main():
    img = Image.open(SRC).convert("RGB")
    # Crop slightly top/sides for ideal hero framing while keeping full head & shoulders
    w0, h0 = img.size
    rgb = np.asarray(img, dtype=np.float32)

    alpha = remove_white_background(rgb)
    mono, importance = build_luminance_and_importance(rgb, alpha)

    # Crop tightly around foreground bounds with subtle breathing margin
    ys, xs = np.where(alpha > 0.25)
    top = max(0, ys.min() - 48)
    bot = min(h0, h0)
    # Make square-ish crop centered horizontally
    cx = (xs.min() + xs.max()) // 2
    crop_h = bot - top
    half_w = min(crop_h // 2, cx, w0 - cx)
    # Keep full shoulders width if possible
    half_w = max(half_w, min(cx, w0 - cx, int(crop_h * 0.52)))
    left = max(0, cx - half_w)
    right = min(w0, cx + half_w)

    rgb_c = rgb[top:bot, left:right]
    alpha_c = alpha[top:bot, left:right]
    mono_c = mono[top:bot, left:right]
    imp_c = importance[top:bot, left:right]

    # Sample 90,000 particles
    x, y, z, lum, rand_val = sample_particles(mono_c, imp_c, PARTICLE_COUNT, SEED)

    file_size = pack_binary(x, y, z, lum, rand_val, OUT_BIN)

    aspect = (right - left) / (bot - top)
    manifest = {
        "count": PARTICLE_COUNT,
        "bytesPerParticle": 8,
        "format": "int16(x,y,z)_uint8(lum,rand)",
        "aspect": round(aspect, 4),
        "source": SRC,
        "binarySizeBytes": file_size,
        "tiers": {
            "mobile": 28000,
            "tablet": 56000,
            "desktop": 105000,
        },
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    # Fallback monochrome stippled WebP + clean segmented monochrome studio photo
    os.makedirs(os.path.dirname(OUT_FALLBACK), exist_ok=True)
    stippled = render_stippled_image(x, y, lum, size=900)
    stippled.save(OUT_FALLBACK, "WEBP", quality=90)

    studio_photo = Image.fromarray((mono_c * 255).astype(np.uint8), mode="L").convert("RGB")
    studio_photo.save(OUT_PHOTO, "WEBP", quality=92)

    # Clean natural-toned cinematic RGBA cutout (zero white outline, defringed hair curls)
    ch, cw, _ = rgb_c.shape
    cy_grid = np.linspace(0.0, 1.0, ch, dtype=np.float32)[:, None]
    graded = np.clip(((rgb_c / 255.0) ** 1.14) * 0.96, 0.0, 1.0)
    # Strong hair & outer-edge defringe: pull semi-transparent border pixels to dark neutral
    outer_rim = (alpha_c > 0.01) & (alpha_c < 0.94)
    graded[outer_rim] *= 0.22
    # Slightly tighten alpha on hair crown so zero white sky pixels remain
    tight_alpha = np.clip((alpha_c - 0.18) / 0.82, 0.0, 1.0)
    bottom_alpha = np.clip((0.99 - cy_grid) / 0.16, 0.0, 1.0) ** 1.2
    final_alpha = np.clip(tight_alpha * bottom_alpha * 255.0, 0, 255).astype(np.uint8)
    rgba = np.dstack([(graded * 255).astype(np.uint8), final_alpha])
    Image.fromarray(rgba, mode="RGBA").save(OUT_CUTOUT, "PNG", optimize=True)

    # Debug 3-panel visual QA sheet
    panel_size = 512
    p1 = Image.fromarray(rgb_c.astype(np.uint8)).resize((panel_size, panel_size))
    p2 = Image.fromarray((mono_c * 255).astype(np.uint8), mode="L").convert("RGB").resize((panel_size, panel_size))
    p3 = stippled.resize((panel_size, panel_size))
    sheet = Image.new("RGB", (panel_size * 3, panel_size), (0, 0, 0))
    sheet.paste(p1, (0, 0))
    sheet.paste(p2, (panel_size, 0))
    sheet.paste(p3, (panel_size * 2, 0))
    sheet.save(OUT_DEBUG)

    print(f"OK! Particles={PARTICLE_COUNT}, bin={file_size/1024:.1f} KB, aspect={aspect:.3f}")
    print(f"  -> {OUT_BIN}")
    print(f"  -> {OUT_JSON}")
    print(f"  -> {OUT_FALLBACK}")
    print(f"  -> {OUT_DEBUG}")


if __name__ == "__main__":
    main()
