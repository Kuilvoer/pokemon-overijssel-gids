#!/usr/bin/env python3
"""Haal Pokémon- en gymleider-sprites uit de ROM (alleen lezen) naar public/sprites/.

Gebruik:
    python3 scripts/extract-sprites.py [--rom PAD] [--out public/sprites] [--sheet contact.png]
    npm run sprites    # daarna: manifest bijwerken

De ROM is een pokeemerald-expansion-hack (BPEE). Sprites zijn 'smol'-gecomprimeerd
(zie gba.py). De ROM zelf wordt nooit gekopieerd of weggeschreven.
"""
import argparse
import json
import os
import re
import struct
import sys
import unicodedata
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gba import decode_4bpp, lz77_decompress, parse_smol_header, read_palette, smol_decompress  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROM_BASE = 0x08000000

# --- tekst -------------------------------------------------------------------
CHARMAP = {**{chr(65 + i): 0xBB + i for i in range(26)}, **{chr(97 + i): 0xD5 + i for i in range(26)},
           **{str(i): 0xA1 + i for i in range(10)}, " ": 0x00, "é": 0x1B, "-": 0xAE, ".": 0xAD,
           "’": 0xB4, "'": 0xB4, "♂": 0xB5, "♀": 0xB6}
DECODE = {}
for ch, b in CHARMAP.items():
    DECODE.setdefault(b, ch)


def encode(s):
    return bytes(CHARMAP[c] for c in s)


def decode(b):
    out = []
    for c in b:
        if c == 0xFF:
            break
        out.append(DECODE.get(c, "?"))
    return "".join(out)


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9♂♀]", "", s)


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


# --- gymleiders uit data.json ------------------------------------------------
# Trainerklassen zoals in Emerald (constants/trainers.h).
ROLE_CLASS = {"leader": 0x20, "elite": 0x1F, "champion": 0x26}
# Verhaalfiguren en geheime trainers met een eigen plaatje: gidsnaam -> (naam in de ROM, trainerklasse).
FIGUREN = {"Lotte": ("LOTTE", 0x32), "Sem": ("SEM", 0x32), "Gerard": ("GERARD", 0x0A), "Niek": ("NIEK", 0x4B),
           "Big Zorin": ("BIG ZORIN", 0x07), "Kees": ("KEES", 0x31), "Tamara": ("TAMARA", 0x31),
           "Van Asfalt": ("VAN ASFALT", 0x35), "Team Beton": ("BETON", 0x09),
           "Bauke": ("BAUKE", 0x0A), "Jonkheer": ("JONKHEER", 0x1E)}
# Namen die in de ROM anders (korter) staan dan in de gids.
ALIASES = {"de burgemeester": "BURGVADER"}


def leaders_from_gyms(gyms):
    out = []
    for g in gyms:
        parts = [p.strip() for p in g["title"].split("·")]
        role = "champion" if parts[0].startswith("Champion") else "elite" if parts[0].startswith("Elite") else "leader"
        out.append((parts[1], role))
    return out


def rom_name_matches(rom_name, leader):
    alias = ALIASES.get(leader.lower())
    if alias:
        return rom_name == alias
    return norm(leader).startswith(norm(rom_name)) and len(norm(rom_name)) >= 3


# --- ROM-structuren ------------------------------------------------------------
class Rom:
    def __init__(self, path):
        with open(path, "rb") as f:  # alleen lezen
            self.b = f.read()
        if self.b[0xAC:0xB0] != b"BPEE":
            raise SystemExit(f"Onverwachte gamecode {self.b[0xAC:0xB0]!r}; verwacht BPEE (Emerald)")

    def u32(self, a):
        return struct.unpack_from("<I", self.b, a)[0]

    def ptr(self, v):
        return v - ROM_BASE if ROM_BASE <= v < ROM_BASE + len(self.b) else None

    def is_image(self, v, size=2048):
        a = self.ptr(v)
        if a is None:
            return False
        if self.b[a] == 0x10:
            return (self.b[a + 1] | self.b[a + 2] << 8 | self.b[a + 3] << 16) >= size
        h = parse_smol_header(self.b, a)
        return h.mode in (1, 2, 3, 4, 5, 6) and h.image_size * 4 >= size and h.lo_size and h.sym_size

    def image(self, v):
        a = self.ptr(v)
        return lz77_decompress(self.b, a) if self.b[a] == 0x10 else smol_decompress(self.b, a)

    def palette(self, v):
        # In pokeemerald-expansion staan paletten ongecomprimeerd (.gbapal, 32 bytes).
        # Niet op een 0x10-byte gokken: dat kan gewoon een kleurwaarde zijn.
        a = self.ptr(v)
        return read_palette(self.b[a:a + 32])


SPECIES_STRIDE_SEARCH = range(0x80, 0x200, 4)
NATDEX_OFF, FRONT_OFF, PAL_OFF = 16, 44, 52  # t.o.v. de naam in gSpeciesInfo


