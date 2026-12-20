#!/usr/bin/env python3
"""Render static walking-route maps for the "Gå hit till fots" fold-outs on town pages.

Why static images: Google's keyless directions embed is gone (404) and the keyed Embed API would need a
Cloud key in the page. A pre-rendered image loads instantly, sets no third-party cookies, and the
"Öppna i Google Maps" link next to it still gives live navigation on a phone.

Data: route geometry from the public OSRM foot router (routing.openstreetmap.de), map tiles from
tile.openstreetmap.org. Both are © OpenStreetMap contributors (ODbL), so the page must show
"© OpenStreetMap-bidragsgivare" next to the image (LocationInfo does, in the figcaption).

Run (needs Pillow; one-off, only when a route or the clinic moves; pass route ids to render only those):
    python3 scripts/route-maps/render_route_maps.py [route-id ...]
Writes src/assets/images/locations/routes/<id>.png. Tiles are cached in .cache/tiles/.
"""
from __future__ import annotations

import json
import math
import time
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / 'src/assets/images/locations/routes'
TILE_CACHE = ROOT / '.cache/tiles'
UA = 'static-route-map-script/1.0 (one-off render, cached)'

ZOOM = 16
WIDTH, HEIGHT = 1000, 600
SS = 2  # supersampling for the vector overlay

ROUTE = (42, 82, 162)  # brand-sky-light #2A52A2
CLINIC = (74, 63, 53)  # brand-earth #4A3F35
WARM = (244, 239, 233)  # brand-earth-lightest #F4EFE9
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

CLINIC_NYK = (17.0129832, 58.7539233)  # Google Business Profile pin, src/data/locations.ts

# Waypoints (lon, lat) force the same streets as Google's suggestion and the written steps in locations.ts.
ROUTES = [
    {
        'id': 'nykoping-centralstation',
        'from_label': 'Centralstationen',
        'to_label': 'Medidraken',
        'points': [(16.9953599, 58.75597), (17.0012, 58.75615), (17.0044, 58.7531), CLINIC_NYK],
    },
    {
        'id': 'nykoping-busstation',
        'from_label': 'Busstationen',
        'to_label': 'Medidraken',
        'points': [(17.0016999, 58.74931), CLINIC_NYK],
    },
    # Nearby stops (Sörmlandstrafiken stop list, checked 2026-11-28; platform positions from OSM nodes).
    # Östra Kvarngatan is still in OSM but is not a stop any more, so it is left out on purpose.
    {
        'id': 'nykoping-stadshuset',
        'from_label': 'Hållplats Stadshuset',
        'to_label': 'Medidraken',
        'zoom': 17,
        'points': [(17.0099151, 58.7520980), CLINIC_NYK],
    },
    {
        'id': 'nykoping-gripsholmsparken',
        'from_label': 'Hållplats Gripsholmsparken',
        'to_label': 'Medidraken',
        'zoom': 17,
        'points': [(17.0185974, 58.7554365), CLINIC_NYK],
    },
    {
        'id': 'nykoping-stockholmsvagen',
        'from_label': 'Hållplats Stockholmsvägen',
        'to_label': 'Medidraken',
        # too tall for zoom 17 at 1000x600
        'points': [(17.0153456, 58.7568303), CLINIC_NYK],
    },
]


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def osrm_route(points):
    coords = ';'.join(f'{lon},{lat}' for lon, lat in points)
    url = f'https://routing.openstreetmap.de/routed-foot/route/v1/foot/{coords}?overview=full&geometries=geojson&continue_straight=true'
    route = json.loads(fetch(url))['routes'][0]
    return route['geometry']['coordinates'], route['distance'], route['duration']


def world_px(lon: float, lat: float, z: int = ZOOM):
    n = 256 * 2**z
    x = (lon + 180) / 360 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y


def tile(z: int, x: int, y: int) -> Image.Image:
    path = TILE_CACHE / f'{z}/{x}/{y}.png'
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(fetch(f'https://tile.openstreetmap.org/{z}/{x}/{y}.png'))
        time.sleep(0.2)  # be polite to the volunteer-run tile servers
    return Image.open(path).convert('RGB')


