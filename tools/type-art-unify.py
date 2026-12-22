#!/usr/bin/env python3
"""유형 그림 13장 통일: 테두리 선·여백 정리, 같은 종이 위에 다시 앉히고 색감·밝기 맞추기.
사용: python3 unify_art.py SRC_DIR OUT_DIR [--sheet out.png]"""
import sys, os, glob, numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
W, H = 480, 600
PAPER = np.array([250, 246, 238], float)           # 카드와 같은 종이색
TARGET_L, TARGET_S = 206.0, 24.0                    # 그림 부분의 목표 밝기·채도
MARGIN = 0.045

rng = np.random.default_rng(7)
def paper_texture():
    n = rng.normal(0, 1, (H // 4, W // 4))
    t = np.asarray(Image.fromarray(((n - n.min()) / (n.max() - n.min()) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)), float) / 255
    fine = rng.normal(0, 1, (H, W)) * 0.5
    return (t - .5) * 5 + fine                       # ±2~3 정도의 결
TEX = paper_texture()

def analyse(a):
    corners = np.concatenate([a[:6, :6].reshape(-1, 3), a[:6, -6:].reshape(-1, 3), a[-6:, :6].reshape(-1, 3), a[-6:, -6:].reshape(-1, 3)])
    bg = np.median(corners, 0)
    m = np.abs(a - bg).sum(2) > 40
    rows = np.where(m.mean(1) > .02)[0]; cols = np.where(m.mean(0) > .02)[0]
    pink = (a[:, :, 0] - a[:, :, 1] > 18) & (a[:, :, 2] - a[:, :, 1] > 4)
    pc = [x for x in range(a.shape[1]) if pink[:, x].mean() > .3]
    pr = [y for y in range(a.shape[0]) if pink[y, :].mean() > .3]
    x0, x1, y0, y1 = cols.min(), cols.max(), rows.min(), rows.max()
    # 분홍 테두리 선 안쪽으로
    for x in pc:
        if x - x0 < 12: x0 = max(x0, x + 1)
        if x1 - x < 12: x1 = min(x1, x - 1)
    for y in pr:
        if y - y0 < 12: y0 = max(y0, y + 1)
        if y1 - y < 12: y1 = min(y1, y - 1)
    return bg, (x0 + 4, y0 + 4, x1 - 4, y1 - 4)

def grade(a, bg):
    a = np.clip(a / bg * 255, 0, 255)                 # 원래 종이를 흰색으로
    L = a @ [.299, .587, .114]
    art = L < 240
    if art.mean() < .02: return a
    mL = L[art].mean(); s = (a.max(2) - a.min(2))[art].mean()
    # 밝기: 어두운 그림은 중간톤을 들어 올림 (목표 쪽으로 65%)
    want = mL + (TARGET_L - mL) * .65
    g = np.log(want / 255) / np.log(mL / 255)
    a = 255 * (a / 255) ** g
    # 채도: 목표 쪽으로 60%
    gray = (a @ [.299, .587, .114])[..., None]
    k = (s + (TARGET_S - s) * .6) / max(s, 1)
    a = gray + (a - gray) * k
    # 공통 색감: 아주 옅은 따뜻한 톤
    a = a * [1.0, .99, .965] + [0, 0, 2]
    return np.clip(a, 0, 255)

def edge_mask(w, h, feather):
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)).astype(float)
    def noise(step):
        n = rng.random((h // step + 2, w // step + 2))
        return np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), float) / 255
    wob = noise(40) * .7 + noise(12) * .3              # 크게 굽이치고 살짝 번지는 가장자리
    d = d - wob * feather * .55
    m = np.clip(d / feather, 0, 1)
    m = m * m * (3 - 2 * m)                           # 부드러운 S자
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), float) / 255

def process(path):
    a = np.asarray(Image.open(path).convert('RGB'), float)
    bg, (x0, y0, x1, y1) = analyse(a)
    crop = a[y0:y1 + 1, x0:x1 + 1]
    border = np.concatenate([crop[:3].reshape(-1, 3), crop[-3:].reshape(-1, 3), crop[:, :3].reshape(-1, 3), crop[:, -3:].reshape(-1, 3)])
    boxed = (np.abs(border - bg).sum(1) > 40).mean() > .45
    crop = grade(crop, bg)
    h, w = crop.shape[:2]
    s = min(W * (1 - 2 * MARGIN) / w, H * (1 - 2 * MARGIN) / h)
    nw, nh = round(w * s), round(h * s)
    img = np.asarray(Image.fromarray(crop.astype(np.uint8)).resize((nw, nh), Image.LANCZOS), float)
    mask = edge_mask(nw, nh, 30)
    canvas_art = np.full((H, W, 3), 255.0); canvas_m = np.zeros((H, W))
    ox, oy = (W - nw) // 2, (H - nh) // 2
    canvas_art[oy:oy + nh, ox:ox + nw] = img; canvas_m[oy:oy + nh, ox:ox + nw] = mask
    art = 255 - (255 - canvas_art) * canvas_m[..., None]   # 가장자리는 흰색(=종이)로 스며듦
    paper = PAPER[None, None, :] + TEX[..., None]
    out = paper * art / 255                                 # 곱하기: 같은 종이 위에 칠한 것처럼
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), boxed, (x0, y0, x1, y1)

files = sorted(glob.glob(os.path.join(SRC, '*', '*.webp')))
done = []
for f in files:
    im, boxed, box = process(f)
    rel = os.path.relpath(f, SRC); dst = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, 'WEBP', quality=88, method=6)
    done.append((rel, im)); print(rel, 'boxed' if boxed else 'vignette', box)
if '--sheet' in sys.argv:
    cols = 7; tw, th = 240, 300
    sheet = Image.new('RGB', (cols * (tw + 8), 2 * (th + 8)), (233, 236, 245))
    for i, (_, im) in enumerate(done):
        sheet.paste(im.resize((tw, th), Image.LANCZOS), ((i % cols) * (tw + 8), (i // cols) * (th + 8)))
    sheet.save(sys.argv[sys.argv.index('--sheet') + 1])
