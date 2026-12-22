#!/usr/bin/env python3
"""유형 그림 13장 다듬기 (3차): 흐림 없이, 그림마다 맞는 방식으로 액자에 앉힌다.
 fillp   : 바탕이 하얀 그림을 꽉 채울 때 → fill + 바탕을 크림 종이색으로
 fill    : 장면이 꽉 찬 그림 → 4:5로 알맞게 잘라 액자를 가득 채움 (인물·소품은 안 자름)
 height  : 세로로 긴 그림 → 위아래를 액자 끝까지, 좌우는 종이 (종이색을 맞춰 네모 자국 없앰)
 contain : 배경이 빈 그림 → 종이색만 맞추고 인물을 온전히 크게
사용: python3 unify_art.py SRC_DIR OUT_DIR [--sheet out.png]"""
import sys, os, numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
W, H = 480, 600
PAPER = np.array([250, 246, 238], float)

# (방식, 원본에서 쓸 영역 x0,y0,x1,y1, 세로 위치 0~1 또는 가로 붙임, 밝기 올림, 채도 배율)
PLAN = {
    'enneagram/1': ('fill',    (26, 36, 452, 562), .5, 0, 1.0),
    'enneagram/2': ('contain', (24, 101, 452, 493), None, 0, 1.0),
    'enneagram/3': ('height',  (58, 26, 421, 573), None, 0, 1.0),   # 아래 도장까지 원본 그대로
    'enneagram/4': ('contain', (24, 91, 455, 513), None, 0, 1.0),
    'enneagram/5': ('height',  (90, 22, 389, 577), 'left', 0, 1.0),  # 책이 왼쪽 끝에서 잘린 원본 → 왼쪽에 붙임
    'enneagram/6': ('fill',    (46, 30, 428, 569), .5, .35, 1.0),   # 오른쪽 종이 그림자 안쪽
    'enneagram/7': ('contain', (24, 22, 398, 577), None, 0, 1.0),
    'enneagram/8': ('height',  (84, 22, 394, 577), ('right', 1.15, .45), .3, 1.0),  # 오토바이가 원본 오른쪽 끝에서 잘림 → 오른쪽에 붙이고 1.15배(v4: 왼쪽 빈 종이 30%→25%)
    'enneagram/9': ('fill',    (88, 39, 391, 551), .55, 0, 1.0),
    'attachment/anxious':  ('fill', (84, 112, 400, 498), .45, .35, 1.0),  # 붓 자국 가장자리 안쪽만
    'attachment/avoidant': ('height', (37, 26, 441, 577), None, 0, 1.0),
    'attachment/fearful':  ('fill', (30, 62, 393, 522), .5, 0, 1.0),
    'attachment/secure':   ('fill', (59, 26, 420, 573), .55, 0, .86),
    # v6 (12-22): 신앙 애착·심리도식·직업 흥미 시안 — 핀터레스트 원본 크기 그대로의 좌표
    'godattach/secure':   ('fillp', (0, 140, 1023, 1419), .5, 0, 1.0),     # 무릎 꿇은 기도와 위의 십자 빛
    'godattach/anxious':  ('fill', (110, 0, 911, 1002), .5, 0, 1.0),      # 위를 올려다보며 두 손 모음
    'godattach/avoidant': ('fill', (0, 0, 1535, 2303), .55, 0, 1.0),      # 혼자 걷는 먼 길
    'godattach/fearful':  ('fillp', (0, 0, 1195, 1733), .4, 0, 1.0),       # 빛 드는 창가에서 망설임
    'schema/d1':          ('fillp', (0, 560, 799, 1499), .5, 0, 1.0),     # 안겨 쉬는 두 사람
    'schema/d5':          ('fill', (0, 400, 1919, 2799), .5, 0, 1.0),     # 꽃밭에 누워 쉼
    'career/s':           ('contain', (0, 0, 735, 980), None, 0, 1.0),     # 아이와 꽃을 함께 키움
    'career/i':           ('fill', (0, 128, 1023, 1407), .5, 0, 1.0),     # 현미경 앞의 궁금함
}
MARGIN = 0.06
# 커튼 옆 하얀 틈(원본 종이가 비친 곳)을 둘레 벽·커튼 색으로 메우는 그림 (v4)
FILL_GAPS = {'attachment/anxious'}

