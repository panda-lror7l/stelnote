#!/usr/bin/env python3
"""StelNote 앱 아이콘 생성 스크립트.

사용:  python3 tools/make_icons.py
결과:  assets/img/icon-192.png
       assets/img/icon-512.png
       assets/img/icon-512-maskable.png
       assets/img/apple-touch-icon.png (180 x 180)
필요:  Pillow, numpy
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 1024
BG = (7, 10, 24)
P1 = (169, 229, 255)
P2 = (173, 151, 243)
P3 = (244, 165, 194)


def gradient(size):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    t = np.clip(((xx + yy) / (2.0 * (size - 1)) - 0.16) / 0.68, 0.0, 1.0)
    mid = P1[0] <= P2[0]
    del mid
    out = np.zeros((size, size, 3), dtype=np.float32)
    for i in range(3):
        a = np.where(t < 0.5,
                     P1[i] + (P2[i] - P1[i]) * (t / 0.5),
                     P2[i] + (P3[i] - P2[i]) * ((t - 0.5) / 0.5))
        out[:, :, i] = a
    return out


def star_points(cx, cy, r_out, steps=48, inner=0.14):
    """네 갈래 반짝이 별. 꼭짓점 사이를 안쪽으로 휘는 베지어 곡선으로 잇는다."""
    tips = [(cx + r_out * math.cos(math.pi / 2 * i),
             cy + r_out * math.sin(math.pi / 2 * i)) for i in range(4)]
    pts = []
    for i in range(4):
        ax, ay = tips[i]
        bx, by = tips[(i + 1) % 4]
        mx = (ax + bx) / 2.0
        my = (ay + by) / 2.0
        cl = math.hypot(mx - cx, my - cy) or 1.0
        ncx = cx + (mx - cx) / cl * r_out * inner
        ncy = cy + (my - cy) / cl * r_out * inner
        for j in range(steps):
            t = j / steps
            u = 1.0 - t
            pts.append((u * u * ax + 2 * u * t * ncx + t * t * bx,
                        u * u * ay + 2 * u * t * ncy + t * t * by))
    return pts


def draw_icon(size, rounded=True, content=1.0, radius_ratio=0.225):
    img = Image.new("RGBA", (S, S), BG + (0,))
    draw = ImageDraw.Draw(img)

    if rounded:
        r = int(S * radius_ratio)
        draw.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=BG + (255,))
    else:
        draw.rectangle([0, 0, S - 1, S - 1], fill=BG + (255,))

    # 별 뒤 은은한 빛
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gr = S * 0.40 * content
    gd.ellipse([S / 2 - gr, S / 2 - gr, S / 2 + gr, S / 2 + gr], fill=P2 + (90,))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.08))
    img = Image.alpha_composite(img, glow)

    # 큰 별
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    md.polygon(star_points(S / 2, S / 2, S * 0.40 * content), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(0.6))

    grad = Image.fromarray(gradient(S).astype(np.uint8), "RGB").convert("RGBA")
    grad.putalpha(mask)
    img = Image.alpha_composite(img, grad)

    # 작은 별들
    small = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(small)
    dots = [
        (0.745, 0.245, 0.052, 0.9),
        (0.245, 0.775, 0.040, 0.75),
        (0.795, 0.700, 0.030, 0.7),
        (0.215, 0.250, 0.026, 0.6),
    ]
    for fx, fy, fr, alpha in dots:
        pts = star_points(S * fx, S * fy, S * fr * content, steps=12, inner=0.26)
        sd.polygon(pts, fill=(236, 240, 255, int(255 * alpha)))
    img = Image.alpha_composite(img, small)

    return img.resize((size, size), Image.LANCZOS)


def save(img, path):
    img.convert("RGBA").quantize(colors=256, method=Image.FASTOCTREE, dither=Image.FLOYDSTEINBERG).save(path, optimize=True)


def main():
    out = Path(__file__).resolve().parents[1] / "assets" / "img"
    out.mkdir(parents=True, exist_ok=True)
    save(draw_icon(192), out / "icon-192.png")
    save(draw_icon(512), out / "icon-512.png")
    save(draw_icon(512, rounded=False, content=0.82), out / "icon-512-maskable.png")
    save(draw_icon(180, rounded=False, content=0.88), out / "apple-touch-icon.png")
    print("saved:", out / "icon-192.png", out / "icon-512.png",
          out / "icon-512-maskable.png", out / "apple-touch-icon.png")


if __name__ == "__main__":
    main()
