#!/usr/bin/env python3
# 유형 그림 만들기: Microsoft Fluent Emoji(MIT) 두 개를 테마 원 안에 합쳐 SVG로 쓴다.
# 준비: npm i @iconify-json/fluent-emoji  (아이콘 데이터)
# 실행: python3 tools/type-art.py node_modules/@iconify-json/fluent-emoji/icons.json .
# 그림 조합은 아래 NIGHT / ENNEA / ATTACH 표에서 고쳐요. 이모지 이름은 https://icon-sets.iconify.design/fluent-emoji/ 에서 찾을 수 있어요.
import json, re, sys, os

icons_path, repo = sys.argv[1], sys.argv[2]
D = json.load(open(icons_path))
ICONS, ALIASES = D['icons'], D.get('aliases', {})


def body(name, prefix):
    if name not in ICONS:
        name = ALIASES[name]['parent']
    b = ICONS[name]['body']
    ids = set(re.findall(r'id="([^"]+)"', b))
    for i in sorted(ids, key=len, reverse=True):
        b = b.replace(f'id="{i}"', f'id="{prefix}{i}"').replace(f'url(#{i})', f'url(#{prefix}{i})').replace(f'href="#{i}"', f'href="#{prefix}{i}"')
    return b


THEMES = {
    # 숨은 방: 와인빛 밤, 금빛
    'night': dict(bg0='#5a1d3d', bg1='#1d0c17', ring='#f0c48a', ringop='.35', glow='#f0c48a', glowop='.28',
                  badge='#2a0f1c', badgeRing='#f0c48a', dots='#ffe6d2'),
    # 본 사이트: 새벽 하늘
    'day': dict(bg0='#ffffff', bg1='#dfe3fb', ring='#4b5bdb', ringop='.14', glow='#f2b544', glowop='.22',
                badge='#ffffff', badgeRing='#dfe3fb', dots='#4b5bdb'),
}


def card(main, accent, theme, label):
    t = THEMES[theme]
    m = body(main, 'm')
    a = body(accent, 'a') if accent else ''
    acc = ''
    if accent:
        acc = (f'<circle cx="94" cy="92" r="19" fill="{t["badge"]}" stroke="{t["badgeRing"]}" stroke-width="2"/>'
               f'<svg x="80" y="78" width="28" height="28" viewBox="0 0 32 32">{a}</svg>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="{label}">
<defs><radialGradient id="bg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="{t['bg0']}"/><stop offset="1" stop-color="{t['bg1']}"/></radialGradient>
<radialGradient id="gl" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="{t['glow']}" stop-opacity="{t['glowop']}"/><stop offset="1" stop-color="{t['glow']}" stop-opacity="0"/></radialGradient></defs>
<circle cx="60" cy="60" r="56" fill="url(#bg)"/>
<circle cx="60" cy="60" r="55" fill="none" stroke="{t['ring']}" stroke-opacity="{t['ringop']}" stroke-width="1.5"/>
<circle cx="60" cy="56" r="40" fill="url(#gl)"/>
<g fill="{t['dots']}" opacity=".55"><circle cx="24" cy="34" r="1.2"/><circle cx="96" cy="28" r="1"/><circle cx="30" cy="86" r=".9"/><circle cx="88" cy="46" r=".8"/></g>
<svg x="27" y="23" width="66" height="66" viewBox="0 0 32 32">{m}</svg>
{acc}
</svg>
'''


# ── 숨은 방 (성향 27가지) ── 양육 갈래 세 가지는 그림 없이 둔다(민우 확인 전).
NIGHT = {
    'dominant': ('crown', 'sparkles'),
    'submissive': ('palms-up-together', 'red-heart'),
    'switch': ('yin-yang', 'sparkles'),
    'master_mistress': ('key', 'crown'),
    'slave': ('locked', 'red-heart'),
    'sadist': ('candle', 'high-voltage'),
    'masochist': ('rose', 'droplet'),
    'degrader': ('right-anger-bubble', 'high-voltage'),
    'degradee': ('speech-balloon', 'flushed-face'),
    'rigger': ('knot', 'sparkles'),
    'rope_bunny': ('ribbon', 'knot'),
    'brat_tamer': ('lion', 'smiling-face-with-horns'),
    'brat': ('smiling-face-with-horns', 'collision'),
    'primal_hunter': ('wolf', 'crescent-moon'),
    'primal_prey': ('deer', 'dashing-away'),
    'owner': ('service-dog', 'red-heart'),
    'pet': ('cat-face', 'paw-prints'),
    'voyeur': ('eye', 'door'),
    'exhibitionist': ('glowing-star', 'flashlight'),
    'non_monogamist': ('revolving-hearts', 'link'),
    'experimentalist': ('compass', 'test-tube'),
    'service_top': ('wrapped-gift', 'sparkles'),
    'service_bottom': ('bellhop-bell', 'red-heart'),
    'vanilla': ('two-hearts', 'wine-glass'),
}

ENNEA = {
    1: ('balance-scale', 'check-mark-button', '균형 저울'),
    2: ('palms-up-together', 'seedling', '내미는 두 손과 새싹'),
    3: ('mountain', 'triangular-flag', '산 정상의 깃발'),
    4: ('artist-palette', 'crescent-moon', '팔레트와 초승달'),
    5: ('magnifying-glass-tilted-left', 'books', '돋보기와 책'),
    6: ('umbrella-with-rain-drops', 'house', '집을 지키는 우산'),
    7: ('kite', 'balloon', '하늘로 오르는 연과 풍선'),
    8: ('lion', 'shield', '사자와 방패'),
    9: ('dove', 'water-wave', '비둘기와 잔잔한 물결'),
}

ATTACH = {
    'secure': ('anchor', 'two-hearts', '단단한 닻'),
    'anxious': ('hourglass-not-done', 'mobile-phone', '답을 기다리는 모래시계'),
    'avoidant': ('turtle', 'desert-island', '등껍질 속 거북'),
    'fearful': ('hedgehog', 'red-heart', '다가가고 싶은 고슴도치'),
}


def write(path, svg):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        f.write(svg)


for k, (m, a) in NIGHT.items():
    write(f'{repo}/night/img/{k}.svg', card(m, a, 'night', ''))
for n, (m, a, lab) in ENNEA.items():
    write(f'{repo}/assets/img/types/enneagram/{n}.svg', card(m, a, 'day', lab))
for k, (m, a, lab) in ATTACH.items():
    write(f'{repo}/assets/img/types/attachment/{k}.svg', card(m, a, 'day', lab))
print('ok')
