#!/usr/bin/env python3
"""Colour the pixels that differ between a before and an after screenshot (called by capture.mjs).

usage: diff-shots.py BEFORE.png AFTER.png BEFORE_OVERLAY.webp AFTER_OVERLAY.webp

Inputs are lossless, unmarked captures of the same crop at the same width. Rows are lined up
first (like a text diff, over pixel rows), so a line added in the middle marks only that line,
not everything below it. Writes two transparent overlays (changed pixels in pink, one per side)
and prints JSON: {"frac": share of the after image's pixels that changed, "stable": share of the after
image's content rows (rows that aren't one flat colour) found unchanged in the before image, "before":
bbox, "after": bbox} (bbox = [left, top, right, bottom] in image pixels, or null). A text or button
change keeps "stable" high; a redesign, where almost no row survives, makes it low. Needs only Pillow.
"""
import difflib
import json
import sys

from PIL import Image, ImageChops, ImageFilter

PINK = (230, 0, 126, 255)
THRESHOLD = 24  # per-channel difference that counts as changed (ignores faint anti-aliasing)


def rows(im):
    data, n = im.tobytes(), im.width * 3
    return [data[y * n:(y + 1) * n] for y in range(im.height)]


def changed(a, b):
    """Mask of pixels where any channel differs by more than THRESHOLD."""
    r, g, bl = ImageChops.difference(a, b).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), bl).point(lambda v: 255 if v > THRESHOLD else 0)


def ink(band):
    """Mask of everything that is not the band's background (its top-left colour)."""
    return changed(band, Image.new("RGB", band.size, band.getpixel((0, 0))))


def line(mask, y):
    """A short bar where something was added on the other side."""
    y = max(0, min(mask.height - 4, y - 2))
    mask.paste(255, (0, y, mask.width, y + 4))


def main(before_png, after_png, before_out, after_out):
    a = Image.open(before_png).convert("RGB")
    b = Image.open(after_png).convert("RGB")
    if a.width != b.width:
        sys.exit("widths differ")
    ma, mb = Image.new("L", a.size, 0), Image.new("L", b.size, 0)
    rb = rows(b)
    content = [r != r[:3] * b.width for r in rb]  # not one flat colour
    kept = 0
    sm = difflib.SequenceMatcher(None, rows(a), rb, autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            kept += sum(content[j1:j2])
            continue
        if op == "replace" and i2 - i1 == j2 - j1:
            m = changed(a.crop((0, i1, a.width, i2)), b.crop((0, j1, b.width, j2)))
            ma.paste(m, (0, i1))
            mb.paste(m, (0, j1))
            continue
        if i2 > i1:
            ma.paste(ink(a.crop((0, i1, a.width, i2))), (0, i1))
        else:
            line(ma, i1)
        if j2 > j1:
            mb.paste(ink(b.crop((0, j1, b.width, j2))), (0, j1))
        else:
            line(mb, j1)
    frac = sum(mb.histogram()[1:]) / (b.width * b.height)
    for mask, out in ((ma, before_out), (mb, after_out)):
        grown = mask.filter(ImageFilter.MaxFilter(3))  # thin text strokes stay visible
        overlay = Image.new("RGBA", mask.size, (0, 0, 0, 0))
        overlay.paste(Image.new("RGBA", mask.size, PINK), mask=grown)
        overlay.save(out, lossless=True, method=4)
    stable = kept / max(1, sum(content))
    print(json.dumps({"frac": round(frac, 4), "stable": round(stable, 4), "before": ma.getbbox(), "after": mb.getbbox(),
                      "beforeSize": a.size, "afterSize": b.size}))


if __name__ == "__main__":
    main(*sys.argv[1:5])