def find_species_table(rom):
    """Geeft (adres van naam van species 0, stride). Gecontroleerd op natDex-nummers."""
    bulba = rom.b.find(encode("Bulbasaur") + b"\xff")
    ivy = rom.b.find(encode("Ivysaur") + b"\xff")
    if bulba < 0 or ivy < 0:
        raise SystemExit("Speciesnamen niet gevonden")
    stride = ivy - bulba
    base = bulba - stride
    for i in (1, 2, 3, 25, 252):
        if struct.unpack_from("<H", rom.b, base + i * stride + NATDEX_OFF)[0] != i:
            raise SystemExit(f"natDex-controle mislukt bij species {i}; tabelindeling onbekend")
    if not rom.is_image(rom.u32(bulba + FRONT_OFF)):
        raise SystemExit("frontPic-veld wijst niet naar een afbeelding")
    return base, stride


def species_entries(rom, base, stride, limit=2000):
    for i in range(1, limit):
        a = base + i * stride
        if a + stride > len(rom.b):
            break
        name = decode(rom.b[a:a + 12])
        if not name or "?" in name:
            continue
        yield i, name, struct.unpack_from("<H", rom.b, a + NATDEX_OFF)[0], a


def find_trainer_pic_table(rom):
    """Zoek gTrainerPicInfo: veel verwezen basisadres met entries {frontPic*, backPic*}."""
    n = len(rom.b) // 4
    words = struct.unpack_from(f"<{n}I", rom.b)
    counts = Counter(w for w in words if ROM_BASE <= w < ROM_BASE + len(rom.b) and w % 4 == 0)
    for cand, _ in counts.most_common(400):
        b = rom.ptr(cand)
        if b is None or b + 8 * 160 > len(rom.b):
            continue
        good = 0
        for i in range(1, 160):
            fi = rom.ptr(rom.u32(b + i * 8))
            if fi is not None and rom.is_image(rom.u32(fi)) and rom.ptr(rom.u32(fi + 4)) is not None:
                good += 1
        if good >= 140:  # een paar entries mogen leeg zijn
            return b
    raise SystemExit("Tabel met trainersprites niet gevonden")


def find_trainer(rom, leader, role):
    """Zoek de trainer-entry: naam inline, pic-byte ervoor, trainerklasse 4 bytes daarvoor.
    Geeft (romnaam, pic) of None."""
    alias = ALIASES.get(leader.lower())
    first = alias or leader.split()[0].upper()
    pat = encode(first)
    hits = []
    i = rom.b.find(pat)
    while i != -1:
        name = decode(rom.b[i:i + 12])
        if rom.b[i - 5] == ROLE_CLASS[role] and rom.b[i + len(name)] == 0xFF \
                and rom_name_matches(name, leader):
            hits.append((len(norm(name)), name, rom.b[i - 1]))
        i = rom.b.find(pat, i + 1)
    if not hits:
        return None
    hits.sort(reverse=True)  # langste naamovereenkomst eerst
    return hits[0][1], hits[0][2]


def find_figuur(rom, naam, klasse):
    """Plaatje van een trainer met deze volledige naam en klasse. Komt hij vaker voor (Sem als partner heeft een
    standaardplaatje), dan wint het hoogste nummer: de eigen plaatjes staan achteraan in de tabel."""
    pat, pics = encode(naam) + b"\xff", set()
    i = rom.b.find(pat)
    while i != -1:
        if rom.b[i - 5] == klasse:
            pics.add(rom.b[i - 1])
        i = rom.b.find(pat, i + 1)
    return max(pics) if pics else None


def to_png(rom, img_ptr, pal_ptr):
    from PIL import Image
    raw = rom.image(img_ptr)[:2048]  # eerste frame van 64x64
    pal = rom.palette(pal_ptr)
    px = decode_4bpp(raw, 64, 64)
    im = Image.new("P", (64, 64))
    im.putpalette([c for rgb in pal for c in rgb])
    im.putdata([v for row in px for v in row])
    im.info["transparency"] = 0
    return im


