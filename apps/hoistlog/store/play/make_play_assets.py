#!/usr/bin/env python3
"""Google Play graphics for HoistLog from the App Store art (one family).

icon-512.png from assets/icon.png; feature-1024x500.png from the App Store header banner (centre crop);
phone/*.png: the framed English iPhone screenshots fitted into 1080 x 2160 (Play allows at most 2:1), padded with the
frame's own background colour. Usage: python3 apps/hoistlog/store/play/make_play_assets.py   (needs Pillow)
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
STORE = HERE.parent
APP = STORE.parent


def main() -> None:
    Image.open(APP / "assets" / "icon.png").convert("RGB").resize((512, 512), Image.LANCZOS).save(HERE / "icon-512.png")
    header = Image.open(STORE / "banners" / "header-3840x1646.png").convert("RGB")
    cw = round(header.height * 1024 / 500)
    left = (header.width - cw) // 2
    header.crop((left, 0, left + cw, header.height)).resize((1024, 500), Image.LANCZOS).save(HERE / "feature-1024x500.png")
    for shot in sorted((STORE / "screenshots" / "APP_IPHONE_67").glob("*.png")):
        src = Image.open(shot).convert("RGB")
        h = 2160
        w = round(src.width * h / src.height)
        fitted = src.resize((w, h), Image.LANCZOS)
        canvas = Image.new("RGB", (1080, 2160), src.getpixel((4, 4)))
        canvas.paste(fitted, ((1080 - w) // 2, 0))
        canvas.save(HERE / "phone" / shot.name)
    for f in sorted(HERE.rglob("*.png")):
        print(f.relative_to(HERE), Image.open(f).size)


if __name__ == "__main__":
    main()
