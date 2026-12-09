import math
import os
import subprocess
import sys

FPS = 30
DURATION = 15
TOTAL_FRAMES = FPS * DURATION  # 450 frames

FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"
FONT_LATIN = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def ease_out(t: float) -> float:
    x = clamp01(t)
    return 1.0 - (1.0 - x) ** 3


def seg(t: float, s: float, e: float) -> float:
    return clamp01((t - s) / max(0.001, e - s))


class Canvas:
    def __init__(self, w: int, h: int, bg=(14, 59, 51)):
        self.w = w
        self.h = h
        self.buf = bytearray([bg[0], bg[1], bg[2]] * (w * h))

    def clear(self, bg):
        row = bytes([bg[0], bg[1], bg[2]]) * self.w
        for y in range(self.h):
            off = y * self.w * 3
            self.buf[off : off + self.w * 3] = row

    def rect(self, x0: int, y0: int, x1: int, y1: int, col, alpha: float = 1.0):
        x0 = max(0, x0)
        y0 = max(0, y0)
        x1 = min(self.w, x1)
        y1 = min(self.h, y1)
        if x0 >= x1 or y0 >= y1 or alpha <= 0.0:
            return
        r, g, b = col
        if alpha >= 0.999:
            span = bytes([r, g, b]) * (x1 - x0)
            row_bytes = (x1 - x0) * 3
            for y in range(y0, y1):
                off = (y * self.w + x0) * 3
                self.buf[off : off + row_bytes] = span
        else:
            ia = 1.0 - alpha
            for y in range(y0, y1):
                base = y * self.w * 3
                for x in range(x0, x1):
                    idx = base + x * 3
                    self.buf[idx] = int(self.buf[idx] * ia + r * alpha)
                    self.buf[idx + 1] = int(self.buf[idx + 1] * ia + g * alpha)
                    self.buf[idx + 2] = int(self.buf[idx + 2] * ia + b * alpha)

    def round_rect(self, x: int, y: int, rw: int, rh: int, rad: int, col, alpha: float = 1.0):
        rad = min(rad, rw // 2, rh // 2)
        if rw <= 0 or rh <= 0 or alpha <= 0:
            return
        x0 = max(0, x)
        y0 = max(0, y)
        x1 = min(self.w, x + rw)
        y1 = min(self.h, y + rh)
        r, g, b = col
        if rad <= 0:
            self.rect(x0, y0, x1, y1, col, alpha)
            return

        # Clean single-pass scanline rounded rect (zero overlapping corner artifacts)
        for py in range(y0, y1):
            if py < y + rad:
                dy = (y + rad) - py - 0.5
                inset = rad - math.sqrt(max(0.0, rad * rad - dy * dy))
            elif py >= y + rh - rad:
                dy = py - (y + rh - rad) + 0.5
                inset = rad - math.sqrt(max(0.0, rad * rad - dy * dy))
            else:
                inset = 0.0
            rx0 = max(x0, int(round(x + inset)))
            rx1 = min(x1, int(round(x + rw - inset)))
            if rx0 < rx1:
                if alpha >= 0.999:
                    off = (py * self.w + rx0) * 3
                    self.buf[off : off + (rx1 - rx0) * 3] = bytes([r, g, b]) * (rx1 - rx0)
                else:
                    ia = 1.0 - alpha
                    base = py * self.w * 3
                    for px in range(rx0, rx1):
                        idx = base + px * 3
                        self.buf[idx] = int(self.buf[idx] * ia + r * alpha)
                        self.buf[idx + 1] = int(self.buf[idx + 1] * ia + g * alpha)
                        self.buf[idx + 2] = int(self.buf[idx + 2] * ia + b * alpha)

    def circle(self, cx: float, cy: float, r: float, col, alpha: float = 1.0):
        if r <= 0 or alpha <= 0:
            return
        ri = int(math.ceil(r))
        x0 = max(0, int(cx - ri))
        x1 = min(self.w, int(cx + ri) + 1)
        y0 = max(0, int(cy - ri))
        y1 = min(self.h, int(cy + ri) + 1)
        r2 = r * r
        cr, cg, cb = col
        for y in range(y0, y1):
            dy = y - cy
            dy2 = dy * dy
            base = y * self.w * 3
            for x in range(x0, x1):
                dx = x - cx
                dist2 = dx * dx + dy2
                if dist2 <= r2:
                    edge = clamp01((r - math.sqrt(dist2)) * 1.1)
                    a = alpha * edge
                    if a >= 0.99:
                        idx = base + x * 3
                        self.buf[idx] = cr
                        self.buf[idx + 1] = cg
                        self.buf[idx + 2] = cb
                    elif a > 0.01:
                        idx = base + x * 3
                        ia = 1.0 - a
                        self.buf[idx] = int(self.buf[idx] * ia + cr * a)
                        self.buf[idx + 1] = int(self.buf[idx + 1] * ia + cg * a)
                        self.buf[idx + 2] = int(self.buf[idx + 2] * ia + cb * a)

    def ellipse(self, cx: float, cy: float, rx: float, ry: float, col, alpha: float = 1.0, ring: bool = False):
        if rx <= 0 or ry <= 0 or alpha <= 0:
            return
        x0 = max(0, int(cx - rx - 2))
        x1 = min(self.w, int(cx + rx + 3))
        y0 = max(0, int(cy - ry - 2))
        y1 = min(self.h, int(cy + ry + 3))
        cr, cg, cb = col
        for y in range(y0, y1):
            ny = (y - cy) / ry
            ny2 = ny * ny
            base = y * self.w * 3
            for x in range(x0, x1):
                nx = (x - cx) / rx
                d = math.sqrt(nx * nx + ny2)
                if ring:
                    a = alpha * clamp01(1.0 - abs(d - 1.0) * min(rx, ry) * 0.45)
                else:
                    a = alpha * clamp01((1.0 - d) * min(rx, ry) * 0.6)
                if a > 0.01:
                    idx = base + x * 3
                    ia = 1.0 - a
                    self.buf[idx] = int(self.buf[idx] * ia + cr * a)
                    self.buf[idx + 1] = int(self.buf[idx + 1] * ia + cg * a)
                    self.buf[idx + 2] = int(self.buf[idx + 2] * ia + cb * a)

    def line(self, x0: float, y0: float, x1: float, y1: float, col, thickness: float = 2.0, alpha: float = 1.0):
        steps = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        if steps <= 0:
            return
        rad = thickness * 0.5
        for i in range(0, steps + 1, max(1, int(rad))):
            u = i / steps
            self.circle(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, rad, col, alpha)

    def poly_trapezoid(self, y0: int, y1: int, x0_l: float, x0_r: float, x1_l: float, x1_r: float, col, alpha: float = 1.0):
        y_start = max(0, y0)
        y_end = min(self.h, y1)
        span_y = max(1, y1 - y0)
        for y in range(y_start, y_end):
            u = (y - y0) / span_y
            xl = int(x0_l + (x1_l - x0_l) * u)
            xr = int(x0_r + (x1_r - x0_r) * u)
            self.rect(xl, y, xr, y + 1, col, alpha)

    def footprint(self, cx: float, cy: float, sc: float, is_right: bool, col, alpha: float):
        side = 1 if is_right else -1
        # Pure shoe sole footprint silhouette (no human face or body)
        self.ellipse(cx + side * 2 * sc, cy - 10 * sc, 9.0 * sc, 13.0 * sc, col, alpha)
        self.ellipse(cx - side * 1 * sc, cy + 13 * sc, 6.8 * sc, 8.2 * sc, col, alpha)


def draw_frame(c: Canvas, w: int, h: int, t: float):
    portrait = h > w

    if t < 3.0:
        c.clear((21, 30, 28))
    elif t < 12.0:
        c.clear((13, 38, 33))
    else:
        c.clear((14, 59, 51))

    # Subtle architectural grid
    step = 48 if portrait else 64
    for gx in range(0, w, step):
        c.rect(gx, 0, gx + 1, h, (255, 255, 255), 0.03)
    for gy in range(0, h, step):
        c.rect(0, gy, w, gy + 1, (255, 255, 255), 0.03)

    # SCENE 1 (0 - 3s): Wasted kinetic energy on ordinary walkway
    if t < 3.1:
        a = ease_out(seg(t, 0.0, 0.35)) * (1.0 - seg(t, 2.75, 3.1))
        fy0 = int(h * (0.45 if portrait else 0.48))
        fy1 = int(h * 0.92)
        c.poly_trapezoid(fy0, fy1, w * 0.32, w * 0.68, w * 0.08, w * 0.92, (32, 43, 40), a)

        for i in range(1, 7):
            fy = int(fy0 + (fy1 - fy0) * i / 6)
            sp = 0.18 + 0.24 * (i / 6)
            c.rect(int(w * (0.5 - sp)), fy, int(w * (0.5 + sp)), fy + 2, (255, 255, 255), 0.08 * a)

        step_times = [0.25, 0.70, 1.15, 1.60, 2.05, 2.45]
        for idx, st in enumerate(step_times):
            local = t - st
            if 0.0 < local < 1.35:
                sa = math.sin((local / 1.35) * math.pi) * 0.8 * a
                prog_y = idx / (len(step_times) - 1)
                fy = fy1 - 55 - prog_y * (fy1 - fy0 - 85)
                is_r = (idx % 2 == 0)
                fx = w * 0.5 + (28 if is_r else -28) * (1.0 - prog_y * 0.4)
                sc = 1.15 - prog_y * 0.45
                c.ellipse(fx, fy, (18 + local * 26) * sc, (8 + local * 12) * sc, (180, 190, 185), sa * 0.55, ring=True)
                c.footprint(fx, fy, sc, is_r, (148, 163, 158), sa)

        bar_w = int(w * (0.52 if portrait else 0.34))
        bx = w // 2 - bar_w // 2
        by = int(h * (0.37 if portrait else 0.40))
        c.round_rect(bx, by, bar_w, 8, 4, (255, 255, 255), 0.12 * a)
        p1 = seg(t, 0.0, 3.0)
        c.round_rect(bx, by, max(8, int(bar_w * (1.0 - p1 * 0.65))), 8, 4, (199, 138, 91), a)

    # SCENE 2 (3 - 6s): 3-Layer Piezoelectric Tile Cross-Section
    if 2.9 <= t < 6.1:
        a = ease_out(seg(t, 2.9, 3.25)) * (1.0 - seg(t, 5.75, 6.1))
        p2 = seg(t, 3.0, 6.0)
        press1 = math.sin(clamp01((t - 3.6) / 0.85) * math.pi)
        press2 = math.sin(clamp01((t - 4.7) / 0.85) * math.pi)
        press = max(press1, press2)
        glow = ease_out(clamp01((t - 3.7) / 1.4))

        box_w = int(w * (0.72 if portrait else 0.34))
        box_x = (w - box_w) // 2 if portrait else int(w * 0.08)
        base_y = int(h * (0.38 if portrait else 0.40))
        comp = int(press * 14)

        # Shoe sole silhouette pressing tile (zero person/face)
        shoe_drop = (1.0 - ease_out(seg(t, 3.1, 3.7))) * -40
        shoe_y = base_y - 44 + int(comp * 1.4 + shoe_drop)
        sx = box_x + box_w * 0.5
        c.ellipse(sx, shoe_y, 64, 13, (230, 226, 216), a)
        c.round_rect(int(sx - 60), shoe_y - 22, 42, 18, 6, (230, 226, 216), a)
        c.ellipse(sx + 18, shoe_y - 10, 44, 14, (230, 226, 216), a)

        # Layer 1: Top Tile
        l1_y = base_y + comp
        c.round_rect(box_x, l1_y, box_w, 38, 6, (213, 207, 194), a)
        if press > 0.2:
            c.rect(box_x + 4, l1_y + 34, box_x + box_w - 4, l1_y + 38, (74, 222, 128), a)

        # Layer 2: Springs & Piezo Discs
        l2_y = l1_y + 46
        l2_h = int(74 - comp * 0.6)
        c.round_rect(box_x + 12, l2_y, box_w - 24, l2_h, 6, (21, 56, 48), a)

        for frac in (0.22, 0.78):
            spx = box_x + box_w * frac
            pts = []
            coils = 5
            for k in range(coils + 1):
                cy = l2_y + 8 + ((l2_h - 16) * k) / coils
                cx = spx + (-14 if k % 2 == 0 else 14)
                pts.append((cx, cy))
            for k in range(coils):
                c.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], (159, 181, 174), 3.0, a)

        disc_col = (74, 222, 128) if press > 0.15 else (45, 212, 191)
        for d in range(3):
            dy = l2_y + 14 + int(d * (l2_h - 28) / 3)
            c.round_rect(int(box_x + box_w * 0.5 - 38), dy, 76, 10, 4, disc_col, a)

        # Layer 3: Collection & Protection Unit
        l3_y = base_y + 132
        c.round_rect(box_x + 12, l3_y, box_w - 24, 62, 8, (11, 36, 30), a)
        bar_span = (box_w - 88) // 5
        for b in range(5):
            active = glow > b * 0.18
            col = (74, 222, 128) if active else (45, 70, 62)
            c.round_rect(box_x + 36 + b * bar_span, l3_y + 18, max(8, bar_span - 8), 26, 4, col, a)

        # Conduit routed cleanly underneath Layer 3 so it never crosses layer text
        bol_x = int(w * 0.5) if portrait else int(w * 0.83)
        bol_y = int(h * 0.77) if portrait else (base_y + 190)
        if portrait:
            csx = int(box_x + box_w * 0.5)
            csy = l3_y + 62
            c.line(csx, csy, bol_x, bol_y - 30, (74, 222, 128), 4.0, 0.45 * a)
            pt = (p2 * 3.0) % 1.0
            c.circle(csx, csy + (bol_y - 30 - csy) * pt, 7, (74, 222, 128), a)
        else:
            cx0 = int(box_x + box_w * 0.5)
            cy0 = l3_y + 62
            cy_rail = l3_y + 84
            c.line(cx0, cy0, cx0, cy_rail, (74, 222, 128), 3.5, 0.5 * a)
            c.line(cx0, cy_rail, bol_x, cy_rail, (74, 222, 128), 3.5, 0.5 * a)
            c.line(bol_x, cy_rail, bol_x, bol_y, (74, 222, 128), 3.5, 0.5 * a)
            pt = (p2 * 3.0) % 1.0
            c.circle(cx0 + (bol_x - cx0) * pt, cy_rail, 6, (74, 222, 128), a)

        # Lamp glow
        if glow > 0.05:
            c.circle(bol_x, bol_y - 90, 45 + glow * 55, (74, 222, 128), 0.28 * glow * a)
            c.circle(bol_x, bol_y - 90, 26 + glow * 28, (134, 239, 172), 0.45 * glow * a)
        c.round_rect(bol_x - 16, bol_y - 110, 32, 110, 6, (36, 74, 64), a)
        lamp_col = (134, 239, 172) if glow > 0.2 else (71, 85, 105)
        c.round_rect(bol_x - 12, bol_y - 102, 24, 26, 4, lamp_col, a)

    # SCENE 3 (6 - 9s): Illuminated Walkway & Green Carbon-Absorbing Units
    if 5.9 <= t < 9.1:
        a = ease_out(seg(t, 5.9, 6.25)) * (1.0 - seg(t, 8.75, 9.1))
        p3 = seg(t, 6.0, 9.0)
        hor_y = int(h * (0.40 if portrait else 0.38))
        bot_y = int(h * 0.90)
        rows = 8
        cols = 5

        for r in range(rows):
            t0 = r / rows
            t1 = (r + 1) / rows
            y0 = int(hor_y + (bot_y - hor_y) * (t0 * t0 * 0.55 + t0 * 0.45))
            y1 = int(hor_y + (bot_y - hor_y) * (t1 * t1 * 0.55 + t1 * 0.45))
            hw0 = w * (0.09 + 0.34 * t0)
            hw1 = w * (0.09 + 0.34 * t1)
            for col_i in range(cols):
                c0 = -1.0 + (2.0 * col_i) / cols
                c1 = -1.0 + (2.0 * (col_i + 1)) / cols
                is_step = ((r + col_i) % 2 == 0) and (col_i in (1, 2, 3))
                wave = clamp01((p3 * 1.4 - (rows - r) * 0.08) * 2.5)
                lit = is_step and wave > 0.2
                tile_col = (74, 222, 128) if lit else (22, 53, 46)
                tile_alpha = (0.3 + 0.55 * wave) * a if lit else a
                c.poly_trapezoid(
                    y0,
                    max(y0 + 1, y1 - 2),
                    w * 0.5 + hw0 * c0 + 2,
                    w * 0.5 + hw0 * c1 - 2,
                    w * 0.5 + hw1 * c0 + 2,
                    w * 0.5 + hw1 * c1 - 2,
                    tile_col,
                    tile_alpha,
                )

        for idx, d in enumerate((0.22, 0.52, 0.82)):
            py = int(hor_y + (bot_y - hor_y) * (d * d * 0.55 + d * 0.45))
            hw = w * (0.09 + 0.34 * d)
            sz = int(24 + d * 28)
            for side in (-1, 1):
                px = int(w * 0.5 + side * (hw + sz * 0.9))
                c.round_rect(int(px - sz * 0.7), int(py - sz * 0.35), int(sz * 1.4), int(sz * 0.55), 5, (36, 74, 64), a)
                fol = (22, 163, 74) if idx % 2 == 0 else (34, 197, 94)
                c.circle(px, py - sz * 0.5, sz * 0.52, fol, a)
                c.circle(px - sz * 0.38, py - sz * 0.38, sz * 0.38, fol, a)
                c.circle(px + sz * 0.38, py - sz * 0.38, sz * 0.38, fol, a)

                cycle = (p3 * 2.0 + idx * 0.3) % 1.0
                co2_y = py - sz * 1.6 + cycle * sz
                c.circle(px, co2_y, 11, (167, 243, 208), (1.0 - cycle) * 0.75 * a)

    # SCENE 4 (9 - 12s): Visitor App UI
    if 8.9 <= t < 12.1:
        a = ease_out(seg(t, 8.9, 9.25)) * (1.0 - seg(t, 11.75, 12.1))
        anim = ease_out(seg(t, 9.15, 10.9))

        pw = int(w * 0.54) if portrait else 256
        ph = int(h * 0.54) if portrait else 470
        px = (w - pw) // 2 if portrait else int(w * 0.14)
        py = int(h * 0.30) if portrait else (h - ph) // 2 + 25

        c.round_rect(px, py, pw, ph, 26, (10, 33, 28), a)
        c.round_rect(px + 10, py + 10, pw - 20, ph - 20, 18, (246, 245, 241), a)

        bars = (0.45, 0.65, 0.85, 0.72, 1.0)
        chart_base = py + ph - 145
        bw = max(12, (pw - 72) // len(bars) - 8)
        for idx, bh in enumerate(bars):
            hv = int(95 * bh * anim)
            bx = px + 36 + idx * (bw + 8)
            col = (22, 163, 74) if idx == 4 else (74, 222, 128)
            c.round_rect(bx, chart_base - hv, bw, max(2, hv), 4, col, a)

        c.round_rect(px + 28, py + ph - 58, pw - 56, 32, 8, (14, 59, 51), a)

        if not portrait:
            p4 = seg(t, 9.0, 12.0)
            for idx in range(3):
                ia = ease_out(clamp01((p4 - idx * 0.16) * 3.0)) * a
                iy = int(h * 0.42 + idx * 115)
                c.round_rect(int(w * 0.44), iy - 34, int(w * 0.46), 86, 12, (255, 255, 255), 0.08 * ia)

    # SCENE 5 (12 - 15s): Quba Boulevard & Landmarks
    if t >= 11.9:
        a = ease_out(seg(t, 11.9, 12.25))
        p5 = seg(t, 12.0, 15.0)
        hor_y = int(h * (0.62 if portrait else 0.60))

        peaks = [
            (0.0, 0), (0.16, -68), (0.32, -22), (0.48, -84),
            (0.66, -20), (0.84, -58), (1.0, -12),
        ]
        for x in range(w):
            xf = x / w
            py_off = 0
            for i in range(len(peaks) - 1):
                if peaks[i][0] <= xf <= peaks[i + 1][0]:
                    u = (xf - peaks[i][0]) / (peaks[i + 1][0] - peaks[i][0])
                    py_off = int(peaks[i][1] + (peaks[i + 1][1] - peaks[i][1]) * u)
                    break
            c.rect(x, hor_y + py_off, x + 1, hor_y + 8, (24, 74, 64), a)

        def dome_complex(cx: int, sc: float, green_dome: bool):
            bw = int(75 * sc)
            bh = int(36 * sc)
            c.rect(cx - bw, hor_y - bh, cx + bw, hor_y, (234, 230, 220), a)
            for mx in (-86, 76):
                mx_i = int(cx + mx * sc)
                mw = max(4, int(10 * sc))
                mh = int(96 * sc)
                c.rect(mx_i, hor_y - mh, mx_i + mw, hor_y, (234, 230, 220), a)
                c.circle(mx_i + mw / 2, hor_y - mh, mw * 0.6, (234, 230, 220), a)
            c.circle(cx, hor_y - bh, 26 * sc, (22, 163, 74) if green_dome else (234, 230, 220), a)
            for dx in (-42, 42):
                c.circle(cx + dx * sc, hor_y - bh, 15 * sc, (234, 230, 220), a)

        sc_m = 0.65 if portrait else 0.9
        dome_complex(int(w * 0.24), sc_m, True)
        dome_complex(int(w * 0.76), sc_m, False)

        c.rect(0, hor_y, w, h, (9, 35, 30), a)
        pg = ease_out(seg(t, 12.1, 13.8))
        c.poly_trapezoid(hor_y, h, w * 0.45, w * 0.55, w * (0.5 - 0.24 * pg), w * (0.5 + 0.24 * pg), (22, 163, 74), a)

        for i in range(6):
            ty = int(hor_y + 16 + ((h - hor_y - 30) * i) / 6)
            tw = int(30 + i * 24)
            pulse = 0.45 + 0.4 * math.sin(p5 * 6.0 - i)
            c.round_rect(w // 2 - tw // 2, ty, tw, 12, 4, (167, 243, 208), pulse * a)


def build_filter_complex(w: int, h: int) -> str:
    portrait = h > w
    filters = []

    def dt(text, font, size, color, x, y, enable_expr):
        esc = text.replace(":", "\\:").replace("'", "\\'")
        return (
            f"drawtext=fontfile={font}:text='{esc}':fontcolor={color}:"
            f"fontsize={size}:x={x}:y={y}:text_shaping=1:enable='{enable_expr}'"
        )

    # Pure Arabic scene labels (no unsupported glyphs)
    scene_headers = [
        ("المشهد الأول - الطاقة المهدرة", "between(t,0,3)"),
        ("المشهد الثاني - تحت البلاطة", "between(t,3,6)"),
        ("المشهد الثالث - المسار البيئي", "between(t,6,9)"),
        ("المشهد الرابع - التطبيق التفاعلي", "between(t,9,12)"),
        ("المشهد الخامس - جادة قباء ومعالم المدينة", "between(t,12,15)"),
    ]
    for txt, expr in scene_headers:
        filters.append(dt(txt, FONT_REG, 18 if portrait else 16, "#9EC5BA", "(w-text_w)/2", "40" if portrait else "28", expr))

    # Scene 1 text (0-3s)
    filters.append(dt("3.77 مليون زائر في ربع واحد", FONT_BOLD, 38 if portrait else 48, "#F6F5F1", "(w-text_w)/2", str(int(h * 0.21)), "between(t,0.1,3.0)"))
    filters.append(dt("طاقة تهدر... وممرات لا تتفاعل", FONT_REG, 26 if portrait else 30, "#C78A5B", "(w-text_w)/2", str(int(h * (0.29 if portrait else 0.31))), "between(t,0.2,3.0)"))

    # Scene 2 text (3-6s)
    filters.append(dt("المسار التقني: كيف تولد البلاطة الكهرباء؟", FONT_BOLD, 28 if portrait else 36, "#FFFFFF", "(w-text_w)/2", str(int(h * (0.14 if portrait else 0.15))), "between(t,3.0,6.0)"))
    if not portrait:
        bx_end = int(w * 0.44)
        by0 = int(h * 0.40)
        filters.append(dt("1. البلاطة السطحية", FONT_REG, 21, "#E6E2D8", str(bx_end), str(by0 + 10), "between(t,3.1,6.0)"))
        filters.append(dt("2. الزنبرك والأقراص", FONT_REG, 21, "#4ADE80", str(bx_end), str(by0 + 74), "between(t,3.1,6.0)"))
        filters.append(dt("3. التجميع والحماية", FONT_REG, 21, "#2DD4BF", str(bx_end), str(by0 + 150), "between(t,3.1,6.0)"))
        filters.append(dt("إنارة ذكية نظيفة", FONT_BOLD, 20, "#86EFAC", str(int(w * 0.83 - 72)), str(by0 + 215), "between(t,3.5,6.0)"))
    else:
        filters.append(dt("1. البلاطة  -  2. الزنبرك والأقراص  -  3. التجميع", FONT_REG, 19, "#A7F3D0", "(w-text_w)/2", str(int(h * 0.87)), "between(t,3.1,6.0)"))

    # Scene 3 text (6-9s)
    filters.append(dt("المسار البيئي: إضاءة تفاعلية ووحدات خضراء", FONT_BOLD, 26 if portrait else 36, "#FFFFFF", "(w-text_w)/2", str(int(h * (0.14 if portrait else 0.15))), "between(t,6.0,9.0)"))
    filters.append(dt("تمتص الكربون وتلطف الأجواء المحيطة بالمشاة", FONT_REG, 20 if portrait else 22, "#A7F3D0", "(w-text_w)/2", str(int(h * (0.20 if portrait else 0.23))), "between(t,6.1,9.0)"))

    # Scene 4 text (9-12s)
    pw = int(w * 0.54) if portrait else 256
    ph = int(h * 0.54) if portrait else 470
    px = (w - pw) // 2 if portrait else int(w * 0.14)
    py = int(h * 0.30) if portrait else (h - ph) // 2 + 25
    filters.append(dt("خطوات اليوم", FONT_REG, 15, "#51635E", f"{px}+({pw}-text_w)/2", str(py + 40), "between(t,9.0,12.0)"))
    filters.append(dt("8,420", FONT_MONO, 30, "#0E3B33", f"{px}+({pw}-text_w)/2", str(py + 68), "between(t,9.2,12.0)"))
    filters.append(dt("الطاقة المولدة: 36 واط ساعة", FONT_BOLD, 16, "#16A34A", f"{px}+({pw}-text_w)/2", str(py + 116), "between(t,9.3,12.0)"))
    filters.append(dt("النقاط الخضراء: 240 نقطة", FONT_BOLD, 17, "#0E3B33", f"{px}+({pw}-text_w)/2", str(py + ph - 104), "between(t,9.4,12.0)"))
    filters.append(dt("استبدل نقاطك بمزايا", FONT_REG, 13, "#FFFFFF", f"{px}+({pw}-text_w)/2", str(py + ph - 49), "between(t,9.2,12.0)"))

    if not portrait:
        filters.append(dt("المسار التفاعلي: تطبيق الزائر", FONT_BOLD, 34, "#FFFFFF", str(int(w * 0.46)), str(int(h * 0.22)), "between(t,9.0,12.0)"))
        filters.append(dt("بيانات فورية للخطوات والطاقة والأثر البيئي", FONT_BOLD, 21, "#4ADE80", str(int(w * 0.46)), str(int(h * 0.40)), "between(t,9.1,12.0)"))
        filters.append(dt("240 نقطة خضراء قابلة للاستبدال بمزايا", FONT_BOLD, 21, "#4ADE80", str(int(w * 0.46)), str(int(h * 0.56)), "between(t,9.4,12.0)"))
        filters.append(dt("مشاركة مستدامة في معالم المدينة المنورة", FONT_BOLD, 21, "#4ADE80", str(int(w * 0.46)), str(int(h * 0.72)), "between(t,9.7,12.0)"))
    else:
        filters.append(dt("المسار التفاعلي: تطبيق الزائر", FONT_BOLD, 28, "#FFFFFF", "(w-text_w)/2", str(int(h * 0.15)), "between(t,9.0,12.0)"))
        filters.append(dt("بيانات فورية ونقاط خضراء مستدامة", FONT_REG, 20, "#A7F3D0", "(w-text_w)/2", str(int(h * 0.21)), "between(t,9.1,12.0)"))

    # Scene 5 text (12-15s)
    filters.append(dt("GreenSteps", FONT_LATIN, 48 if portrait else 60, "#FFFFFF", "(w-text_w)/2", str(int(h * (0.20 if portrait else 0.18))), "between(t,12.0,15.0)"))
    filters.append(dt("ممر سياحي ذكي ومستدام في المدينة المنورة", FONT_BOLD, 23 if portrait else 28, "#A7F3D0", "(w-text_w)/2", str(int(h * (0.29 if portrait else 0.28))), "between(t,12.1,15.0)"))
    filters.append(dt("جادة قباء - محيط المسجد النبوي - جبل أحد - فريق درب", FONT_REG, 16 if portrait else 19, "#D1DFDA", "(w-text_w)/2", str(int(h * (0.35 if portrait else 0.35))), "between(t,12.2,15.0)"))

    return ",".join(filters)


def render_video(w: int, h: int, out_path: str):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    vf = build_filter_complex(w, h)
    cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{w}x{h}",
        "-r", str(FPS),
        "-i", "-",
        "-vf", vf,
        "-an",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        out_path,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    canvas = Canvas(w, h)
    assert proc.stdin is not None
    for frame_idx in range(TOTAL_FRAMES):
        t = frame_idx / FPS
        draw_frame(canvas, w, h, t)
        proc.stdin.write(canvas.buf)
    proc.stdin.close()
    err = proc.stderr.read() if proc.stderr else b""
    proc.wait()
    if proc.returncode != 0:
        sys.stderr.write(err.decode("utf-8", errors="ignore"))
        raise RuntimeError(f"ffmpeg failed for {out_path}")
    print(f"Rendered {out_path} ({os.path.getsize(out_path)} bytes)")


if __name__ == "__main__":
    render_video(1280, 720, "public/videos/greensteps-15s-16x9.mp4")
    render_video(720, 1280, "public/videos/greensteps-15s-9x16.mp4")
