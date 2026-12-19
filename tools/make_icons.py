"""홈 화면 아이콘: 아이가 그린 사과 카드와 뒤집힌 카드 한 장. 실행: python tools/make_icons.py (fruits/apple.webp 필요)"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'icons'
N = 1024


def card(w, h, fill, r):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 14, w - 1, h - 1], r, fill=(0, 0, 0, 50))
    d.rounded_rectangle([0, 0, w - 1, h - 15], r, fill=fill)
    return im


def big(scale):
    im = Image.new('RGBA', (N, N), (255, 244, 224, 255))
    w, h = int(420 * scale), int(500 * scale)
    back = card(w, h, (124, 194, 90, 255), int(60 * scale))
    d = ImageDraw.Draw(back)
    cx, cy, s = w / 2, h / 2 - 8, 60 * scale
    d.ellipse([cx - s, cy - s * 0.6, cx + s, cy + s * 0.9], fill=(255, 255, 255, 140))
    back = back.rotate(12, expand=True, resample=Image.BICUBIC)
    front = card(w, h, (255, 255, 255, 255), int(60 * scale))
    apple = Image.open(ROOT / 'fruits' / 'apple.webp').convert('RGBA').resize((int(w * 0.9), int(w * 0.9)), Image.LANCZOS)
    front.alpha_composite(apple, (int(w * 0.05), int((h - 15 - w * 0.9) / 2)))
    front = front.rotate(-8, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(back, (int(N / 2 - back.width * 0.15), int((N - back.height) / 2)))
    im.alpha_composite(front, (int(N / 2 - front.width * 0.85), int((N - front.height) / 2)))
    return im.convert('RGB')


OUT.mkdir(exist_ok=True)
for name, size, scale in [('icon-192.png', 192, 1.15), ('icon-512.png', 512, 1.15), ('apple-touch-icon.png', 180, 1.15), ('icon-maskable-512.png', 512, 0.9)]:
    big(scale).resize((size, size), Image.LANCZOS).save(OUT / name)
print('icons written to', OUT)
