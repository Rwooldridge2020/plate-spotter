#!/usr/bin/env python3
"""Generate the Winter theme pattern tiles (assets/themes/winter-*.png).

Draws one seamless 512x763 tile per plate state, matching the size of the
Fall tiles so RegionMap's pattern sizing works unchanged. Every motif that
crosses an edge is also drawn on the opposite edge, so tiles repeat with no
visible seam. Drawing happens at 3x and is downsampled for smooth edges.
A fixed random seed per tile keeps the output reproducible.

Palette (a style choice for the theme, not Game Rules data):
- unseen: frosty off-white with faint gray-blue snowflakes
- car:    icy sky blue with white snowflakes
- truck:  evergreen with snow-capped pine trees and white snowflakes
- both:   midnight navy with white snowflakes and small stars

Requires Pillow. Usage:
    python3 scripts/generate-winter-tiles.py
"""

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

W, H = 512, 763
SS = 3  # supersampling factor
OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "themes"


def hex_rgba(value, alpha=255):
    value = value.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4)) + (alpha,)


def wrapped(cx, cy, r):
    """Yield (x, y) copies of a motif so it wraps across tile edges."""
    for dx in (-W, 0, W):
        for dy in (-H, 0, H):
            x, y = cx + dx, cy + dy
            if -r <= x <= W + r and -r <= y <= H + r:
                yield x, y


def line(draw, p0, p1, color, width):
    draw.line([(p0[0] * SS, p0[1] * SS), (p1[0] * SS, p1[1] * SS)],
              fill=color, width=max(1, round(width * SS)))
    # round caps
    rr = width * SS / 2
    for px, py in (p0, p1):
        draw.ellipse([px * SS - rr, py * SS - rr, px * SS + rr, py * SS + rr],
                     fill=color)


def dot(draw, cx, cy, r, color):
    draw.ellipse([(cx - r) * SS, (cy - r) * SS, (cx + r) * SS, (cy + r) * SS],
                 fill=color)


def snowflake(draw, cx, cy, r, rot, color, width):
    """Six-armed snowflake with two pairs of side branches per arm."""
    for k in range(6):
        a = rot + k * math.pi / 3
        ex, ey = cx + r * math.cos(a), cy + r * math.sin(a)
        line(draw, (cx, cy), (ex, ey), color, width)
        for frac, blen in ((0.45, 0.32), (0.72, 0.22)):
            bx, by = cx + r * frac * math.cos(a), cy + r * frac * math.sin(a)
            for side in (-1, 1):
                b = a + side * math.pi / 3.2
                line(draw, (bx, by),
                     (bx + r * blen * math.cos(b), by + r * blen * math.sin(b)),
                     color, width * 0.85)
    dot(draw, cx, cy, width * 1.1, color)


def star(draw, cx, cy, r, color):
    """Small four-point twinkle star."""
    pts = []
    for k in range(8):
        a = k * math.pi / 4 - math.pi / 2
        rr = r if k % 2 == 0 else r * 0.28
        pts.append(((cx + rr * math.cos(a)) * SS, (cy + rr * math.sin(a)) * SS))
    draw.polygon(pts, fill=color)


def pine_tree(draw, cx, cy, size, needle, snow, trunk):
    """A snow-covered pine: three stacked tiers with snow caps."""
    def poly(points, color):
        draw.polygon([(x * SS, y * SS) for x, y in points], fill=color)

    top = cy - size * 0.55
    tw = size * 0.10
    poly([(cx - tw, cy + size * 0.38), (cx + tw, cy + size * 0.38),
          (cx + tw, cy + size * 0.52), (cx - tw, cy + size * 0.52)], trunk)
    tiers = [(0.00, 0.40, 0.22), (0.25, 0.68, 0.32), (0.50, 0.95, 0.42)]
    for t0, t1, half in tiers:
        y0 = top + size * t0
        y1 = top + size * t1
        poly([(cx, y0), (cx + size * half, y1), (cx - size * half, y1)], needle)
    for t0, t1, half in tiers:
        y0 = top + size * t0
        y1 = top + size * t1
        # snow cap: the top 40% of the tier, with a wavy lower edge
        cap = 0.42
        yc = y0 + (y1 - y0) * cap
        hw = size * half * cap
        pts = [(cx, y0 - size * 0.01), (cx + hw, yc)]
        n = 4
        for i in range(n + 1):
            x = cx + hw - 2 * hw * i / n
            y = yc + (size * 0.035 if i % 2 == 1 else 0)
            pts.append((x, y))
        pts.append((cx - hw, yc))
        poly(pts, snow)


def place(rng, count, min_dist, margin_r):
    """Poisson-style placement on a torus so spacing holds across edges."""
    pts = []
    tries = 0
    while len(pts) < count and tries < count * 400:
        tries += 1
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        ok = True
        for px, py in pts:
            dx = min(abs(x - px), W - abs(x - px))
            dy = min(abs(y - py), H - abs(y - py))
            if dx * dx + dy * dy < min_dist * min_dist:
                ok = False
                break
        if ok:
            pts.append((x, y))
    return pts


