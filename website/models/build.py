"""Builds the 3D models of the Docker site and writes them to one .glb file.

    python3 -m venv v && v/bin/pip install bpy
    v/bin/python models/build.py out.glb
    npx gltfpack -i out.glb -o src/assets/models.glb -cc -kn -kv

Sizes match the defaults in src/engine/actors.ts. The site stretches a model to the
size a scene asks for and keeps its edges as they are.
"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import Part, bake_shade, cog, export, finish, fresh, ring  # noqa: E402


def container(W=3.2, H=1.75, D=1.9):
    paint, deep, dark, wood = Part('container.paint'), Part('container.deep'), Part('container.dark'), Part('container.wood')
    t = 0.12
    for sx in (-1, 1):
        for sz in (-1, 1):
            paint.box(t, H, t, (sx * (W - t) / 2, H / 2, sz * (D - t) / 2), 0.018)
            for y in (0.09, H - 0.09):
                dark.box(0.2, 0.18, 0.2, (sx * (W / 2 - 0.09), y, sz * (D / 2 - 0.09)), 0.028)
                dark.rod(0.045, 0.012, (sx * (W / 2 - 0.09), y, sz * (D / 2 + 0.012)), (90, 0, 0), 12)
        for y in (t / 2, H - t / 2):
            paint.box(t, t, D - 2 * t, (sx * (W - t) / 2, y, 0), 0.018, cuts=2)
    for y in (t / 2, H - t / 2):
        paint.box(W - 2 * t, t, t, (0, y, -(D - t) / 2), 0.018, cuts=4)
    paint.box(W - 2 * t, t, t, (0, t / 2, (D - t) / 2), 0.018, cuts=4)
    paint.box(W - 2 * t, t * 0.8, t * 0.8, (0, H - t / 2, (D - t) / 2), 0.018, cuts=4)
    low = H * 0.36
    paint.box(W - 2 * t + 0.02, low, 0.06, (0, t * 0.9 + low / 2, D / 2 - 0.05), 0.02, cuts=5)   # the name goes here, so it stays flat
    paint.box(W - 2 * t, 0.05, 0.1, (0, t * 0.9 + low, D / 2 - 0.06), 0.018, cuts=4)
    wall = H - 2 * t + 0.04
    deep.sheet(W - 2 * t, wall, (0, t - 0.02, -D / 2 + 0.085))
    deep.sheet(D - 2 * t, wall, (-W / 2 + 0.085, t - 0.02, 0), (0, 90, 0))
    deep.sheet(D - 2 * t, wall, (W / 2 - 0.085, t - 0.02, 0), (0, -90, 0))
    n = 5
    for i in range(n):
        d = (D - 2 * t) / n
        wood.box(W - 2 * t, 0.045, d - 0.012, (0, 0.095, -(D - 2 * t) / 2 + d * (i + 0.5)), 0.01, 1, cuts=5)
    dark.box(0.16, 0.05, 0.16, (W / 2 - 0.09, H + 0.02, D / 2 - 0.09), 0.012)


def crate(w=1.72, h=0.76, d=0.8):
    """A closed container for the yard. It is drawn once per lesson, so it stays light."""
    p = Part('crate.paint')
    t = 0.07
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.box(t, h, t, (sx * (w - t) / 2, h / 2, sz * (d - t) / 2), 0.012, 1)
            for y in (0.045, h - 0.045):
                p.box(0.11, 0.09, 0.11, (sx * (w / 2 - 0.05), y, sz * (d / 2 - 0.05)), 0.014, 1)
        for y in (t / 2, h - t / 2):
            p.box(t, t, d - t, (sx * (w - t) / 2, y, 0), 0.0)
    for sz in (-1, 1):
        for y in (t / 2, h - t / 2):
            p.box(w - t, t, t, (0, y, sz * (d - t) / 2), 0.0)
        p.sheet(w - 2 * t, h - 2 * t, (0, t, sz * (d / 2 - 0.02)), (0, 0 if sz > 0 else 180, 0), pitch=0.135, deep=0.035, thick=0.004, rows=1)
    p.box(w - t, 0.02, d - t, (0, h - 0.03, 0), 0.0, cuts=3)
    p.sheet(d - 2 * t, h - 2 * t, (-w / 2 + 0.02, t, 0), (0, -90, 0), pitch=0.135, deep=0.035, thick=0.004, rows=1)
    p.box(0.02, h - 2 * t, d - 2 * t, (w / 2 - 0.045, h / 2, 0), 0.0, cuts=1)
    for z in (-0.24, -0.1, 0.1, 0.24):
        p.rod(0.014, h - 0.1, (w / 2 - 0.012, h / 2, z), seg=6)
        p.box(0.03, 0.03, 0.09, (w / 2 - 0.006, h * 0.4, z + 0.03), 0.0)


def layer(w=2.7, h=0.3, d=1.4):
    p = Part('layer.paint')
    p.box(w, h * 0.86, d, (0, h * 0.43, 0), 0.035, 2, cuts=5)
    r = 0.07
    for sz in (-1, 1):
        p.box(w - 0.02, h * 0.3, r, (0, h * 0.85, sz * (d / 2 - r / 2 - 0.01)), 0.025, 2, cuts=4)
    for sx in (-1, 1):
        p.box(r, h * 0.3, d - 0.02, (sx * (w / 2 - r / 2 - 0.01), h * 0.85, 0), 0.025, 2, cuts=2)
        for sz in (-1, 1):
            p.rod(0.075, h * 0.12, (sx * (w / 2 - 0.2), h * 0.92, sz * (d / 2 - 0.2)), seg=20, bevel=0.015)


def process(w=1.15, h=0.62, d=0.7):
    paint, steel, dark = Part('process.paint'), Part('process.steel'), Part('process.dark')
    paint.box(w, h, d, (0, h / 2, 0), 0.06, 3, cuts=2)
    for sx in (-1, 1):
        for i in range(4):
            dark.box(0.05, 0.035, d * 0.68, (sx * (w / 2 + 0.012), h * 0.3 + i * 0.09, 0), 0.01, 1)
    steel.box(w * 0.9, 0.06, d * 0.86, (0, h + 0.02, 0), 0.025, 2, cuts=3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            steel.rod(0.035, 0.05, (sx * (w * 0.45 - 0.08), h + 0.06, sz * (d * 0.43 - 0.08)), seg=6)
    dark.rod(0.13, 0.05, (0, h + 0.06, 0), seg=24, bevel=0.01)


def gear():
    """Turns on top of a process while it runs."""
    p = Part('gear.light')
    p.prism(cog(0.27, 10, 0.2), 0.09, (0, 0, 0), (-90, 0, 0), 0.012, holes=[ring(0.055, 16)] + [ring(0.045, 10, cx=0.135 * math.cos(a), cy=0.135 * math.sin(a)) for a in [i * math.pi * 0.4 for i in range(5)]])


def daemon():
    paint, white, light, dark, steel = (Part('daemon.' + n) for n in ('paint', 'white', 'light', 'dark', 'steel'))
    paint.box(1.9, 0.66, 1.3, (0, 0.35, 0), 0.05, 3, cuts=3)
    dark.box(1.98, 0.07, 1.38, (0, 0.035, 0), 0.02, 2, cuts=3)
    steel.box(1.98, 0.05, 1.38, (0, 0.7, 0), 0.015, 2, cuts=3)
    white.box(1.6, 0.18, 1.06, (0, 0.81, 0), 0.03, 2, cuts=3)
    white.box(1.6, 0.12, 1.06, (0, 1.29, 0), 0.03, 2, cuts=3)
    for x in (-0.76, -0.26, 0.26, 0.76):
        for z in (-0.49, 0.49):
            white.box(0.08, 0.42, 0.08, (x, 1.06, z), 0.015, 1)
    light.box(1.5, 0.36, 0.96, (0, 1.05, 0), 0.02, 1, cuts=3)
    dark.box(1.88, 0.09, 1.34, (0, 1.4, 0), 0.03, 3, cuts=3)
    dark.box(1.3, 0.07, 0.8, (0, 1.47, 0), 0.03, 2)
    # railing on the gallery
    for z in (0.64, -0.64):
        for y in (0.86, 0.97):
            steel.rod(0.014, 1.9, (0, y, z), (0, 0, 90), 8)
        for x in (-0.94, -0.47, 0, 0.47, 0.94):
            steel.rod(0.016, 0.28, (x, 0.84, z), seg=8)
    steel.rod(0.022, 0.5, (0.6, 1.72, -0.25), seg=10)
    dark.ball(0.055, (0.6, 1.99, -0.25), 12)
    steel.lathe([(0.0, 0.0), (0.08, 0.012), (0.16, 0.05), (0.21, 0.11), (0.2, 0.12), (0.15, 0.065), (0.07, 0.03), (0.0, 0.02)], (-0.5, 1.62, -0.1), 28, (40, 25, 0))
    steel.rod(0.025, 0.14, (-0.5, 1.56, -0.12), seg=8)


def terminal(w=2.7, h=1.7):
    steel, dark, pad, lid = Part('terminal.steel'), Part('terminal.dark'), Part('terminal.pad'), Part('lid.steel')
    steel.box(w, 0.1, 1.5, (0, 0.05, 0.35), 0.035, 3, cuts=4)
    cols, rows = 13, 5
    kw, kd = w * 0.86 / cols, 0.76 / rows
    for r in range(rows):
        if r == rows - 1:
            for x, k in ((-4.6, 1.6), (0, 6.4), (4.6, 1.6)):
                dark.box(kw * k - 0.03, 0.035, kd - 0.03, (x * kw, 0.112, 0.26 - 0.38 + kd * (r + 0.5)), 0.01, 1)
            continue
        for c in range(cols):
            dark.box(kw - 0.03, 0.035, kd - 0.03, ((c - (cols - 1) / 2) * kw, 0.112, 0.26 - 0.38 + kd * (r + 0.5)), 0.01, 1)
    pad.box(w * 0.3, 0.012, 0.36, (0, 0.104, 0.87), 0.005, 1)
    dark.rod(0.045, w * 0.8, (0, 0.11, -0.37), (0, 0, 90), 14)
    lid.box(w, h, 0.07, (0, h / 2, 0), 0.03, 3, cuts=2)


def registry(W=3.2, D=1.3, rows=2, step=0.95):
    steel, sign = Part('registry.steel'), Part('registry.paint')
    H = rows * step + 0.25
    top = H + 0.55
    for sx in (-1, 0, 1):
        for sz in (-1, 1):
            steel.box(0.09, top if sx else H, 0.09, (sx * (W / 2 - 0.05), (top if sx else H) / 2, sz * (D / 2 - 0.05)), 0.015, 1, cuts=3)
    for sx in (-1, 1):
        for i in range(rows):
            y = 0.1 + i * step
            steel.beam((sx * (W / 2 - 0.05), y, -D / 2 + 0.08), (sx * (W / 2 - 0.05), y + step, D / 2 - 0.08), 0.04)
            steel.beam((sx * (W / 2 - 0.05), y, D / 2 - 0.08), (sx * (W / 2 - 0.05), y + step, -D / 2 + 0.08), 0.04)
    for i in range(rows + 1):
        y = 0.08 + i * step
        for sz in (-1, 1):
            steel.box(W, 0.1, 0.06, (0, y - 0.01, sz * (D / 2 - 0.03)), 0.012, 1, cuts=3)
        for k in range(9):
            steel.box(W - 0.1, 0.025, 0.1, (0, y + 0.03, -D / 2 + 0.12 + k * (D - 0.24) / 8), 0.0, cuts=2)
    sign.box(W + 0.1, 0.52, 0.1, (0, H + 0.3, D / 2 - 0.02), 0.035, 3, cuts=4)
    for sx in (-1, 1):
        steel.beam((sx * W * 0.32, H + 0.1, -D / 2 + 0.1), (sx * W * 0.32, H + 0.5, D / 2 - 0.08), 0.045)


def pile():
    """Goods on the registry shelves: a short stack of image layers on a pallet."""
    wood, goods = Part('pile.wood'), Part('pile.paint')
    for x in (-0.33, 0, 0.33):
        wood.box(0.08, 0.07, 0.8, (x, 0.035, 0), 0.006, 1)
    for i in range(5):
        wood.box(0.82, 0.02, 0.12, (0, 0.08, -0.34 + i * 0.17), 0.004, 1)
    for k in range(3):
        goods.box(0.78, 0.13, 0.78, (0, 0.16 + k * 0.15, 0), 0.025, 2, cuts=1)


def server(w=1.1, h=1.7, d=1.2):
    paint, dark, light, steel = (Part('server.' + n) for n in ('paint', 'dark', 'light', 'steel'))
    paint.box(w, h, d, (0, h / 2, 0), 0.05, 3, cuts=3)
    dark.box(w * 0.84, h * 0.56, 0.03, (0, h * 0.66, d / 2), 0.012, 1, cuts=2)
    for i in range(5):
        y = h * 0.44 + i * h * 0.105
        steel.box(w * 0.76, h * 0.082, 0.04, (0, y, d / 2 + 0.014), 0.01, 1)
        for k in range(6):
            dark.box(w * 0.055, h * 0.045, 0.012, (-w * 0.3 + k * w * 0.075, y, d / 2 + 0.036), 0.0)
        light.ball(0.022, (w * 0.29, y, d / 2 + 0.036), 8)
        light.ball(0.022, (w * 0.22, y, d / 2 + 0.036), 8)
    for sx in (-1, 1):
        for i in range(6):
            dark.box(0.02, 0.03, d * 0.6, (sx * (w / 2 + 0.002), h * 0.5 + i * 0.1, 0), 0.006, 1)
        for sz in (-1, 1):
            dark.rod(0.07, 0.05, (sx * (w / 2 - 0.13), 0.0, sz * (d / 2 - 0.13)), seg=14)


def drum(R=0.85, H=1.25):
    paint, steel, dark = Part('drum.paint'), Part('drum.steel'), Part('drum.dark')
    b = 0.04
    prof = [(0, 0), (R - 0.05, 0), (R + 0.02, 0.015), (R + 0.03, 0.045), (R + 0.02, 0.075), (R, 0.09)]
    for y in (H * 0.27, H * 0.73):
        prof += [(R, y - 0.07), (R + b * 0.6, y - 0.035), (R + b, y), (R + b * 0.6, y + 0.035), (R, y + 0.07)]
    prof += [(R, H - 0.1), (R + 0.02, H - 0.08), (R + 0.03, H - 0.045), (R + 0.02, H - 0.005), (R - 0.02, H), (R - 0.06, H - 0.02), (R - 0.07, H - 0.05)]
    paint.lathe(prof, seg=56)
    steel.lathe([(R - 0.07, H - 0.055), (R * 0.72, H - 0.05), (R * 0.7, H - 0.035), (R * 0.36, H - 0.035), (R * 0.34, H - 0.05), (0, H - 0.05)], seg=56)
    dark.rod(0.12, 0.05, (R * 0.5, H - 0.03, 0.12), seg=24, bevel=0.012)
    dark.box(0.16, 0.025, 0.04, (R * 0.5, H + 0.0, 0.12), 0.006, 1)
    dark.rod(0.06, 0.04, (-R * 0.52, H - 0.03, -0.1), seg=18, bevel=0.01)


def port(w=0.95, h=1.0):
    paint, dark, steel = Part('port.paint'), Part('port.dark'), Part('port.steel')
    for sx in (-1, 1):
        paint.box(0.15, h, 0.3, (sx * (w / 2 - 0.075), h / 2, 0), 0.025, 2, cuts=1)
        steel.box(0.05, h - 0.12, 0.1, (sx * (w / 2 - 0.16), h / 2 - 0.02, 0), 0.01, 1)
    paint.box(w, 0.16, 0.34, (0, h - 0.07, 0), 0.03, 2, cuts=1)
    paint.box(1.15, 0.38, 0.16, (0, h + 0.2, 0), 0.04, 3, cuts=2)
    dark.box(w + 0.08, 0.07, 0.4, (0, 0.035, 0), 0.02, 2, cuts=1)
    for i in range(3):
        steel.box(w - 0.34, 0.05, 0.05, (0, h - 0.18 - i * 0.055, 0), 0.012, 1)


def jack():
    """One socket of a network switch."""
    dark, light = Part('jack.dark'), Part('jack.light')
    dark.box(0.24, 0.05, 0.035, (0, 0.02, -0.09), 0.008, 1)
    dark.box(0.24, 0.05, 0.035, (0, 0.02, 0.09), 0.008, 1)
    for sx in (-1, 1):
        dark.box(0.035, 0.05, 0.2, (sx * 0.105, 0.02, 0), 0.008, 1)
    dark.box(0.2, 0.012, 0.18, (0, 0.004, 0), 0.0)
    light.box(0.05, 0.02, 0.03, (-0.06, 0.012, 0.15), 0.004, 1)
    light.box(0.05, 0.02, 0.03, (0.06, 0.012, 0.15), 0.004, 1)


def bollard():
    Part('bollard.dark').lathe([(0, 0), (0.13, 0), (0.13, 0.03), (0.075, 0.045), (0.065, 0.15), (0.1, 0.18), (0.11, 0.21), (0.08, 0.235), (0, 0.24)], seg=20)


def crane(H=5.4, zf=5.0, zb=-5.5):
    paint, dark, white, light = (Part('crane.' + n) for n in ('paint', 'dark', 'white', 'light'))
    for z in (zf, zb):
        for sx in (-1, 1):
            paint.box(0.2, H, 0.24, (sx * 1.25, H / 2 + 0.1, z), 0.03, 2, cuts=3)
            dark.box(0.34, 0.24, 0.9, (sx * 1.25, 0.24, z), 0.05, 2)
            for dz in (-0.28, 0.28):
                dark.rod(0.13, 0.16, (sx * 1.25, 0.13, z + dz), (0, 0, 90), 18, 0.02)
        paint.box(2.7, 0.22, 0.22, (0, H, z), 0.03, 2, cuts=3)
        paint.box(2.3, 0.13, 0.13, (0, 1.25, z), 0.02, 1, cuts=2)
        for a, b in (((-1.2, 1.3, z), (0, H * 0.62, z)), ((1.2, 1.3, z), (0, H * 0.62, z)), ((0, H * 0.62, z), (-1.2, H - 0.1, z)), ((0, H * 0.62, z), (1.2, H - 0.1, z))):
            paint.beam(a, b, 0.08)
    L0, L1 = zf + 0.7, zb - 0.7
    for x in (-0.62, 0.62):
        paint.box(0.16, 0.12, L0 - L1, (x, H + 0.17, (L0 + L1) / 2), 0.02, 1, cuts=6)
        paint.box(0.12, 0.1, L0 - L1, (x, H + 0.68, (L0 + L1) / 2), 0.02, 1, cuts=6)
        n = 14
        for i in range(n):
            a = L1 + (L0 - L1) * i / n
            b = L1 + (L0 - L1) * (i + 1) / n
            paint.beam((x, H + 0.2, a), (x, H + 0.66, (a + b) / 2), 0.05)
            paint.beam((x, H + 0.66, (a + b) / 2), (x, H + 0.2, b), 0.05)
    n = 8
    for i in range(n + 1):
        z = L1 + (L0 - L1) * i / n
        paint.box(1.24, 0.07, 0.07, (0, H + 0.68, z), 0.01, 1)
    white.box(0.62, 0.62, 0.72, (1.65, H - 0.2, zf - 0.9), 0.05, 2, cuts=1)
    light.box(0.64, 0.28, 0.6, (1.65, H - 0.12, zf - 0.86), 0.02, 1)
    dark.box(0.72, 0.06, 0.82, (1.65, H + 0.14, zf - 0.9), 0.02, 1)


def trolley():
    dark, paint = Part('trolley.dark'), Part('trolley.paint')
    dark.box(1.5, 0.2, 0.95, (0, 0.38, 0), 0.03, 2, cuts=1)
    paint.box(0.7, 0.24, 0.6, (0, 0.56, 0), 0.03, 2)
    for sx in (-1, 1):
        for dz in (-0.3, 0.3):
            dark.rod(0.09, 0.1, (sx * 0.62, 0.33, dz), (0, 0, 90), 14)
    s = Part('spreader.paint')
    s.box(1.62, 0.09, 0.16, (0, 0.06, 0.24), 0.015, 1)
    s.box(1.62, 0.09, 0.16, (0, 0.06, -0.24), 0.015, 1)
    for x in (-0.76, 0, 0.76):
        s.box(0.12, 0.09, 0.72, (x, 0.06, 0), 0.015, 1)


def ship(L=15.0, B=3.6):
    """A container ship at the quay, bow to the right."""
    hull, low, white, light, dark = (Part('ship.' + n) for n in ('paint', 'deep', 'white', 'light', 'dark'))
    import bmesh as bmm
    from shapes import V

    def section(x):
        """Half width at the deck and at the water line."""
        f = (x + L / 2) / L
        deck = B / 2 * (1 - max(0, (f - 0.72) / 0.28) ** 2.2) * (1 - 0.18 * max(0, (0.1 - f) / 0.1))
        water = B / 2 * 0.94 * (1 - max(0, (f - 0.6) / 0.4) ** 1.7) * (1 - 0.5 * max(0, (0.14 - f) / 0.14))
        return max(deck, 0.03), max(water, 0.02)

    def skin(part, y0, y1, k0, k1, rise):
        bm = bmm.new()
        n = 40
        cols = []
        for i in range(n + 1):
            x = -L / 2 + L * i / n
            d, w = section(x)
            f = i / n
            up = rise * max(0, (f - 0.7) / 0.3) ** 1.6
            row = []
            for k in range(5):
                q = k / 4
                m = k0 + (k1 - k0) * q
                half = w + (d - w) * m
                row.append((half, y0 + (y1 + up - y0) * q))
            lean = 0.9 * max(0, (f - 0.9) / 0.1)
            cols.append([[bm.verts.new(V(x + lean * (y / 1.6) * 0.6, y, s * h)) for h, y in row] for s in (1, -1)])
        for a, b in zip(cols, cols[1:]):
            for k in range(4):
                bm.faces.new((a[0][k], b[0][k], b[0][k + 1], a[0][k + 1]))
                bm.faces.new((b[1][k], a[1][k], a[1][k + 1], b[1][k + 1]))
            bm.faces.new((a[0][4], b[0][4], b[1][4], a[1][4]))
        for e, flip in ((cols[0], False), (cols[-1], True)):
            for k in range(4):
                q = (e[0][k], e[0][k + 1], e[1][k + 1], e[1][k])
                bm.faces.new(q[::-1] if flip else q)
        bmm.ops.recalc_face_normals(bm, faces=bm.faces)
        part._take(bm)

    skin(low, -0.7, 0.12, 0.0, 0.25, 0)
    skin(hull, 0.12, 1.5, 0.25, 1.0, 0.75)
    x0 = -L / 2 + 1.5
    white.box(1.5, 0.7, 3.0, (x0, 1.8, 0), 0.05, 2, cuts=2)
    for i in range(3):
        white.box(1.3, 0.42, 2.5, (x0, 2.36 + i * 0.46, 0), 0.04, 2, cuts=2)
        light.box(1.32, 0.16, 2.2, (x0 + 0.01, 2.4 + i * 0.46, 0), 0.01, 1)
    white.box(1.1, 0.4, 3.5, (x0 + 0.1, 3.76, 0), 0.05, 2, cuts=2)
    light.box(1.13, 0.2, 3.3, (x0 + 0.12, 3.8, 0), 0.01, 1)
    dark.box(1.2, 0.07, 3.6, (x0 + 0.1, 4.0, 0), 0.02, 1)
    dark.rod(0.3, 1.0, (x0 - 0.65, 3.6, 0), seg=24, bevel=0.03)
    white.rod(0.04, 1.0, (x0 + 0.3, 4.5, 0), seg=8)
    white.box(0.06, 0.05, 0.9, (x0 + 0.3, 4.7, 0), 0.01, 1)
    white.rod(0.05, 1.2, (L / 2 - 1.0, 2.6, 0), seg=8)
    for i in range(8):
        dark.box(0.07, 0.24, B * 0.86, (x0 + 1.15 + i * 1.62, 1.6, 0), 0.01, 1)


def lock():
    p, s, d = Part('lock.paint'), Part('lock.steel'), Part('lock.dark')
    p.box(0.9, 0.72, 0.36, (0, 0.36, 0), 0.08, 4, cuts=1)
    pts = [(-0.27, 0.68)] + [(-0.27 * math.cos(a), 0.84 + 0.27 * math.sin(a)) for a in [math.pi * i / 14 for i in range(15)]] + [(0.27, 0.68)]
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        s.beam((x1, y1, 0), (x2, y2, 0), 0.11, 0.03)
    d.rod(0.085, 0.03, (0, 0.42, 0.185), (90, 0, 0), 20)
    d.prism([(-0.035, 0), (0.035, 0), (0.05, -0.22), (-0.05, -0.22)], 0.03, (0, 0.4, 0.185))


def folder(w=1.7, h=1.15):
    back, front, white = Part('folder.deep'), Part('folder.paint'), Part('folder.white')
    back.box(w, h, 0.07, (0, h / 2 + 0.08, -0.12), 0.03, 3, cuts=2)
    back.box(w * 0.4, 0.24, 0.07, (-w * 0.28, h + 0.1, -0.12), 0.03, 3)
    for i in range(3):
        white.box(w * 0.86, h * 0.86, 0.014, (0.01 * i, h / 2 + 0.1 + 0.02 * i, -0.07 + 0.045 * i), 0.004, 1, cuts=1)
    front.box(w, h * 0.84, 0.07, (0, h * 0.42, 0.12), 0.03, 3, (8, 0, 0), cuts=2)


def robot():
    paint, white, dark, light, steel = (Part('robot.' + n) for n in ('paint', 'white', 'dark', 'light', 'steel'))
    paint.box(1.0, 0.6, 0.66, (0, 0.33, 0), 0.12, 4, cuts=1)
    white.box(0.92, 0.6, 0.66, (0, 0.99, 0), 0.17, 5, cuts=1)
    dark.box(0.74, 0.34, 0.06, (0, 0.99, 0.315), 0.03, 3)
    for sx in (-1, 1):
        light.ball(0.062, (sx * 0.17, 1.0, 0.345), 16)
        dark.rod(0.1, 0.08, (sx * 0.49, 0.99, 0), (0, 0, 90), 20, 0.02)
        paint.box(0.15, 0.44, 0.24, (sx * 0.58, 0.36, 0.02), 0.06, 3)
        dark.box(0.26, 0.08, 0.5, (sx * 0.26, 0.03, 0.03), 0.03, 2)
    dark.rod(0.12, 0.09, (0, 0.66, 0), seg=20)
    steel.rod(0.02, 0.2, (0, 1.36, 0), seg=8)
    light.ball(0.06, (0, 1.48, 0), 12)


if __name__ == '__main__':
    out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else sys.argv[1]
    fresh()
    for make in (container, crate, layer, process, gear, daemon, terminal, registry, pile, server, drum, port, jack, bollard, crane, trolley, ship, lock, folder, robot):
        make()
    obs = finish()
    bake_shade(obs, samples=int(os.environ.get('SAMPLES', 128)))
    export(out, obs)
    tris = {n: len(o.data.polygons) for n, o in obs.items()}
    print('models', len({n.split('.')[0] for n in tris}), 'triangles', sum(tris.values()))
    for n in sorted(tris, key=tris.get, reverse=True)[:14]:
        print(f'  {n:18} {tris[n]}')
