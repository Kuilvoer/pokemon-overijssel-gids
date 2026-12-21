#!/usr/bin/env python3
"""Sprites van NPC's (zoals ze in de wereld staan) uit de broncode naar public/sprites/npcs/.

Gebruik (vanuit ov-site, na extract-data.py):  python3 scripts/extract-npcs.py --tag hh-v3.0

Welke figuren nodig zijn, staat in public/data.json (extra.npcs). Het eerste beeld van elk vel kijkt naar voren.
"""
import argparse
import json
import re
import subprocess
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import hh_source as hs  # noqa: E402

PUB = HIER.parent / "public"
OBJ = "src/data/object_events/object_event_"


def nodig(data):
    x = data["extra"]["npcs"]
    return sorted({n["sprite"] for n in x["helpers"] + x["missies"] + x["gevers"] if not n["sprite"].startswith("species-")})


def bestanden(root):
    """{sprite: (png, breedte, hoogte)} via de drie tabellen van de game."""
    lees = lambda n: (root / f"{OBJ}{n}.h").read_text(encoding="utf-8")
    info, tabel = lees("graphics_info"), lees("pic_tables")
    png = dict(re.findall(r'(gObjectEventPic_\w+)\[\] = INCGFX_U(?:16|32)\("([^"]+\.png)"', lees("graphics")))
    uit = {}
    for gfx, naam in re.findall(r"\[OBJ_EVENT_GFX_(\w+)\]\s*=\s*&(gObjectEventGraphicsInfo_\w+)", lees("graphics_info_pointers")):
        m = re.search(rf"{naam} = \{{(.*?)\n\}};", info, re.S)
        if not m or ".images" not in m[1]:
            continue
        w, h = (int(re.search(rf"\.{k} = (\d+)", m[1])[1]) for k in ("width", "height"))
        pt = re.search(r"\.images = (\w+)", m[1])[1]
        pic = re.search(rf"\b{pt}\[\] = \{{.*?(gObjectEventPic_\w+)", tabel, re.S)
        if pic and pic[1] in png:
            uit[re.sub("[^a-z0-9]+", "-", gfx.lower())] = (png[pic[1]], w, h)
    return uit


def main():
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--tag", required=True)
    tag = p.parse_args().tag
    tabel = bestanden(hs.bereid_voor(tag))
    uit = PUB / "sprites" / "npcs"
    uit.mkdir(parents=True, exist_ok=True)
    maten = {}
    for s in nodig(json.loads((PUB / "data.json").read_text(encoding="utf-8"))):
        pad, w, h = tabel[s]
        ruw = subprocess.run(["git", "-C", str(hs.repo()), "show", f"{tag}:{pad}"], capture_output=True, check=True).stdout
        im = Image.open(BytesIO(ruw)).crop((0, 0, w, h))
        im = im.crop(im.point(lambda k: 255 if k else 0, "L").getbbox())     # lege rand weg: zo staat de figuur groot in beeld
        im.save(uit / f"{s}.png", optimize=True, transparency=0)
        maten[s] = [w, h]
    for oud in uit.glob("*.png"):
        if oud.stem not in maten:
            oud.unlink()
    print(f"{len(maten)} NPC-sprites → {uit}")


if __name__ == "__main__":
    main()
