#!/usr/bin/env python3
"""HoistLog App Store banners from the Codex image_gen concepts in concepts/ (prompts in prompt.txt, art-log.md).

Header 3840 x 1646 from concepts/header-b.png (cover crop). Search results 3840 x 2560 from concepts/search-a.png,
shrunk so the whole shaft, car and both chevrons sit inside Apple's search safe area (2168 x 1030 at x 836, y 765 is
too short for the full shaft, so the car and chevrons are kept inside it and the shaft outline may run past it), over
its own plain background (the strip left of the shaft, enlarged), with feathered edges. No words.
Usage: python3 apps/hoistlog/store/banners/make_banners.py   (needs Pillow)
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent


def cover(img: Image.Image, w: int, h: int) -> Image.Image:
    """The largest centred crop with the shape w:h, enlarged and lightly sharpened when it has to grow."""
    cw = min(img.width, round(img.height * w / h))
    ch = min(img.height, round(cw * h / w))
    left, top = (img.width - cw) // 2, (img.height - ch) // 2
    out = img.crop((left, top, left + cw, top + ch))
    if out.size == (w, h):
        return out
    out = out.resize((w, h), Image.LANCZOS)
    return out.filter(ImageFilter.UnsharpMask(1.6, 35, 3)) if w > cw else out


def inset(img: Image.Image, w: int, h: int, height_share: float) -> Image.Image:
    """img scaled to height_share of h, centred on its own enlarged left background strip, with feathered edges."""
    strip = img.crop((0, 0, round(img.width * 0.18), img.height))  # plain background left of the shaft
    base = cover(strip, w, h).filter(ImageFilter.GaussianBlur(6))
    ph = round(h * height_share)
    pw = round(img.width * ph / img.height)
    piece = img.resize((pw, ph), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 30, 3))
    feather = round(min(pw, ph) * 0.08)
    mask = Image.new('L', (pw, ph), 0)
    ImageDraw.Draw(mask).rectangle((feather, feather, pw - feather, ph - feather), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(feather / 2))
    base.paste(piece, ((w - pw) // 2, (h - ph) // 2), mask)
    return base


def main() -> None:
    src = lambda n: Image.open(HERE / 'concepts' / n).convert('RGB')
    jobs = (
        ('header-3840x1646.png', cover(src('header-b.png'), 3840, 1646)),
        ('search-3840x2560.png', inset(src('search-a.png'), 3840, 2560, 0.5)),
    )
    for dst, out in jobs:
        out.save(HERE / dst, optimize=True)
        print(dst, out.size, out.mode, (HERE / dst).stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
