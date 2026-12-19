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


def compose(rgb, inside, la, seed):
    """Crayon colour under pencil lines -> RGBA card."""
    shade, ta = crayon(inside.shape, seed)
    col = np.clip(rgb * shade[..., None], 0, 255)
    fa = inside * ta
    pencil = np.array([58, 50, 52], float)
    out_a = la + fa * (1 - la)
    out_rgb = (pencil * la[..., None] + col * (fa * (1 - la))[..., None]) / np.maximum(out_a, 1e-6)[..., None]
    img = Image.fromarray(np.dstack([out_rgb, out_a * 255]).astype(np.uint8), 'RGBA')
    return place(img.rotate(ROTATE, expand=True))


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
    with open(os.path.join(OUT, 'fruits.json'), 'w', encoding='utf-8') as f:
        json.dump(listing, f, ensure_ascii=False, indent=1)
    sheet([x['id'] for x in listing])


if __name__ == '__main__':
    main()