def contact_sheet(items, path, cols=10, scale=2):
    from PIL import Image, ImageDraw
    cell = 64 * scale
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * (cell + 16)), "#f2f7f8")
    d = ImageDraw.Draw(sheet)
    for k, (label, im) in enumerate(items):
        x, y = (k % cols) * cell, (k // cols) * (cell + 16)
        rgba = im.convert("RGBA").resize((cell, cell), Image.NEAREST)
        sheet.paste(rgba, (x, y), rgba)
        d.text((x + 4, y + cell + 2), label[:20], fill="#0d2633")
    sheet.save(path)


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--rom", default=os.path.join(ROOT, "Pokemon Overijssel 2.0.gba"))
    ap.add_argument("--data", default=os.path.join(ROOT, "public", "data.json"))
    ap.add_argument("--out", default=os.path.join(ROOT, "public", "sprites"))
    ap.add_argument("--sheet", help="schrijf een contactsheet (PNG) van een steekproef + alle leiders")
    args = ap.parse_args()

    out_abs = os.path.abspath(args.out)
    if os.path.abspath(args.rom).startswith(out_abs):
        raise SystemExit("De ROM mag niet in de uitvoermap staan")
    rom = Rom(args.rom)
    data = json.load(open(args.data, encoding="utf-8"))
    os.makedirs(os.path.join(out_abs, "trainers"), exist_ok=True)

    # Pokémon
    base, stride = find_species_table(rom)
    by_natdex = {}
    for sid, name, natdex, addr in species_entries(rom, base, stride):
        by_natdex.setdefault(natdex, []).append((sid, name, addr))
    written, problems, sample = 0, [], []
    for row in data["dex"]:
        nr, name = row[0], row[1]
        cands = by_natdex.get(nr, [])
        match = next((c for c in cands if c[0] == nr and norm(c[1]) == norm(name)), None) \
            or next((c for c in cands if norm(c[1]) == norm(name)), None)
        if not match:
            problems.append(f"#{nr} {name}: geen species met dit nummer en deze naam "
                            f"(kandidaten: {[c[1] for c in cands][:3]})")
            continue
        sid, rom_name, addr = match
        if sid != nr:
            problems.append(f"#{nr} {name}: species-ID {sid} ≠ dexnummer (wel gekoppeld)")
        im = to_png(rom, rom.u32(addr + FRONT_OFF), rom.u32(addr + PAL_OFF))
        im.save(os.path.join(out_abs, f"{nr}.png"), optimize=True)
        written += 1
        if len(sample) < 30 and nr % 10 in (0, 3, 6) or name in ("Treecko", "Lillipup", "Timburr"):
            sample.append((f"#{nr} {name}", im))

    # Soorten uit teams en wilde Pokémon die niet in de Pokédex van de gids staan
    by_name = {}
    for natdex, cands in by_natdex.items():
        for sid, rom_name, addr in sorted(cands):
            by_name.setdefault(norm(rom_name), (natdex, sid, addr))
    dex_names = {norm(r[1]): r[0] for r in data["dex"]}
    names_manifest = {r[1]: f"{r[0]}.png" for r in data["dex"]}
    used = set()
    for g in data["gyms"]:
        used.update(r[0] for r in g["team"] + g.get("rematch", []) if isinstance(r[1], int))
    used.update(r[4] for r in data["trainers"] if r[4])
    used.update(r[3] for r in data["wild"] if r[3])
    used.update(t[0] for p in data["extra"].get("duo", {}).get("partners", []) for t in p["team"])
    extra = 0
    for name in sorted(used):
        if norm(name) in dex_names:
            continue
        hit = by_name.get(norm(name))
        if not hit:
            problems.append(f"{name} (team/wild): niet gevonden in de ROM")
            continue
        natdex, sid, addr = hit
        im = to_png(rom, rom.u32(addr + FRONT_OFF), rom.u32(addr + PAL_OFF))
        im.save(os.path.join(out_abs, f"{natdex}.png"), optimize=True)
        names_manifest[name] = f"{natdex}.png"
        extra += 1
    with open(os.path.join(out_abs, "names.json"), "w", encoding="utf-8") as f:
        json.dump(names_manifest, f, ensure_ascii=False)

    # Gymleiders, Elite Four, Champion
    table = find_trainer_pic_table(rom)
    leaders = []
    for leader, role in leaders_from_gyms(data["gyms"]):
        found = find_trainer(rom, leader, role)
        if found is None:
            problems.append(f"Trainer {leader} ({role}): niet gevonden in de ROM")
            continue
        rom_name, pic = found
        fi = rom.ptr(rom.u32(table + pic * 8))
        im = to_png(rom, rom.u32(fi), rom.u32(fi + 4))
        fname = f"{slug(leader)}.png"
        im.save(os.path.join(out_abs, "trainers", fname), optimize=True)
        leaders.append((leader, im))
    n_leiders = len(leaders)
    for figuur, (naam, klasse) in FIGUREN.items():
        pic = find_figuur(rom, naam, klasse)
        if pic is None:
            problems.append(f"Figuur {figuur}: niet gevonden in de ROM")
            continue
        fi = rom.ptr(rom.u32(table + pic * 8))
        im = to_png(rom, rom.u32(fi), rom.u32(fi + 4))
        im.save(os.path.join(out_abs, "trainers", f"{slug(figuur)}.png"), optimize=True)
        leaders.append((figuur, im))
    with open(os.path.join(out_abs, "trainers", "manifest.json"), "w", encoding="utf-8") as f:
        json.dump({name: f"{slug(name)}.png" for name, _ in leaders}, f, ensure_ascii=False)

    print(f"{written}/{len(data['dex'])} Pokédex-sprites + {extra} extra uit teams/wild, "
          f"{n_leiders}/{len(data['gyms'])} leiders, {len(leaders) - n_leiders}/{len(FIGUREN)} figuren → {out_abs}")
    for p in problems:
        print("  let op:", p)
    if args.sheet:
        contact_sheet(sample[:30] + [(n, im) for n, im in leaders], args.sheet)
        print("contactsheet:", args.sheet)


if __name__ == "__main__":
    main()
