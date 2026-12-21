#!/usr/bin/env python3
"""Tekent de wereldkaart en alle losse buitenkaarten uit de game (echte tiles) naar public/kaart/.

Gebruik (vanuit ov-site):  python3 scripts/extract-kaart.py [--tag hh-v3.0]

De game-repo blijft onaangeroerd: een `git archive` van de tag gaat naar .cache/, met de eigen tekenaar
van de game (tools/render_map.py). Schrijft:
- wereld.webp    alle kaarten op hun plek, 4 px per tegel, doorzichtige achtergrond
- <naam>.webp    elke kaart los, 16 px per tegel
- kaart.json     maat van de wereld en per plek naam, bestand en positie in tegels
"""
import argparse
import importlib.util
import json
import re
import subprocess
import sys
import tarfile
import unicodedata
from io import BytesIO
from pathlib import Path

from PIL import Image

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import hh_source as hs  # noqa: E402

UIT = HIER.parent / "public" / "kaart"
PADEN = ["data/layouts", "data/tilesets", "src/data/tilesets", "src/graphics.c", "tools/render_map.py", "tools/kaartskelet.json"]
# Geen verbinding met het vasteland: in de game liggen ze ver buiten de kaart. Hier boven het vasteland, van west naar oost.
LOS = ["HH_Texel", "HH_Vlieland", "HH_Terschelling", "HH_Ameland", "HH_Engelsmanplaat", "HH_Schiermonnikoog"]
DECOR = {"HH_Waddenzee"}      # alleen voor de vaarscène
PX = 4
RAND = 6        # lege tegels tussen losse kaarten


def laad(naam, pad):
    spec = importlib.util.spec_from_file_location(naam, pad)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def bron(tag):
    doel = hs.CACHE / f"{tag}-kaart"
    if not (doel / "tools/render_map.py").exists():
        arch = subprocess.run(["git", "-C", str(hs.repo()), "archive", tag, *PADEN], capture_output=True, check=True).stdout
        doel.mkdir(parents=True, exist_ok=True)
        with tarfile.open(fileobj=BytesIO(arch)) as t:
            t.extractall(doel, filter="data")
    return doel


def slug(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def zet_losse(maps):
    """Posities van de losse kaarten: van west naar oost, elk zo laag mogelijk boven het vasteland eronder."""
    vast = [m for m in maps if m["name"] not in LOS]
    x = min(m["pos"][0] for m in vast)
    onder = min(m["pos"][1] for m in vast) - RAND
    for n in LOS:
        m = next(m for m in maps if m["name"] == n)
        daar = [v["pos"][1] for v in vast if v["pos"][0] < x + m["w"] + RAND and x < v["pos"][0] + v["w"] + RAND]
        m["pos"] = [x, min(daar, default=onder) - RAND - m["h"]]
        x += m["w"] + RAND


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--tag", default="hh-v3.0")
    a = p.parse_args()
    root = bron(a.tag)
    rm = laad("render_map", root / "tools/render_map.py")
    ex = laad("extract_data", HIER / "extract-data.py")
    namen = ex.Gids(a.tag, json.loads((HIER / "gids_teksten.json").read_text(encoding="utf-8"))).kaart
    maps = json.loads((root / "tools/kaartskelet.json").read_text(encoding="utf-8"))["maps"]
    maps = [m for m in maps if m["name"] not in DECOR]
    for m in maps:
        k = namen[m["name"]]
        lay, blocks = rm.load_layout(k["json"]["layout"])
        m.update(w=lay["width"], h=lay["height"], naam=k["naam"], im=rm.render(lay, blocks).convert("RGB"))
    zet_losse(maps)
    x0, y0 = min(m["pos"][0] for m in maps), min(m["pos"][1] for m in maps)
    W, H = max(m["pos"][0] + m["w"] for m in maps) - x0, max(m["pos"][1] + m["h"] for m in maps) - y0
    wereld = Image.new("RGBA", (W * PX, H * PX), (0, 0, 0, 0))
    UIT.mkdir(parents=True, exist_ok=True)
    plekken = []
    for m in maps:
        x, y = m["pos"][0] - x0, m["pos"][1] - y0
        wereld.paste(m["im"].resize((m["w"] * PX, m["h"] * PX), Image.LANCZOS), (x * PX, y * PX))
        f = slug(m["naam"]) + ".webp"
        m["im"].save(UIT / f, lossless=True, method=6)
        plekken.append({"naam": m["naam"], "bestand": f, "x": x, "y": y, "w": m["w"], "h": m["h"]})
    wereld.save(UIT / "wereld.webp", quality=88, method=6)
    plekken.sort(key=lambda p: (p["y"], p["x"]))
    (UIT / "kaart.json").write_text(json.dumps({"w": W, "h": H, "plekken": plekken}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(plekken)} kaarten, wereld {W}x{H} tegels → {UIT}")


if __name__ == "__main__":
    main()
