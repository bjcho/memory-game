"""과일·채소 카드 그림 만들기.

아이가 그린 원본(source/drawing-01.jpg)에서 그림마다 연필 선을 그대로 떼어 내고,
선 아래에 크레용 느낌으로 색을 칠해 fruits/<id>.webp (512x512, 투명 배경)로 저장한다.
아이가 그림을 더 그려 오면 source/에 넣고 아래 KID 표에 한 줄 더하면 된다.

    pip install pillow numpy
    python tools/make_fruits.py
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'fruits')
SIZE = 512
MARGIN = 0.08

# 그림마다: id, 이름, 원본 파일, 잘라낼 상자(원본 픽셀), 기본 색, 그리고 선택 항목
#   seeds:  [(x, y, 색)] 그 점이 있는 칸만 다른 색 (원본 좌표)
#   patches:[([(x, y), ...], 색)] 그 다각형 안을 다른 색 (선 안쪽만)
#   gap:    선 틈을 막는 굵기(px). 포도처럼 알이 붙은 그림은 크게
#   ink:    색칠 경계로 볼 선의 진하기(0~255, 클수록 흐린 선도 경계)
#   cut:    이보다 흐린 연필 자국은 지움
#   tint:   선 둘레를 진하게 칠할 색, tintw: 그 굵기(px, 기본 4) — 수박 줄무늬는 굵게
#   trace:  흐린 연필 선도 검정으로 진하게 따라 그림 (귤, 호박 안쪽 선)
LEAF = '#5BAE3A'
ROTATE = 90  # 스캔이 옆으로 누워 있어서 왼쪽으로 90도 돌려 꼭지를 위로


def ell(cx, cy, rx, ry):
    """An ellipse as a polygon, for patches."""
    import math
    return [(cx + rx * math.cos(t / 20 * math.pi), cy + ry * math.sin(t / 20 * math.pi)) for t in range(40)]


KID = [
    dict(id='watermelon', name='수박', box=(265, 220, 645, 730), color='#5CBF4A', tint='#1F6B22', tintw=11),
    dict(id='cucumber', name='오이', box=(855, 240, 1295, 455), color='#6CBF4E', cut=165, tint='#3F8F33'),
    dict(id='eggplant', name='가지', box=(855, 530, 1295, 725), color='#7A3D9E', cut=165,
         seeds=[(1100, 612, '#A779C9')],
         patches=[(ell(1225, 625, 32, 62), LEAF)]),
    dict(id='carrot', name='당근', box=(340, 805, 695, 945), color='#FF8A24', tint='#E06A10',
         seeds=[(645, 848, LEAF), (645, 883, LEAF)]),
    dict(id='sweetpotato', name='고구마', box=(800, 740, 1170, 960), color='#A23F7E', seeds=[(1050, 850, '#FFD45C')]),
    dict(id='pumpkin', name='호박', box=(1230, 810, 1595, 1270), color='#EE7F1E', tint='#C85F10', gap=14, trace=True),
    dict(id='banana', name='바나나', box=(245, 1145, 490, 1420), color='#FFD836', ink=205, cut=215, gap=5,
         seeds=[(455, 1390, '#9A6A35')]),
    dict(id='strawberry', name='딸기', box=(585, 1185, 845, 1370), color='#E8333C',
         patches=[(ell(818, 1282, 30, 34), LEAF)]),
    dict(id='cherry', name='체리', box=(910, 1060, 1130, 1320), color='#E02A45',
         patches=[([(990, 1110), (1120, 1180), (1120, 1215), (990, 1140)], '#7A9A3A')]),
    dict(id='tangerine', name='귤', box=(1160, 1345, 1410, 1660), color='#FFAE22', seeds=[(1373, 1500, '#7BB342')], tint='#F08000', trace=True),
    dict(id='apple', name='사과', box=(325, 1615, 670, 1930), color='#E8393B', seeds=[(625, 1812, LEAF)]),
    dict(id='tomato', name='토마토', box=(925, 1655, 1190, 1940), color='#F2463A',
         patches=[(ell(1145, 1800, 42, 52), LEAF)]),
    dict(id='grape', name='포도', box=(475, 1985, 830, 2170), color='#7D49B6', gap=11, ink=205, tint='#5A2F8E'),
]


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def disk(mask, r):
    """Grow a boolean mask by r pixels."""
    if r <= 0:
        return mask
    out = mask.copy()
    h, w = mask.shape
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy > r * r + r or (dx == 0 and dy == 0):
                continue
            ys, yd = (slice(dy, h), slice(0, h - dy)) if dy >= 0 else (slice(0, h + dy), slice(-dy, h))
            xs, xd = (slice(dx, w), slice(0, w - dx)) if dx >= 0 else (slice(0, w + dx), slice(-dx, w))
            out[ys, xs] |= mask[yd, xd]
    return out


def shrink(mask, r):
    return ~disk(~mask, r)


def flood(free, seeds):
    """Pixels of `free` reachable from seeds (4-neighbour)."""
    h, w = free.shape
    seen = np.zeros_like(free)
    stack = [(y, x) for x, y in seeds if 0 <= x < w and 0 <= y < h and free[y, x]]
    for y, x in stack:
        seen[y, x] = True
    while stack:
        y, x = stack.pop()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and free[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                stack.append((ny, nx))
    return seen


def line_alpha(gray, cut=200):
    """Pencil darkness -> alpha. Paper and guide sketches fainter than `cut` vanish."""
    return np.clip((cut - gray) / 90.0, 0, 1)


def crayon(shape, seed):
    """Crayon texture: a brightness multiplier (~0.85..1.05) and an alpha with a few paper specks."""
    h, w = shape
    rng = np.random.default_rng(seed)
    small = rng.random((h // 6 + 2, w // 6 + 2))
    big = np.array(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)) / 255.0
    yy, xx = np.mgrid[0:h, 0:w]
    streak = (np.sin((xx * 0.9 + yy * 0.5) * 0.55 + rng.random() * 6) + 1) / 2
    fine = rng.random((h, w))
    shade = 0.88 + 0.10 * big + 0.06 * streak
    alpha = 0.94 - 0.2 * (fine > 0.95) - 0.08 * streak * (big > 0.6)
    return shade, np.clip(alpha, 0, 1)


def polymask(shape, pts):
    im = Image.new('L', (shape[1], shape[0]), 0)
    ImageDraw.Draw(im).polygon(pts, fill=255)
    return np.array(im) > 127


def colour_inside(gray, o):
    """Colour inside the pencil lines. Returns rgb (h,w,3) and the coloured area (h,w)."""
    h, w = gray.shape
    ink = gray < o.get('ink', 175)
    gap = o.get('gap', 6)
    # Outside = reachable from the border once small gaps in the lines are closed.
    walls = disk(ink, gap)
    border = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    outside = flood(~walls, border)
    # Inside = everything the outside cannot reach, once the outside is grown back up to the lines.
    inside = ~disk(outside, gap + 2)
    # Drop slivers (the gap between two stem lines, faint sketch lines): keep only parts wider than ~8px.
    core = shrink(inside, 4)
    ys, xs = np.nonzero(core)
    inside = disk(flood(inside, list(zip(xs.tolist(), ys.tolist()))), 4) & ~disk(outside, gap)
    rgb = np.zeros((h, w, 3))
    rgb[:] = hexrgb(o['color'])
    if o.get('tint'):
        rgb[disk(ink, o.get('tintw', 4)) & inside] = hexrgb(o['tint'])
    split = disk(ink, 3)
    for x, y, c in o.get('seeds', []):
        part = disk(flood(inside & ~split, [(x, y)]), 4) & inside
        rgb[part] = hexrgb(c)
    for pts, c in o.get('patches', []):
        rgb[polymask(gray.shape, pts) & inside] = hexrgb(c)
    return rgb, inside


def kid_card(o, seed):
    x0, y0, x1, y1 = o['box']
    gray = np.array(Image.open(os.path.join(ROOT, 'source', o.get('src', 'drawing-01.jpg'))).convert('L').crop(o['box'])).astype(float)
    local = dict(o)
    local['seeds'] = [(x - x0, y - y0, c) for x, y, c in o.get('seeds', [])]
    local['patches'] = [([(x - x0, y - y0) for x, y in pts], c) for pts, c in o.get('patches', [])]
    rgb, inside = colour_inside(gray, local)
    la = line_alpha(gray, o.get('cut', 200))
    if o.get('trace'):
        # Go over faint lines in dark pencil: anything clearly greyer than the paper becomes a full line.
        faint = np.array(Image.fromarray(gray.astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(float)
        la = np.maximum(la, np.clip((232.0 - faint) / 30.0, 0, 1))
    return compose(rgb, inside, la, seed)


def compose(rgb, inside, la, seed, rotate=ROTATE):
    """Crayon colour under pencil lines -> RGBA card."""
    shade, ta = crayon(inside.shape, seed)
    col = np.clip(rgb * shade[..., None], 0, 255)
    fa = inside * ta
    pencil = np.array([58, 50, 52], float)
    out_a = la + fa * (1 - la)
    out_rgb = (pencil * la[..., None] + col * (fa * (1 - la))[..., None]) / np.maximum(out_a, 1e-6)[..., None]
    img = Image.fromarray(np.dstack([out_rgb, out_a * 255]).astype(np.uint8), 'RGBA')
    return place(img.rotate(rotate, expand=True))


def place(img):
    """Trim, scale to fit the card with a margin, centre on a 512x512 canvas."""
    bb = img.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    img = img.crop(bb)
    room = SIZE * (1 - 2 * MARGIN)
    s = room / max(img.width, img.height)
    img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    card = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    card.paste(img, ((SIZE - img.width) // 2, (SIZE - img.height) // 2), img)
    return card


# ---------------------------------------------------------------------------
# 추가 그림: 아이 그림처럼 흔들리는 연필 선으로 그린 뒤 같은 방법으로 색칠한다.
# 좌표는 400x400 종이 위, 꼭지가 위로 (돌리지 않음).
import math

PAPER = 400


def smooth(pts, closed=True, n=10):
    """Catmull-Rom curve through the points."""
    P = list(pts)
    m = len(P)
    out = []
    segs = m if closed else m - 1
    for i in range(segs):
        p0 = P[(i - 1) % m] if closed or i > 0 else P[0]
        p1, p2 = P[i], P[(i + 1) % m]
        p3 = P[(i + 2) % m] if closed or i + 2 < m else P[-1]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(P[0] if closed else P[-1])
    return out


def oval(cx, cy, rx, ry, wob=None, n=48):
    """Closed ellipse; wob(theta) -> radius factor for lumpy shapes."""
    pts = []
    for i in range(n + 1):
        t = i / n * 2 * math.pi
        f = wob(t) if wob else 1
        pts.append((cx + rx * f * math.cos(t), cy + ry * f * math.sin(t)))
    return pts


def clip(pts, keep):
    """Split a polyline into the runs where keep(x, y) is true."""
    runs, cur = [], []
    for i in range(len(pts) - 1):
        (x1, y1), (x2, y2) = pts[i], pts[i + 1]
        for k in range(8):
            x, y = x1 + (x2 - x1) * k / 8, y1 + (y2 - y1) * k / 8
            if keep(x, y):
                cur.append((x, y))
            elif cur:
                runs.append(cur)
                cur = []
    if len(cur) > 1:
        runs.append(cur)
    return [r for r in runs if len(r) > 1]


def in_oval(cx, cy, rx, ry, m=6):
    return lambda x, y: ((x - cx) / (rx - m)) ** 2 + ((y - cy) / (ry - m)) ** 2 < 1


def pencil(strokes, seed):
    """Draw strokes like a child's pencil: wobbly, slightly uneven, a little overshoot. -> gray array (0 ink .. 255 paper)."""
    rng = np.random.default_rng(1000 + seed)
    S = 2
    im = Image.new('L', (PAPER * S, PAPER * S), 255)
    d = ImageDraw.Draw(im)
    for pts in strokes:
        pts = [(x * S, y * S) for x, y in pts]
        dense = []
        for i in range(len(pts) - 1):
            (x1, y1), (x2, y2) = pts[i], pts[i + 1]
            n = max(1, int(math.hypot(x2 - x1, y2 - y1) / 4))
            dense += [(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n) for k in range(n)]
        dense.append(pts[-1])
        if len(dense) > 3 and math.dist(dense[0], dense[-1]) < 2:   # closed: overshoot a little past the start
            dense += dense[1:1 + int(rng.integers(3, 8))]
        ph = rng.random(3) * 6.3
        L = len(dense)
        width = rng.uniform(9, 11)
        tone = rng.uniform(55, 80)
        for i in range(L - 1):
            (x1, y1), (x2, y2) = dense[i], dense[i + 1]
            nx, ny = -(y2 - y1), x2 - x1
            nl = math.hypot(nx, ny) or 1
            def off(j):
                return 3.0 * math.sin(j / 23 + ph[0]) + 1.6 * math.sin(j / 7 + ph[1])
            a = (x1 + nx / nl * off(i), y1 + ny / nl * off(i))
            b = (x2 + nx / nl * off(i + 1), y2 + ny / nl * off(i + 1))
            w = width * (0.85 + 0.25 * math.sin(i / 11 + ph[2]))
            g = int(tone + rng.uniform(-12, 12))
            d.line([a, b], fill=g, width=int(round(w)))
            d.ellipse([b[0] - w / 2, b[1] - w / 2, b[0] + w / 2, b[1] + w / 2], fill=g)
    im = im.resize((PAPER, PAPER), Image.LANCZOS)
    a = np.array(im).astype(float)
    grain = rng.random(a.shape)
    return 255 - (255 - a) * (0.78 + 0.22 * grain)