def fill_gaps(a):
    import cv2  # pip install opencv-python-headless
    L = a @ [.299, .587, .114]
    n, lab, st, _ = cv2.connectedComponentsWithStats((L > 222).astype(np.uint8))
    h, w = a.shape[:2]
    rng = np.random.default_rng(3)
    out = a.copy()
    for i in range(1, n):
        x, y, bw, bh, area = st[i]
        edge = x == 0 or y == 0 or x + bw >= w or y + bh >= h
        if area < 1500 and not (edge and area > 100):
            continue  # 촛불·접시 같은 작은 밝은 곳은 그대로
        k = cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5), np.uint8))
        ring = cv2.dilate(k, np.ones((25, 25), np.uint8)) - cv2.dilate(k, np.ones((7, 7), np.uint8))
        rp = a[ring > 0]; Lr = rp @ [.299, .587, .114]
        base = np.median(rp[Lr > np.percentile(Lr, 55)], 0)
        tex = cv2.GaussianBlur(cv2.resize(rng.normal(0, 1, (h // 6, w // 2)), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 2)
        soft = cv2.GaussianBlur(k.astype(float), (0, 0), 2.2)[..., None]
        out = out * (1 - soft) + base[None, None, :] * (1 + .035 * tex[..., None]) * soft
    return out

def texture():
    rng = np.random.default_rng(7)
    n = rng.normal(0, 1, (H // 4, W // 4))
    t = np.asarray(Image.fromarray(((n - n.min()) / (n.max() - n.min()) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)), float) / 255
    return (t - .5) * 4 + rng.normal(0, .4, (H, W))
PAPER_IMG = PAPER[None, None, :] + texture()[..., None]

def paper_of(a):
    """그림 안 종이색: 밝고 색이 옅은 픽셀들의 중앙값"""
    L = a @ [.299, .587, .114]; s = a.max(2) - a.min(2)
    cand = a[(L > np.percentile(L, 70)) & (s < 30)]
    return np.median(cand, 0) if len(cand) > 50 else np.array([250., 246, 238])

def grade(a, lift, sat):
    if lift:
        L = a @ [.299, .587, .114]; mL = L[L < 235].mean()
        want = mL + (205 - mL) * lift
        a = 255 * (a / 255) ** (np.log(want / 255) / np.log(mL / 255))
    if sat != 1.0:
        g = (a @ [.299, .587, .114])[..., None]; a = g + (a - g) * sat
    return np.clip(a, 0, 255)

def resize(a, w, h):
    return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), float)

def process(key):
    mode, (x0, y0, x1, y1), pos, lift, sat = PLAN[key]
    a = np.asarray(Image.open(os.path.join(SRC, key + '.webp')).convert('RGB'), float)[y0:y1 + 1, x0:x1 + 1]
    a = grade(a, lift, sat)
    h, w = a.shape[:2]
    if mode in ('fill', 'fillp'):
        if w / h > W / H:   # 가로가 남으면 좌우 가운데서 자름
            nw = round(h * W / H); ox = (w - nw) // 2; a = a[:, ox:ox + nw]
        else:               # 세로가 남으면 pos 비율로 위아래 자름
            nh = round(w * H / W); oy = round((h - nh) * pos); a = a[oy:oy + nh]
        a = resize(a, W, H)
        if mode == 'fillp':  # 하얀 바탕 그림: 꽉 채우되 바탕을 같은 크림 종이로
            return PAPER_IMG * np.clip(a / paper_of(a) * 255, 0, 255) / 255
        return fill_gaps(a) if key in FILL_GAPS else a
    # 종이색 맞추기: 그림 속 종이를 흰색으로 → 같은 종이 위에 곱하기
    p = paper_of(a)
    a = np.clip(a / p * 255, 0, 255)
    canvas = np.full((H, W, 3), 255.0)
    if mode == 'height':
        zoom, vpos = 1.0, .5
        if isinstance(pos, tuple): pos, zoom, vpos = pos
        s = H * zoom / h; nw, nh = round(w * s), round(h * s)
        img = resize(a, nw, nh)
        oy = round((nh - H) * vpos); img = img[oy:oy + H]
        ox = 0 if pos == 'left' else (W - nw) if pos == 'right' else (W - nw) // 2
        canvas[:, ox:ox + nw] = img[:, :W - ox] if nw > W else img
    else:  # contain: 인물 영역을 찾아 여백 6%로 크게
        L = a @ [.299, .587, .114]; m = L < 232
        rows = np.where(m.mean(1) > .01)[0]; cols = np.where(m.mean(0) > .01)[0]
        a = a[max(rows.min() - 4, 0):rows.max() + 5, max(cols.min() - 4, 0):cols.max() + 5]
        h, w = a.shape[:2]
        s = min(W * (1 - 2 * MARGIN) / w, H * (1 - 2 * MARGIN) / h)
        nw, nh = round(w * s), round(h * s)
        img = resize(a, nw, nh); ox, oy = (W - nw) // 2, (H - nh) // 2
        canvas[oy:oy + nh, ox:ox + nw] = img
    return PAPER_IMG * canvas / 255

ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
done = []
for key in PLAN:
    if ONLY and not any(key.startswith(o) for o in ONLY): continue
    out = Image.fromarray(np.clip(process(key), 0, 255).astype(np.uint8))
    dst = os.path.join(OUT, key + '.webp'); os.makedirs(os.path.dirname(dst), exist_ok=True)
    out.save(dst, 'WEBP', quality=90, method=6); done.append(out)
if '--sheet' in sys.argv:
    cols, tw, th = 7, 240, 300
    sh = Image.new('RGB', (cols * (tw + 8), 2 * (th + 8)), (233, 236, 245))
    for i, im in enumerate(done): sh.paste(im.resize((tw, th), Image.LANCZOS), ((i % cols) * (tw + 8), (i // cols) * (th + 8)))
    sh.save(sys.argv[sys.argv.index('--sheet') + 1])