def base_map(cx: float, cy: float, z: int) -> Image.Image:
    left, top = cx - WIDTH / 2, cy - HEIGHT / 2
    img = Image.new('RGB', (WIDTH, HEIGHT))
    for tx in range(int(left // 256), int((left + WIDTH) // 256) + 1):
        for ty in range(int(top // 256), int((top + HEIGHT) // 256) + 1):
            img.paste(tile(z, tx, ty), (int(tx * 256 - left), int(ty * 256 - top)))
    # Calm the busy OSM palette so the route stands out, with a warm brand tint.
    img = ImageEnhance.Color(img).enhance(0.35)
    img = Image.blend(img, Image.new('RGB', img.size, WARM), 0.22)
    return img


def label(draw: ImageDraw.ImageDraw, xy, text: str, font, anchor_below: bool, dark: bool):
    x, y = xy
    pad_x, pad_y = 18 * SS, 10 * SS
    l, t, r, b = draw.textbbox((0, 0), text, font=font)
    w, h = r - l + 2 * pad_x, b - t + 2 * pad_y
    bx = min(max(x - w / 2, 8 * SS), WIDTH * SS - w - 8 * SS)
    by = y + 28 * SS if anchor_below else y - 28 * SS - h
    by = min(max(by, 8 * SS), HEIGHT * SS - h - 8 * SS)
    fill, fg = (CLINIC, (255, 255, 255)) if dark else ((255, 255, 255), CLINIC)
    draw.rounded_rectangle((bx + 2 * SS, by + 3 * SS, bx + w + 2 * SS, by + h + 3 * SS), radius=h / 2, fill=(0, 0, 0, 40))
    draw.rounded_rectangle((bx, by, bx + w, by + h), radius=h / 2, fill=fill, outline=CLINIC, width=2 * SS)
    draw.text((bx + pad_x - l, by + pad_y - t), text, font=font, fill=fg)


def render(cfg) -> None:
    z = cfg.get('zoom', ZOOM)  # short routes from a nearby stop use a closer zoom
    coords, dist, dur = osrm_route(cfg['points'])
    pts = [world_px(lon, lat, z) for lon, lat in coords]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    if max(xs) - min(xs) > WIDTH - 160 or max(ys) - min(ys) > HEIGHT - 160:
        raise SystemExit(f"{cfg['id']}: route does not fit {WIDTH}x{HEIGHT} at zoom {z}")
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    img = base_map(cx, cy, z).convert('RGBA')

    ov = Image.new('RGBA', (WIDTH * SS, HEIGHT * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    to_px = lambda p: ((p[0] - cx + WIDTH / 2) * SS, (p[1] - cy + HEIGHT / 2) * SS)
    line = [to_px(p) for p in pts]
    d.line(line, fill=(255, 255, 255, 255), width=18 * SS, joint='curve')
    d.line(line, fill=ROUTE + (255,), width=10 * SS, joint='curve')
    for (x, y), w in ((line[0], 18), (line[-1], 18)):
        d.ellipse((x - w / 2 * SS, y - w / 2 * SS, x + w / 2 * SS, y + w / 2 * SS), fill=(255, 255, 255, 255))

    sx, sy = line[0]
    d.ellipse((sx - 14 * SS, sy - 14 * SS, sx + 14 * SS, sy + 14 * SS), fill=(255, 255, 255, 255), outline=ROUTE, width=6 * SS)
    ex, ey = line[-1]
    d.ellipse((ex - 20 * SS, ey - 20 * SS, ex + 20 * SS, ey + 20 * SS), fill=CLINIC + (255,), outline=(255, 255, 255, 255), width=4 * SS)
    d.ellipse((ex - 6 * SS, ey - 6 * SS, ex + 6 * SS, ey + 6 * SS), fill=(255, 255, 255, 255))

    font = ImageFont.truetype(FONT, 23 * SS)
    # Put each label on the side the line does not run to, so it never covers the route.
    def along(pts, x0, y0, dist=80 * SS):
        for x, y in pts:
            if math.hypot(x - x0, y - y0) >= dist:
                return y
        return pts[-1][1]
    label(d, (sx, sy), cfg['from_label'], font, anchor_below=along(line, sx, sy) < sy, dark=False)
    label(d, (ex, ey), cfg['to_label'], font, anchor_below=along(line[::-1], ex, ey) < ey, dark=True)

    ov = ov.resize((WIDTH, HEIGHT), Image.LANCZOS)
    img = Image.alpha_composite(img, ov).convert('RGB')
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{cfg['id']}.png"
    img.save(out, optimize=True)
    print(f"{out.relative_to(ROOT)}: {dist:.0f} m, OSRM {dur / 60:.1f} min")


if __name__ == '__main__':
    import sys
    only = set(sys.argv[1:])  # optional: route ids to render, e.g. nykoping-stadshuset
    for cfg in ROUTES:
        if not only or cfg['id'] in only:
            render(cfg)