def drawn_card(o, seed):
    gray = pencil(o['strokes'], seed)
    rgb, inside = colour_inside(gray, o)
    return compose(rgb, inside, line_alpha(gray, 200), seed, rotate=0)


def _star(cx, cy, R, r, n, rot=0):
    return [(cx + (R if i % 2 == 0 else r) * math.cos(rot + i * math.pi / n), cy + (R if i % 2 == 0 else r) * math.sin(rot + i * math.pi / n)) for i in range(2 * n)] + \
        [(cx + R * math.cos(rot), cy + R * math.sin(rot))]


def _closed(pts):
    return smooth(pts, True)


def drawn():
    D = []

    def add(id, name, strokes, color, **kw):
        D.append(dict(id=id, name=name, strokes=strokes, color=color, **kw))

    # 복숭아
    peach = _closed([(200, 112), (250, 98), (300, 125), (322, 195), (300, 272), (250, 322), (200, 332), (150, 322), (100, 272), (78, 195), (100, 125), (150, 98)])
    leaf = _closed([(204, 104), (238, 62), (292, 56), (258, 98)])
    add('peach', '복숭아', [peach, leaf, [(200, 112), (186, 190), (196, 300)], [(200, 112), (206, 72)]], '#FFA8A0',
        seeds=[(258, 78, LEAF)], patches=[(oval(255, 215, 40, 55), '#FF8790')])
    # 배
    pear = _closed([(200, 92), (228, 104), (238, 152), (262, 200), (302, 262), (296, 322), (250, 352), (200, 357), (150, 352), (104, 322), (98, 262), (138, 200), (162, 152), (172, 104)])
    add('pear', '배', [pear, [(200, 94), (212, 50)], _closed([(212, 66), (252, 44), (278, 60), (242, 78)])], '#E9C75C',
        seeds=[(245, 61, LEAF)])
    # 파인애플
    body = oval(200, 262, 88, 112)
    inb = in_oval(200, 262, 88, 112)
    net = []
    for k in range(-4, 5):
        net += clip([(100, 150 + k * 48), (300, 350 + k * 48)], inb)
        net += clip([(300, 150 + k * 48), (100, 350 + k * 48)], inb)
    crown = [(140, 168), (150, 112), (172, 148), (184, 70), (201, 134), (216, 64), (230, 146), (252, 106), (262, 168)]
    add('pineapple', '파인애플', [body, crown] + net, '#F6BE2E', tint='#C98A12', tintw=3,
        patches=[(crown + [(200, 150)], LEAF)])
    # 키위 (자른 것)
    dots = [oval(200 + 62 * math.cos(t), 210 + 50 * math.sin(t), 4, 6, n=10) for t in [i * math.pi / 6 for i in range(12)]]
    add('kiwi', '키위', [oval(200, 210, 140, 120), oval(200, 210, 116, 97), oval(200, 210, 42, 32)] + dots, '#8A6A3B',
        seeds=[(200, 128, '#78C043'), (200, 210, '#F1F4C6')])
    # 레몬
    lemon = _closed([(42, 205), (95, 150), (150, 118), (250, 118), (305, 150), (360, 205), (305, 262), (250, 293), (150, 293), (95, 262)])
    add('lemon', '레몬', [lemon], '#FFE135')
    # 멜론
    inm = in_oval(200, 220, 135, 130)
    mnet = []
    for k in range(-3, 4):
        mnet += clip(smooth([(40, 220 + k * 40), (120, 205 + k * 40), (200, 230 + k * 40), (280, 205 + k * 40), (360, 222 + k * 40)], False), inm)
        mnet += clip(smooth([(200 + k * 42, 70), (185 + k * 42, 150), (212 + k * 42, 230), (188 + k * 42, 300), (200 + k * 42, 370)], False), inm)
    add('melon', '멜론', [oval(200, 220, 135, 130), [(200, 90), (200, 50)], [(176, 52), (224, 50)]] + mnet, '#B4D86A', tint='#86AE45', tintw=2)
    # 블루베리
    crowns = [_star(cx, cy, 16, 6, 5, -math.pi / 2) for cx, cy in [(140, 260), (262, 262), (200, 160)]]
    add('blueberry', '블루베리', [oval(140, 260, 78, 76), oval(262, 262, 78, 76), oval(200, 160, 72, 70)] + crowns, '#4D62C8', tint='#2E3E95', tintw=3)
    # 감
    kam = _closed([(68, 225), (92, 162), (150, 136), (200, 142), (250, 136), (310, 162), (332, 225), (310, 292), (250, 330), (150, 330), (90, 292)])
    calyx = _star(200, 146, 54, 20, 4, math.pi / 4)
    add('persimmon', '감', [kam, calyx, [(200, 146), (200, 104)]], '#FF8B1A', patches=[(calyx, '#6B9A2E')])
    # 망고
    mango = _closed([(120, 118), (182, 92), (252, 106), (306, 156), (322, 236), (292, 304), (222, 334), (152, 322), (102, 272), (90, 195)])
    add('mango', '망고', [mango, [(130, 112), (116, 76)]], '#FFC233', patches=[(oval(165, 160, 80, 62), '#FF8A3A')])
    # 석류
    crown2 = [(165, 120), (158, 78), (182, 100), (200, 66), (220, 100), (242, 78), (236, 120)]
    add('pomegranate', '석류', [oval(200, 232, 128, 122), crown2], '#C9304A', patches=[(crown2, '#9C2238')])
    # 브로콜리
    floret = oval(200, 170, 140, 100, wob=lambda t: 1 + 0.12 * abs(math.sin(5 * t)))
    stalk = [(165, 245), (150, 352), (250, 352), (235, 245)]
    bumps = [smooth([(130 + 45 * i, 150 + 12 * (i % 2)), (145 + 45 * i, 130), (162 + 45 * i, 152)], False) for i in range(4)]
    add('broccoli', '브로콜리', [floret, stalk] + bumps, '#3E9B3A', patches=[(stalk + [(200, 270)], '#A6D670')])
    # 옥수수
    inc = in_oval(200, 190, 72, 142)
    kern = []
    for k in range(-6, 7):
        kern += clip([(110, 190 + k * 24), (290, 190 + k * 24)], inc)
    for k in (-2, -1, 0, 1, 2):
        kern += clip([(200 + k * 24, 40), (200 + k * 24, 340)], inc)
    husk_l = _closed([(200, 345), (128, 312), (98, 210), (152, 262)])
    husk_r = _closed([(200, 345), (272, 312), (302, 210), (248, 262)])
    add('corn', '옥수수', [oval(200, 190, 72, 142), husk_l, husk_r] + kern, '#FFD12B', tint='#E3A200', tintw=3,
        patches=[(husk_l, LEAF), (husk_r, LEAF)])
    # 양파
    onion = _closed([(200, 70), (216, 122), (282, 172), (320, 242), (290, 310), (200, 340), (110, 310), (80, 242), (118, 172), (184, 122)])
    add('onion', '양파', [onion, smooth([(200, 82), (166, 200), (196, 334)], False), smooth([(200, 82), (238, 200), (206, 334)], False),
                       [(186, 338), (174, 372)], [(200, 342), (200, 378)], [(214, 338), (228, 372)]], '#E4A65A', tint='#B9772F', tintw=3)
    # 감자
    potato = oval(200, 210, 150, 105, wob=lambda t: 1 + 0.06 * math.sin(3 * t) + 0.04 * math.sin(5 * t + 1))
    eyes = [smooth([(x - 9, y), (x, y - 6), (x + 9, y)], False) for x, y in [(140, 180), (230, 160), (260, 240), (170, 255)]]
    add('potato', '감자', [potato] + eyes, '#CDA266')
    # 버섯
    cap = _closed([(58, 212), (88, 130), (160, 84), (240, 84), (312, 130), (342, 212), (270, 224), (200, 228), (130, 224)])
    stem = [(162, 222), (152, 342), (248, 342), (238, 222)]
    spots = [(150, 150, 18), (230, 128, 16), (280, 180, 15), (110, 190, 13), (200, 190, 15)]
    add('mushroom', '버섯', [cap, stem] + [oval(x, y, r, r, n=20) for x, y, r in spots], '#E2463C',
        seeds=[(x, y, '#FFFFFF') for x, y, r in spots], patches=[([(150, 232), (152, 342), (248, 342), (250, 232)], '#F6E6C6')])
    # 파프리카
    bell = _closed([(110, 142), (152, 112), (200, 126), (250, 112), (292, 142), (306, 222), (286, 302), (246, 336), (200, 320), (154, 336), (114, 302), (94, 222)])
    pstem = [(190, 128), (184, 80), (206, 70), (214, 128)]
    add('paprika', '파프리카', [bell, pstem, smooth([(200, 132), (194, 230), (200, 318)], False)], '#FFC414', tint='#E39A00', tintw=3,
        patches=[(pstem, LEAF)])
    # 무
    radish = _closed([(150, 152), (250, 152), (270, 222), (255, 302), (222, 356), (200, 376), (178, 356), (145, 302), (130, 222)])
    rl = [_closed([(190, 154), (128, 92), (138, 44), (184, 96)]), _closed([(200, 152), (184, 72), (204, 22), (222, 80)]), _closed([(210, 154), (262, 92), (276, 44), (222, 100)])]
    add('radish', '무', [radish, [(200, 376), (202, 398)]] + rl, '#F7F4EA',
        patches=[(oval(200, 160, 75, 40), '#C9E49B')] + [(l, LEAF) for l in rl])
    # 배추
    cab = _closed([(140, 100), (200, 58), (260, 100), (286, 220), (270, 330), (200, 362), (130, 330), (114, 220)])
    edge = smooth([(112, 205), (150, 180), (175, 208), (200, 180), (225, 208), (250, 180), (288, 205)], False)
    add('cabbage', '배추', [cab, edge, [(200, 192), (200, 352)]], '#7CC45A', seeds=[(160, 290, '#F1F6D8'), (240, 290, '#F1F6D8')])
    # 마늘
    garlic = _closed([(200, 60), (216, 120), (290, 180), (312, 260), (272, 330), (200, 350), (128, 330), (88, 260), (110, 180), (184, 120)])
    add('garlic', '마늘', [garlic, smooth([(200, 125), (158, 210), (150, 340)], False), smooth([(200, 125), (242, 210), (250, 340)], False),
                         [(200, 128), (200, 346)], [(180, 350), (172, 375)], [(200, 352), (200, 380)], [(220, 350), (230, 375)]],
        '#F4ECDF', tint='#D7C3E2', tintw=6)
    return D


