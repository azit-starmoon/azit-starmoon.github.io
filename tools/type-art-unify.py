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
    'godattach/avoidant': ('fill', (0, 0, 1535, 2303), .55, 0, 1.0),      # 혼자 걷는 먼 길
    'godattach/fearful':  ('fillp', (0, 0, 1195, 1733), .4, 0, 1.0),       # 빛 드는 창가에서 망설임
    'schema/d1':          ('fillp', (0, 560, 799, 1499), .5, 0, 1.0),     # 안겨 쉬는 두 사람
    'schema/d5':          ('fill', (0, 400, 1919, 2799), .5, 0, 1.0),     # 꽃밭에 누워 쉼
    'career/s':           ('contain', (0, 0, 735, 980), None, 0, 1.0),     # 아이와 꽃을 함께 키움
    'career/i':           ('fill', (0, 128, 1023, 1407), .5, 0, 1.0),     # 현미경 앞의 궁금함
    # v6 (12-22) 나머지 결과 85장 — 여러 작가, 전달력 먼저. 좌표는 원본 크기
    'godattach/anxious': ('fill', (0, 0, 1119, 1119), .45, 0, 1.0),  # Etsy
    'schema/d2': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # MANIFESTO STUDIO : M
    'schema/d3': ('contain', (0, 0, 889, 1299), None, 0, 1.0),  # Wanda DeHaan
    'schema/d4': ('contain', (0, 0, 1023, 1023), None, 0, 1.0),  # Susan Schuchard
    'schema/none': ('fill', (0, 0, 735, 1103), .45, 0, 1.0),  # Kathy
    'career/r': ('contain', (0, 0, 999, 1499), None, 0, 1.0),  # Ideias Diy Criativas
    'career/a': ('fill', (0, 0, 1088, 1443), .45, 0, 1.0),  # nyasha
    'career/e': ('fill', (100, 0, 1099, 1249), .5, 0, 1.0),  # 연단에서 말하는 사람 (아래 청중 머리는 조금만)
    'career/c': ('fill', (0, 0, 999, 1499), .45, 0, 1.0),  # Digitala Inkomstakad
    'bigfive/O-high': ('contain', (0, 0, 735, 990), None, 0, 1.0),  # lisa lopez
    'bigfive/O-low': ('contain', (0, 0, 999, 1499), None, 0, 1.0),  # Shop with Isha
    'bigfive/C-high': ('contain', (0, 0, 1279, 1919), None, 0, 1.0),  # Aesthetic Soul
    'bigfive/C-low': ('contain', (0, 0, 999, 999), None, 0, 1.0),  # The Digital Design D
    'bigfive/E-high': ('fill', (0, 0, 1151, 2047), .45, 0, 1.0),  # RatandaArt
    'bigfive/E-low': ('fill', (0, 0, 719, 758), .45, 0, 1.0),  # TC Sena Sabcıoğlu
    'bigfive/A-high': ('contain', (0, 0, 1079, 1720), None, 0, 1.0),  # Diana Mulgrew
    'bigfive/A-low': ('contain', (0, 0, 652, 891), None, 0, 1.0),  # Елена
    'bigfive/N-high': ('fill', (0, 0, 1439, 1919), .45, 0, 1.0),  # Maesbachu
    'bigfive/N-low': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # Doran Gao | SketchPl
    'bigfive/even': ('contain', (0, 0, 1121, 1401), None, 0, 1.0),  # Perks Of Being A Wil
    'temperament/HLH': ('contain', (0, 0, 1151, 2047), None, 0, 1.0),  # RatandaArt (MBTI ENFP와 같은 그림, 민우가 이 그림으로 고름)
    'temperament/HLL': ('fillp', (0, 0, 561, 697), .45, 0, 1.0),  # רוחמה לוי
    'temperament/HHH': ('fill', (0, 0, 1535, 2751), .45, 0, 1.0),  # Faolan Findi
    'temperament/HHL': ('fill', (0, 0, 1121, 1401), .45, 0, 1.0),  # fatemeh ghasemi
    'temperament/LLH': ('fill', (0, 0, 766, 983), .45, 0, 1.0),  # Anabel Mendoza
    'temperament/LLL': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # clean anthelmintic
    'temperament/LHH': ('contain', (0, 0, 1279, 1919), None, 0, 1.0),  # Pinterest Preview th
    'temperament/LHL': ('fill', (0, 0, 1079, 1349), .45, 0, 1.0),  # The Brands Souk
    'hsp/vhigh': ('contain', (0, 0, 1023, 1535), None, 0, 1.0),  # San's
    'hsp/high': ('contain', (0, 0, 1023, 1023), None, 0, 1.0),  # emir
    'hsp/mid': ('contain', (0, 0, 1023, 1023), None, 0, 1.0),  # Etsy
    'hsp/low': ('contain', (0, 0, 1023, 1535), None, 0, 1.0),  # Dingabty
    'hspnow/overload': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # Sa Sa
    'hspnow/holding': ('fillp', (0, 0, 1413, 1999), .45, 0, 1.0),  # Airah Jane
    'hspnow/bloom': ('fillp', (0, 0, 1075, 1461), .5, 0, 1.0),  # serendipity_
    'hspnow/dry': ('contain', (0, 0, 1079, 1919), None, 0, 1.0),  # Marina
    'esteem/secure': ('fill', (0, 0, 940, 1671), .45, 0, 1.0),  # Marina Tolmacheva | 
    'esteem/contingent': ('contain', (0, 0, 999, 1499), None, 0, 1.0),  # Shop with Isha
    'esteem/shaken': ('fill', (40, 40, 1039, 1848), .4, 0, 1.0),  # 둥근 모서리 안쪽만
    'esteem/quiet': ('fill', (0, 0, 1023, 1023), .45, 0, 1.0),  # Pinterest Preview am
    'emotion/vhigh': ('fill', (0, 0, 599, 599), .45, 0, 1.0),  # lorna sadorra
    'emotion/high': ('contain', (0, 0, 1587, 1587), None, 0, 1.0),  # Katherine Ala
    'emotion/mid': ('fill', (0, 0, 1079, 1079), .45, 0, 1.0),  # Pinterest Preview st
    'emotion/low': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # Jasmine Soso
    'coping/balanced': ('contain', (0, 0, 999, 1466), None, 0, 1.0),  # Zara Mitchell
    'coping/solver': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # NMB Creative Publish
    'coping/carer': ('fill', (0, 0, 1535, 2751), .45, 0, 1.0),  # Vanity Routine
    'coping/retreat': ('fill', (0, 0, 509, 876), .85, 0, 1.0),  # 나무 아래 누운 사람이 보이게 아래쪽
    'coping/gathering': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # Zelvora
    'resilience/self': ('fill', (0, 0, 1023, 1535), .45, 0, 1.0),  # Марина✦нейрофото✦ней
    'resilience/rel': ('fillp', (0, 0, 1079, 1411), .45, 0, 1.0),  # Loreenart
    'resilience/pos': ('fill', (0, 0, 1079, 1349), .45, 0, 1.0),  # Elena
    'resilience/even': ('fill', (0, 0, 1253, 1253), .45, 0, 1.0),  # Aleksandra Czubak
    'rumination/reflect': ('fill', (0, 0, 639, 639), .45, 0, 1.0),  # CORAL BEADS
    'rumination/deep': ('contain', (0, 0, 2999, 2999), None, 0, 1.0),  # Etsy
    'rumination/circle': ('fillp', (0, 0, 896, 1263), 1.0, 0, 1.0),  # 아래 작은 사람까지
    'rumination/light': ('fill', (0, 0, 767, 1343), .45, 0, 1.0),  # Наталия
    'interpersonal/pa': ('fill', (0, 0, 499, 749), .45, 0, 1.0),  # 손을 잡고 앞서 이끎
    'interpersonal/bc': ('fill', (0, 0, 767, 1343), .45, 0, 1.0),  # Мила
    'interpersonal/de': ('fill', (0, 0, 1079, 1919), .45, 0, 1.0),  # Pinterest Preview dr
    'interpersonal/fg': ('fill', (0, 0, 1199, 2132), .45, 0, 1.0),  # ✨Electra✨
    'interpersonal/hi': ('fill', (0, 0, 1124, 1527), .45, 0, 1.0),  # Kerry Homen Willings
    'interpersonal/jk': ('contain', (0, 0, 999, 1499), None, 0, 1.0),  # Shop with Isha
    'interpersonal/lm': ('contain', (0, 0, 1023, 1023), None, 0, 1.0),  # Eva Lingert ⁀➴♥ desi
    'interpersonal/no': ('contain', (0, 0, 1079, 1261), None, 0, 1.0),  # Ren Porter
    'interpersonal/even': ('contain', (0, 0, 1198, 1311), None, 0, 1.0),  # Gisele
    'differentiation/vhigh': ('fillp', (30, 520, 1049, 1794), .5, 0, 1.0),  # 그려진 종이 테두리 안쪽, 사람들 사이
    'differentiation/high': ('fill', (0, 0, 1079, 1079), .45, 0, 1.0),  # ArtNovaUK
    'differentiation/mid': ('fill', (0, 0, 1079, 1120), .5, 0, 1.0),  # 아래 모서리 핀터레스트 단추 자국은 빼고
    'differentiation/low': ('fill', (0, 0, 674, 1199), .45, 0, 1.0),  # Roza
    'strengths/wis': ('contain', (0, 0, 1999, 1999), None, 0, 1.0),  # elly de
    'strengths/cou': ('fill', (0, 0, 831, 1247), .5, 0, 1.0),  # 우산 쓰고 앞으로 걸음
    'strengths/hum': ('fill', (0, 0, 1023, 1023), .45, 0, 1.0),  # Zeynep
    'strengths/jus': ('fill', (0, 0, 831, 1215), .45, 0, 1.0),  # Pinterest Preview le
    'strengths/tem': ('fill', (0, 0, 4499, 5399), .45, 0, 1.0),  # Soso Digital Designs
    'strengths/tra': ('fill', (0, 0, 809, 1439), .45, 0, 1.0),  # Ajay Dubey
    'values/trans': ('fill', (0, 0, 749, 917), .45, 0, 1.0),  # Nala011
    'values/cons': ('contain', (0, 0, 2999, 2999), None, 0, 1.0),  # Etsy
    'values/enh': ('fill', (0, 0, 767, 1359), .45, 0, 1.0),  # Sondra Montoya
    'values/open': ('fill', (0, 0, 2047, 2047), .45, 0, 1.0),  # Monica Gervásio
    'johari/main': ('contain', (0, 0, 1151, 2047), None, 0, 1.0),  # RatandaArt
    'lifestory/settled': ('contain', (0, 0, 2999, 2999), None, 0, 1.0),  # Carol Short
    'lifestory/deepening': ('fillp', (0, 0, 719, 973), .5, 0, 1.0),  # V Kaf
    'lifestory/seeking': ('fill', (0, 0, 1023, 1279), .45, 0, 1.0),  # Jenn Fast | Midlife 
    'lifestory/pausing': ('contain', (0, 0, 1529, 2719), None, 0, 1.0),  # Luma Sketch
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
    sh = Image.new('RGB', (cols * (tw + 8), -(-len(done) // cols) * (th + 8)), (233, 236, 245))
    for i, im in enumerate(done): sh.paste(im.resize((tw, th), Image.LANCZOS), ((i % cols) * (tw + 8), (i // cols) * (th + 8)))
    sh.save(sys.argv[sys.argv.index('--sheet') + 1])
