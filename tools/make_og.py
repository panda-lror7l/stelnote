#!/usr/bin/env python3
"""StelNote 공유 카드(og.png) 생성 스크립트.

사용:  python3 tools/make_og.py
결과:  assets/img/og.png (1200 x 630)

- members 색상은 assets/js/data.js 에서 그대로 읽어 14명의 별빛에 사용합니다.
- 글자는 Gmarket Sans(Bold/Medium) 로 렌더링합니다. 폰트 파일은 저장소에 넣지 않고
  아래 FONT_DIRS 순서에서 찾습니다(환경변수 STELNOTE_FONT_DIR 로 덮어쓸 수 있음).
- 별은 14명의 대표 색을 가진 4각 별 14개만 배치합니다(작은 배경 별 점 없음).
"""
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "img", "og.png")

# Gmarket Sans 폰트를 찾을 디렉터리(저장소 밖에 두고 재생성 시에만 사용)
FONT_DIRS = [
    os.environ.get("STELNOTE_FONT_DIR", ""),
    os.path.join(os.path.expanduser("~"), ".local", "fonts"),
    "/workspace/.local/fonts",
    os.path.join(ROOT, "tools", "fonts"),
]
FONT_BOLD_NAME = "GmarketSans-Bold.ttf"
FONT_MEDIUM_NAME = "GmarketSans-Medium.ttf"

# 작업 환경에 Chromium 공유 라이브러리가 따로 풀려 있으면 함께 사용
_LOCAL_DEPS = "/workspace/.local/lib/chromium-deps/usr/lib/x86_64-linux-gnu"
if os.path.isdir(_LOCAL_DEPS):
    _old = os.environ.get("LD_LIBRARY_PATH", "")
    os.environ["LD_LIBRARY_PATH"] = _LOCAL_DEPS + (":" + _old if _old else "")

W, H = 1200, 630

# 14명 별을 타원 고리에 놓는 순서(어두운 색이 한쪽에 몰리지 않게 배치)와 크기(px)
RING_ORDER = [
    "yuni", "mashiro", "hina", "nana", "huya", "tabi", "rang",
    "lize", "shibuki", "hiyori", "toa", "riko", "mary", "rin",
]
RING_SIZES = [38, 28, 32, 27, 27, 34, 22, 28, 30, 25, 29, 23, 31, 27]
# 타원 반지름 미세 변화와 각도 흔들림(기계적인 원처럼 보이지 않게)
RING_R = [1.00, 0.94, 1.02, 0.97, 0.93, 1.01, 0.96, 0.92, 1.03, 0.96, 1.00, 0.93, 1.01, 0.97]
RING_ANGLE_JITTER = [0, -3, 2, -2, 3, -1, 2, -3, 1, -2, 3, -1, 2, -2]
RING_CX, RING_CY = 958, 292
RING_RX, RING_RY = 148, 194


def find_font(name):
    for d in FONT_DIRS:
        if not d:
            continue
        p = os.path.join(d, name)
        if os.path.isfile(p):
            return p
    raise FileNotFoundError(
        "%s 를 찾을 수 없습니다. STELNOTE_FONT_DIR 환경변수로 폰트 폴더를 지정하거나 "
        "%s 에 폰트 파일을 두세요." % (name, os.path.join(os.path.expanduser("~"), ".local", "fonts"))
    )


def load_members():
    with open(os.path.join(ROOT, "assets", "js", "data.js"), encoding="utf-8") as f:
        src = f.read()
    m = re.search(r"window\.PORTAL_DATA\s*=\s*(\{.*\})\s*;?\s*$", src, re.S)
    data = json.loads(m.group(1))
    return {m["id"]: m for m in data["members"]}