def blur_wrapped(img, radius):
    """Gaussian blur that wraps at the edges (blur a 3x3 tiling, crop)."""
    w, h = img.size
    big = Image.new(img.mode, (w * 3, h * 3))
    for i in range(3):
        for j in range(3):
            big.paste(img, (i * w, j * h))
    big = big.filter(ImageFilter.GaussianBlur(radius))
    return big.crop((w, h, 2 * w, 2 * h))


def background(base_color, spot_color, speckle, rng):
    """Flat base with soft lighter blotches and fine snow speckle.

    A gradient would show a seam when tiled, so variation comes from
    wrapped, wrap-blurred soft spots instead.
    """
    base = Image.new("RGBA", (W * SS, H * SS), hex_rgba(base_color))
    tex = Image.new("RGBA", (W * SS, H * SS), hex_rgba(spot_color, 0))
    td = ImageDraw.Draw(tex)
    for _ in range(26):
        cx, cy = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.uniform(40, 110)
        for x, y in wrapped(cx, cy, r):
            td.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS],
                       fill=hex_rgba(spot_color, rng.randint(40, 90)))
    tex = blur_wrapped(tex, 28 * SS)
    img = Image.alpha_composite(base, tex)
    sd = ImageDraw.Draw(img)
    for _ in range(260):
        cx, cy = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.uniform(0.8, 1.8)
        for x, y in wrapped(cx, cy, r):
            dot(sd, x, y, r, hex_rgba(speckle, rng.randint(70, 150)))
    return img


def make_tile(name, seed, bg, bg_spot, speckle, flake_colors, pines=None,
              stars=None):
    rng = random.Random(seed)
    img = background(bg, bg_spot, speckle, rng)
    draw = ImageDraw.Draw(img)

    trees = []
    if pines:
        needle, snow, trunk = pines
        trees = place(rng, 8, 165, 60)
        for cx, cy in trees:
            size = rng.uniform(92, 112)
            for x, y in wrapped(cx, cy, size):
                pine_tree(draw, x, y, size, needle, snow, trunk)

    def clear_of(cx, cy, others, dist):
        return all(min(abs(cx - ox), W - abs(cx - ox)) ** 2 +
                   min(abs(cy - oy), H - abs(cy - oy)) ** 2 >= dist ** 2
                   for ox, oy in others)

    # Big flakes, then small flakes in the gaps (never on top of a tree).
    big = place(rng, 22 if pines else 12, 70 if pines else 112, 50)
    big = [p for p in big if clear_of(*p, trees, 85)][: 12]
    for cx, cy in big:
        r = rng.uniform(30, 42)
        rot = rng.uniform(0, math.pi / 3)
        color = rng.choice(flake_colors)
        for x, y in wrapped(cx, cy, r + 4):
            snowflake(draw, x, y, r, rot, color, 3.4)
    small = place(rng, 40, 46, 20)
    for cx, cy in small:
        if not clear_of(cx, cy, big, 52) or not clear_of(cx, cy, trees, 68):
            continue
        r = rng.uniform(10, 16)
        color = rng.choice(flake_colors)
        for x, y in wrapped(cx, cy, r + 3):
            snowflake(draw, x, y, r, rng.uniform(0, math.pi / 3), color, 2.0)

    if stars:
        for cx, cy in place(rng, 30, 40, 10):
            r = rng.uniform(4, 8)
            for x, y in wrapped(cx, cy, r):
                star(draw, x, y, r, stars)

    out = img.resize((W, H), Image.LANCZOS).convert("RGB")
    path = OUT_DIR / f"winter-{name}.png"
    out.save(path, optimize=True)
    print(f"wrote {path.relative_to(OUT_DIR.parent.parent)}")


def main():
    make_tile("unseen", 101, "#EEF2F5", "#FFFFFF", "#C9D3DC",
              [hex_rgba("#BCC8D3"), hex_rgba("#C7D2DC")])
    make_tile("car", 202, "#5DB3E6", "#9FD6F5", "#FFFFFF",
              [hex_rgba("#FFFFFF"), hex_rgba("#E6F5FF")])
    make_tile("truck", 303, "#2F6B4F", "#3F8463", "#FFFFFF",
              [hex_rgba("#FFFFFF"), hex_rgba("#EAF4EE")],
              pines=(hex_rgba("#173F2C"), hex_rgba("#F4F8F6"),
                     hex_rgba("#5A3E2B")))
    make_tile("both", 404, "#1B2A55", "#2E4580", "#DCE6FF",
              [hex_rgba("#FFFFFF"), hex_rgba("#CFE0FF")],
              stars=hex_rgba("#FFF4C2"))


if __name__ == "__main__":
    main()
