#!/usr/bin/env python3
"""MBTI 표지 그림 16장을 4:5 액자에 앉힌다. 그림은 바꾸지 않고 자리와 종이색만 맞춘다.
사용: python3 tools/type-art-mbti.py SRC_DIR OUT_DIR   (SRC_DIR/<유형>.jpg → OUT_DIR/<유형>.webp)"""
import sys, os, numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, S = 480, 600, 2          # S배로 그린 뒤 저장 크기(960×1200)로 둔다: 휴대폰 화면에서 또렷하게
PAPER = np.array([250, 246, 238], np.float32)

# 원본에서 쓸 영역 (x0, y0, x1, y1), 0~1. 4:5보다 세로로 길면 양옆을 종이로 채운다.
PLAN = {
    'INTJ': (.0, .055, 1, .80), 'INTP': (.01, .155, .99, .845), 'ENTJ': (.0, .0, 1, 1), 'ENTP': (.01, .235, .99, .93),
    'INFJ': (.01, .125, .99, .815), 'INFP': (.01, .13, .99, .83), 'ENFJ': (.01, .2, .99, .9), 'ENFP': (.01, .02, .99, .985),
    'ISTJ': (.01, .19, .99, .89), 'ISFJ': (.01, .125, .99, .815), 'ESTJ': (.15, .0, .95, 1), 'ESFJ': (.01, .27, .99, .97),
    'ISTP': (.01, .19, .99, .89), 'ISFP': (.01, .17, .99, .86), 'ESTP': (.01, .02, .99, .93), 'ESFP': (.01, .055, .99, .985),
}
KEEP_TONE = {'ENTJ'}           # 하늘과 눈이 배경이라 종이색으로 물들이지 않는 그림
SOFT = 34                      # 옆 종이와 만나는 좁은 이음새(px)

def frame(key):
    im = Image.open(f'{SRC}/{key}.jpg').convert('RGB')
    w, h = im.size
    x0, y0, x1, y1 = PLAN[key]
    im = im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)))
    w, h = im.size
    tw, th = W * S, H * S
    wide = w / h >= tw / th
    k = th / h
    im = im.resize((round(w * k), th), Image.LANCZOS)
    a = np.asarray(im, np.float32)
    if key not in KEEP_TONE:   # 빈 배경의 색을 종이색에 맞춘다
        lum = a.mean(2); bg = np.median(a[lum >= np.percentile(lum, 88)], 0)
        a = np.minimum(a * (PAPER / bg), 255)
    if wide:
        x = (a.shape[1] - tw) // 2
        out = a[:, x:x + tw]
    else:
        out = np.tile(PAPER, (th, tw, 1)); x = (tw - a.shape[1]) // 2
        m = np.clip(np.minimum(np.arange(a.shape[1]), np.arange(a.shape[1])[::-1]) / SOFT, 0, 1)
        m = (m * m * (3 - 2 * m))[None, :, None]
        out[:, x:x + a.shape[1]] = a * m + PAPER * (1 - m)
    return Image.fromarray(out.round().astype(np.uint8))

os.makedirs(OUT, exist_ok=True)
for key in PLAN:
    frame(key).save(f'{OUT}/{key}.webp', quality=82, method=6)