def hex_to_rgb(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return "#%02x%02x%02x" % tuple(max(0, min(255, int(round(v)))) for v in rgb)


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def luma(rgb):
    return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255.0


def star_html(idx, member, x, y, size):
    rgb = hex_to_rgb(member["color"])
    L = luma(rgb)
    # 어두운 멤버 색(#540a0a 등)도 밤하늘 위에서 또렷하게 보이도록 흰색을 살짝 섞는다.
    lift = max(0.12, min(0.45, (0.55 - L) * 0.90))
    core = mix(rgb, (255, 255, 255), lift)
    glow = mix(rgb, (255, 255, 255), lift * 0.55)
    mid = mix(core, (255, 255, 255), 0.55)
    hot = mix(core, (255, 255, 255), 0.88)
    gr, gg, gb = [int(round(v)) for v in glow]
    halo_a = 0.56 if L < 0.35 else 0.36
    gid = "star-grad-%d" % idx
    return f"""
      <div class="star" data-member="{member['id']}" style="left:{x:.1f}px;top:{y:.1f}px;width:{size}px;height:{size}px;">
        <span class="halo" style="background:radial-gradient(circle, rgba({gr},{gg},{gb},{halo_a:.2f}) 0%, rgba({gr},{gg},{gb},{halo_a*0.4:.2f}) 30%, rgba({gr},{gg},{gb},0) 68%);"></span>
        <svg viewBox="-50 -50 100 100" aria-hidden="true" style="filter:drop-shadow(0 0 {max(4, size*0.18):.1f}px rgba({gr},{gg},{gb},0.85)) drop-shadow(0 0 {max(9, size*0.42):.1f}px rgba({gr},{gg},{gb},0.45));">
          <defs>
            <radialGradient id="{gid}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="50">
              <stop offset="0%" stop-color="{rgb_to_hex(hot)}"/>
              <stop offset="20%" stop-color="{rgb_to_hex(mid)}"/>
              <stop offset="55%" stop-color="{rgb_to_hex(mix(core, (255,255,255), 0.10))}"/>
              <stop offset="100%" stop-color="{rgb_to_hex(core)}"/>
            </radialGradient>
          </defs>
          <path d="M0 -50 C3.2 -15 13 -4.5 50 0 C13 4.5 3.2 15 0 50 C-3.2 15 -13 4.5 -50 0 C-13 -4.5 -3.2 -15 0 -50 Z" fill="url(#{gid})"/>
        </svg>
      </div>"""


def build_html(members, font_bold, font_medium):
    stars = []
    n = len(RING_ORDER)
    for i, mid in enumerate(RING_ORDER):
        ang = math.radians(-90 + i * 360.0 / n + RING_ANGLE_JITTER[i])
        rf = RING_R[i]
        x = RING_CX + math.cos(ang) * RING_RX * rf
        y = RING_CY + math.sin(ang) * RING_RY * rf
        stars.append(star_html(i, members[mid], x, y, RING_SIZES[i]))

    return f"""<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<style>
  @font-face {{ font-family: 'StelNote'; src: url('file://{font_bold}') format('truetype'); font-weight: 700; font-style: normal; }}
  @font-face {{ font-family: 'StelNote'; src: url('file://{font_medium}') format('truetype'); font-weight: 500; font-style: normal; }}
  @page {{ size: {W}px {H}px; margin: 0; }}
  * {{ box-sizing: border-box; }}
  html, body {{ margin: 0; padding: 0; width: {W}px; height: {H}px; overflow: hidden; }}
  .canvas {{
    position: relative; width: {W}px; height: {H}px; overflow: hidden;
    background:
      radial-gradient(560px 450px at 79% 46%, rgba(173,151,243,0.20) 0%, rgba(173,151,243,0.07) 42%, rgba(173,151,243,0) 72%),
      radial-gradient(480px 380px at 94% 6%, rgba(169,229,255,0.10) 0%, rgba(169,229,255,0) 70%),
      radial-gradient(480px 380px at 4% 100%, rgba(244,165,194,0.08) 0%, rgba(244,165,194,0) 70%),
      linear-gradient(135deg, #0a1024 0%, #070a18 50%, #04050d 100%);
  }}
  .text {{
    position: absolute; left: 92px; top: 118px; width: 620px;
  }}
  .eyebrow {{
    font-family: 'StelNote', sans-serif; font-weight: 700;
    font-size: 15px; letter-spacing: 0.34em; line-height: 1.3;
    color: #a9e5ff; white-space: nowrap;
  }}
  .title {{
    font-family: 'StelNote', sans-serif; font-weight: 700;
    font-size: 112px; line-height: 0.94; letter-spacing: -0.024em;
    margin: 12px 0 0 0; padding: 0 0 10px 0; width: max-content; white-space: nowrap;
    background: linear-gradient(90deg, #a9e5ff 0%, #bcb5f9 44%, #ad97f3 64%, #f4a5c2 100%);
    -webkit-background-clip: text; background-clip: text;
    color: transparent;
  }}
  .ko {{
    font-family: 'StelNote', sans-serif; font-weight: 700;
    font-size: 37px; line-height: 1.16; letter-spacing: 0.055em;
    color: #ffffff; margin: 14px 0 0 0; white-space: nowrap;
  }}
  .divider {{
    width: 520px; height: 1px; margin-top: 22px;
    background: linear-gradient(90deg, rgba(169,229,255,0.50) 0%, rgba(173,151,243,0.30) 55%, rgba(255,255,255,0.04) 100%);
  }}
  .features {{
    margin-top: 20px;
    font-family: 'StelNote', sans-serif; font-weight: 500;
    font-size: 22px; line-height: 1.66; letter-spacing: 0.004em;
    color: #d6d9ec; white-space: nowrap;
  }}
  .bottom {{
    position: absolute; left: 92px; right: 92px; bottom: 42px;
    display: flex; align-items: center; justify-content: space-between;
  }}
  .badge {{
    font-family: 'StelNote', sans-serif; font-weight: 500;
    font-size: 18px; letter-spacing: 0.015em; line-height: 1;
    color: #e8ecff; white-space: nowrap;
    padding: 11px 23px 12px 23px; border-radius: 999px;
    background: rgba(14,18,40,0.72);
    border: 1px solid rgba(169,229,255,0.34);
    box-shadow: inset 0 0 22px rgba(173,151,243,0.10);
  }}
  .badge .sep {{ color: rgba(169,229,255,0.75); margin: 0 4px; }}
  .badge .eng {{
    font-family: 'StelNote', sans-serif; font-weight: 700;
    font-size: 15px; letter-spacing: 0.13em; color: #a9e5ff;
    position: relative; top: -1px;
  }}
  .url {{
    font-family: 'StelNote', sans-serif; font-weight: 500;
    font-size: 17px; letter-spacing: 0.005em; white-space: nowrap;
    color: rgba(198,205,232,0.80);
  }}
  .star {{ position: absolute; transform: translate(-50%, -50%); }}
  .star .halo {{
    position: absolute; left: 50%; top: 50%; width: 250%; height: 250%;
    transform: translate(-50%, -50%); border-radius: 50%; pointer-events: none;
  }}
  .star svg {{ position: relative; display: block; width: 100%; height: 100%; overflow: visible; }}
</style></head>
<body>
  <div class="canvas" id="canvas">
    <div class="text" id="text">
      <div class="eyebrow">STELLIVE FAN NOTE</div>
      <div class="title" id="title">StelNote</div>
      <div class="ko" id="ko">스텔 노트</div>
      <div class="divider" id="divider"></div>
      <div class="features" id="features">
        <div>생일 D-DAY · 멤버 도감 14명 · 스텔라이브 연혁</div>
        <div>공식 채널 · 팬 도구 링크 · 오늘의 추천곡</div>
      </div>
    </div>
    <div class="stars" id="stars">{''.join(stars)}
    </div>
    <div class="bottom" id="bottom">
      <div class="badge">비공식 팬 제작 <span class="sep">·</span> <span class="eng">UNOFFICIAL</span></div>
      <div class="url">panda-lror7l.github.io/stelnote</div>
    </div>
  </div>
</body></html>"""


def render(html):
    import tempfile
    from playwright.sync_api import sync_playwright
    # @font-face가 file:// 폰트를 읽을 수 있도록 임시 HTML 파일로 열어 렌더링
    with tempfile.NamedTemporaryFile("w", suffix=".html", encoding="utf-8", delete=False) as tf:
        tf.write(html)
        html_path = tf.name
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--no-sandbox", "--allow-file-access-from-files"])
            page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=2)
            page.goto("file://" + html_path, wait_until="load")
            page.evaluate("() => document.fonts.ready.then(() => true)")
            page.wait_for_timeout(200)
            # 배치 검증: 별이 글자 영역과 겹치지 않는지, 글자 크기가 의도대로인지 확인
            overlap = page.evaluate("""() => {
                const texts = [...document.querySelectorAll('.text > *, .bottom > *')].map(e => ({c: e.className || e.id, r: e.getBoundingClientRect()}));
                const stars = [...document.querySelectorAll('.star')].map(e => ({m: e.dataset.member, r: e.getBoundingClientRect()}));
                const hits = [];
                for (const s of stars) for (const t of texts) {
                    const a = s.r, b = t.r;
                    if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) hits.push([s.m, t.c]);
                }
                const m = s => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {w:+b.width.toFixed(1), h:+b.height.toFixed(1), r:+b.right.toFixed(1), b:+b.bottom.toFixed(1)}; };
                return {hits, starCount: stars.length,
                        starBox: [Math.min(...stars.map(s=>s.r.left)), Math.min(...stars.map(s=>s.r.top)), Math.max(...stars.map(s=>s.r.right)), Math.max(...stars.map(s=>s.r.bottom))],
                        textRight: Math.max(...texts.map(t=>t.r.right)),
                        title: m('.title'), ko: m('.ko'), features: m('.features'), badge: m('.badge'), url: m('.url'),
                        fonts: [...document.fonts].map(f => f.family + ':' + f.weight + ':' + f.status)};
            }""")
            png = page.screenshot(type="png", clip={"x": 0, "y": 0, "width": W, "height": H})
            browser.close()
        return png, overlap
    finally:
        try:
            os.unlink(html_path)
        except OSError:
            pass


def main():
    members = load_members()
    assert len(members) == 14, "멤버 14명 데이터가 필요합니다"
    font_bold = find_font(FONT_BOLD_NAME)
    font_medium = find_font(FONT_MEDIUM_NAME)
    html = build_html(members, font_bold, font_medium)
    png, info = render(html)
    print("layout:", json.dumps(info, ensure_ascii=False))
    if info["hits"]:
        print("WARNING: 별과 글자가 겹칩니다:", info["hits"])
    if info["starCount"] != 14:
        print("WARNING: 별 개수가 14개가 아닙니다:", info["starCount"])
    if not all(f.endswith(":loaded") for f in info["fonts"]):
        print("WARNING: 폰트가 로드되지 않았습니다:", info["fonts"])

    from io import BytesIO
    from PIL import Image
    img = Image.open(BytesIO(png)).convert("RGB")
    if img.size != (W * 2, H * 2):
        img = img.resize((W * 2, H * 2), Image.LANCZOS)
    img = img.resize((W, H), Image.LANCZOS)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.save(OUT, optimize=True)
    print("saved", OUT, img.size)


if __name__ == "__main__":
    main()