def sheet(ids):
    """tools/preview.png: every card side by side, to check by eye."""
    cols = 8
    im = Image.new('RGB', (cols * 200, ((len(ids) + cols - 1) // cols) * 200), (255, 250, 240))
    for i, pid in enumerate(ids):
        c = Image.open(os.path.join(OUT, pid + '.webp')).resize((190, 190), Image.LANCZOS)
        im.paste(c, ((i % cols) * 200 + 5, (i // cols) * 200 + 5), c)
    im.save(os.path.join(ROOT, 'tools', 'preview.png'))


def main():
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[1:])
    listing = []
    for n, o in enumerate(KID):
        listing.append({'id': o['id'], 'name': o['name']})
        if only and o['id'] not in only:
            continue
        kid_card(o, n).save(os.path.join(OUT, o['id'] + '.webp'), quality=88, method=6)
        print('made', o['id'])
    for n, o in enumerate(drawn()):
        listing.append({'id': o['id'], 'name': o['name']})
        if only and o['id'] not in only:
            continue
        drawn_card(o, n).save(os.path.join(OUT, o['id'] + '.webp'), quality=88, method=6)
        print('made', o['id'])
    with open(os.path.join(OUT, 'fruits.json'), 'w', encoding='utf-8') as f:
        json.dump(listing, f, ensure_ascii=False, indent=1)
    sheet([x['id'] for x in listing])


if __name__ == '__main__':
    main()
