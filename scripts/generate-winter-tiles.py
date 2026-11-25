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
- truck:  evergreen with snowy two-tone pines, a few snowflakes, falling snow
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


def pine_tree(draw, cx, cy, size, rng, dark, light, snow, trunk):
    """A snowy pine: stacked boughs with drooping, scalloped edges.

    Each bough is two-tone (lit left half, shaded right half) and carries
    a lumpy band of snow along its top, so the tree reads as a soft,
    rounded evergreen rather than a stack of flat triangles.
    """
    def poly(points, color):
        draw.polygon([(x * SS, y * SS) for x, y in points], fill=color)

    def lerp(a, b, t):
        return a + (b - a) * t

    top = cy - size * 0.52
    tw = size * 0.055
    poly([(cx - tw, cy + size * 0.30), (cx + tw, cy + size * 0.30),
          (cx + tw, cy + size * 0.46), (cx - tw, cy + size * 0.46)], trunk)

    tiers = 4
    for i in range(tiers):
        t = i / tiers
        y0 = top + size * (0.0 if i == 0 else 0.17 + 0.19 * (i - 1))
        y1 = top + size * (0.30 + 0.17 * i)
        hw = size * (0.17 + 0.085 * i) * rng.uniform(0.94, 1.06)
        droop = size * 0.05
        scallops = 3 + i
        # bottom edge, right tip to left tip, with gentle upward scallops
        bottom = []
        for k in range(scallops * 4 + 1):
            u = k / (scallops * 4)
            x = lerp(cx + hw, cx - hw, u)
            edge = abs(u - 0.5) * 2  # 1 at the tips, 0 in the middle
            y = y1 + droop * edge * edge
            y -= size * 0.022 * abs(math.sin(u * scallops * math.pi))
            bottom.append((x, y))
        apex = (cx, y0)
        poly([apex] + bottom, dark)
        # lit left half of the bough
        mid = len(bottom) // 2
        poly([apex] + bottom[mid:], light)
        # snow band along the top of the bough
        f = 0.42 if i == 0 else 0.34
        band = []
        for k in range(len(bottom)):
            bx, by = bottom[k]
            sx = lerp(apex[0], bx, f)
            sy = lerp(apex[1], by, f)
            band.append((sx, sy))
        poly([(cx, y0 - size * 0.012)] + band, snow)
        for k in range(2, len(band) - 1, 4):
            sx, sy = band[k]
            dot(draw, sx, sy + size * 0.004, size * 0.022, snow)
        del t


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
        dark, light, snow, trunk = pines
        trees = place(rng, 9, 150, 60)
        # draw from top to bottom so lower trees overlap higher ones
        for cx, cy in sorted(trees, key=lambda p: p[1]):
            size = rng.uniform(84, 118)
            for x, y in wrapped(cx, cy, size):
                pine_tree(draw, x, y, size, rng, dark, light, snow, trunk)

    def clear_of(cx, cy, others, dist):
        return all(min(abs(cx - ox), W - abs(cx - ox)) ** 2 +
                   min(abs(cy - oy), H - abs(cy - oy)) ** 2 >= dist ** 2
                   for ox, oy in others)

    # Big flakes, then small flakes in the gaps (never on top of a tree).
    big = place(rng, 22 if pines else 12, 70 if pines else 112, 50)
    big = [p for p in big if clear_of(*p, trees, 80)][: 6 if pines else 12]
    for cx, cy in big:
        r = rng.uniform(22, 28) if pines else rng.uniform(30, 42)
        rot = rng.uniform(0, math.pi / 3)
        color = rng.choice(flake_colors)
        for x, y in wrapped(cx, cy, r + 4):
            snowflake(draw, x, y, r, rot, color, 3.4)
    small = place(rng, 40, 46, 20)
    for cx, cy in small:
        if not clear_of(cx, cy, big, 52) or not clear_of(cx, cy, trees, 68):
            continue
        if pines:
            color = rng.choice(flake_colors)
            r = rng.uniform(2.5, 4.5)
            for x, y in wrapped(cx, cy, r):
                dot(draw, x, y, r, color)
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
    make_tile("truck", 303, "#2E6A50", "#3C7E61", "#FFFFFF",
              [hex_rgba("#FFFFFF"), hex_rgba("#EAF4EE")],
              pines=(hex_rgba("#14402D"), hex_rgba("#1F5A40"),
                     hex_rgba("#F6FAF8"), hex_rgba("#5A3E2B")))
    make_tile("both", 404, "#1B2A55", "#2E4580", "#DCE6FF",
              [hex_rgba("#FFFFFF"), hex_rgba("#CFE0FF")],
              stars=hex_rgba("#FFF4C2"))


if __name__ == "__main__":
    main()
