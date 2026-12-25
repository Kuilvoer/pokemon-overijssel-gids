#!/usr/bin/env python3
"""Bouw public/data.json uit de broncode van Pokémon Overijssel (pokeemerald-expansion), per git-tag.

Gebruik (vanuit ov-site/):
    python3 scripts/extract-data.py --tag hh-v1.1 --out public/data.new.json
    python3 scripts/extract-data.py --tag hh-v1.0 --vergelijk public/data.json     # kalibratie tegen de oude gids
    python3 scripts/extract-data.py --tag hh-v1.1 --vergelijk public/data.json --rapport rapport.md

Alleen lezen in de game-repo (zie hh_source.py). Teksten die niet in de bron staan (startpagina-tips) komen uit
scripts/gids_teksten.json; de rest komt rechtstreeks uit de bron.
"""
import argparse
import ast
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hh_source as hs  # noqa: E402

SITE = hs.SITE
CAT = {"DAMAGE_CATEGORY_PHYSICAL": "Fysiek", "DAMAGE_CATEGORY_SPECIAL": "Speciaal", "DAMAGE_CATEGORY_STATUS": "Status"}
STAD_NAAM = {"ZwolleZuid": "Zwolle-Zuid", "LaagZuthem": "Laag Zuthem", "HH_DeKoele2": "De Koele 2", "HH_DeHorte": "De Horte",
             "HH_Vechtarm": "Oude Vechtarm", "HH_RechterenBos": "Berkenbos van Rechteren", "HH_Groevebodem": "Verdronken zandgroeve",
             "HH_Reddingszee": "Reddingszee (Ameland)"}
BIJZONDER = {  # binnenkaarten met een eigen naam
    "HH_Bouwloods": ("Bouwloods (Van Asfalt)", "Nieuwleusen"),
    "HH_Kantoor1": ("Kantoor Van Asfalt 1", "Zwolle"), "HH_Kantoor2": ("Kantoor Van Asfalt 2", "Zwolle"),
    "HH_Kantoor3": ("Kantoor Van Asfalt 3", "Zwolle"),
    "HH_Stuwdam": ("Stuwdam (Dalfsen)", "Dalfsen"),
    "HH_Zorinsgrot": ("Zorinsgrot (Route 6)", "HH_Route6"),
    "HH_Stroomhal": ("Stroomhal (Route 12)", "HH_Route12"),
    "HH_IJskelder": ("IJskelder (Route 6)", "HH_Route6"),
    "HH_Ruine": ("Ruïne (zandgroeve)", "HH_Zandgroeve"),
    "HH_Peperbus": ("Peperbus (Zwolle)", "Zwolle"),
    "HH_Rechteren": ("Kasteel Rechteren (Route 9)", "HH_Route9"),
    "HH_Bunker": ("Bunker (Terschelling)", "HH_Terschelling"),
    "HH_Slenkgrot": ("Slenkgrot (Engelsmanplaat)", "HH_Engelsmanplaat"),
    "HH_Dassenburcht": ("Dassenburcht (Route 1)", "HH_Route1"),
    "HH_Lemelertop": ("Lemelerberg – top", "Lemelerberg"),
    "HH_Brandaris": ("Brandaris (Terschelling)", "HH_Terschelling"), "HH_Vlietoren": ("Vuurtoren (Vlieland)", "HH_Vlieland"),
    "HH_Fakkert": ("Molen de Fakkert (Hoonhorst)", "Hoonhorst"),
    "HH_Holterberg1": ("Victory Road 1 (Holterberg)", "HH_Leagueweg"),
    "HH_Holterberg2": ("Victory Road 2 (Holterberg)", "HH_Leagueweg"),
    "HH_Holterberg3": ("Victory Road 3 (Holterberg)", "HH_Leagueweg"),
    "HH_Hanzekelder": ("Hanzekelders (Zwolle)", "Zwolle"), "HH_Boorgang": ("Boorgang (Zwolle)", "Zwolle"),
    "HH_Boorkamer": ("Boorkamer (Zwolle)", "Zwolle"),
    "HH_GroteKerk": ("Grote Kerk (Dalfsen)", "Dalfsen"), "HH_RoodeHert": ("Het Roode Hert (Ankum)", "Ankum"),
    "HH_Fietsenfabriek": ("Fietsenfabriek (Nieuwleusen)", "Nieuwleusen"),
    "HH_KinderboerderijStal": ("Kinderboerderij (Berkum)", "Berkum"), "HH_DeKlomp": ("De Klomp (Vilsteren)", "Vilsteren"),
    "HH_TinnenMuseum": ("Tinnen Figuren Museum (Ommen)", "Ommen"),
    "HH_Sportschool": ("Sportschool van Rody (De Koele 2)", "HH_DeKoele2"),
    "HH_Huis_HH_DeKoele21": ("De Koele 2 – huis", "HH_DeKoele2"),
    "HH_Groevekamer": ("Centrale onder de groeve", "HH_Groevebodem"),
}
GROTTEN = {"HH_Bunker", "HH_Slenkgrot", "HH_Dassenburcht", "HH_Holterberg1", "HH_Holterberg2", "HH_Hanzekelder", "HH_Boorgang"}   # wild op de vloer, niet in gras
LEAGUE = 9   # 'badges' voor alles wat pas na de eerste League-winst kan
# Kaarten die later opengaan dan hun wildniveau (tools/wild.py KAART_ZONE): de groeve pas na badge 8, het eiland als Champion
OPEN_NA = {"HH_DeKoele2": 0, "HH_Groevebodem": LEAGUE, "HH_Zandgroeve": 8, "HH_Schiermonnikoog": LEAGUE, "HH_Engelsmanplaat": LEAGUE,
           "HH_Reddingszee": 6}
LEAGUE_HAL = "EverGrandeCity_PokemonLeague_1F"
FASE = {"HH_FASE_ONWEER": "onweer", "HH_FASE_BRAND": "stoppelbrand"}
SOORT_BINNEN = {"Gym": "Gym", "Mart": "Poké Mart", "School": "School", "PokemonCenter_1F": "Pokécenter"}
LEAGUE_KAMERS = ["EverGrandeCity_SidneysRoom", "EverGrandeCity_PhoebesRoom", "EverGrandeCity_GlaciasRoom",
                 "EverGrandeCity_DrakesRoom", "EverGrandeCity_ChampionsRoom"]
LEAGUE_IDS = ["TRAINER_SIDNEY", "TRAINER_PHOEBE", "TRAINER_GLACIA", "TRAINER_DRAKE", "TRAINER_WALLACE"]
VIS = [("old_rod", "Oude hengel"), ("good_rod", "Goede hengel"), ("super_rod", "Superhengel")]


def _ast_const(bron, rel, naam):
    """Waarde van een top-level constante uit een Python-tool van de game (literal_eval, geen import)."""
    if not bron.bestaat(rel):
        return None
    for n in ast.parse(bron.lees(rel)).body:
        if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", None) == naam:
            try:
                return ast.literal_eval(n.value)
            except ValueError:
                return None
    return None


def _ast_gyms(bron):
    """GYMS uit tools/gyms.py: lijst dicts (alleen de letterlijke velden)."""
    for n in ast.parse(bron.lees("tools/gyms.py")).body:
        if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", None) == "GYMS":
            uit = []
            for d in n.value.elts:
                g = {}
                for kw in d.keywords:
                    try:
                        g[kw.arg] = ast.literal_eval(kw.value)
                    except ValueError:
                        pass
                uit.append(g)
            return uit
    raise SystemExit("GYMS niet gevonden in tools/gyms.py")


def _badge_naam(s):
    return "-".join(p.capitalize() for p in s.split("-"))


# Klassen die in trainers.party nog de Emerald-naam hebben; in het spel heten ze anders (gTrainerClasses)
KLASSE = {"Team Magma": "Team Beton", "Magma Admin": "Beton-admin", "Magma Leader": "Baas", "Rival": "Rivaal",
          "Biker Frlg": "Biker", "Swimmer M": "Swimmer", "Swimmer F": "Swimmer"}


def trainer_label(klasse, naam):
    """'Team Magma', 'BETON' -> 'Team Beton' (naamloze bouwvakkers heten niet twee keer Beton)."""
    k = KLASSE.get(klasse, klasse).removesuffix(" Frlg")
    naam = hs.titel(naam)
    return k if k.endswith(" " + naam) else f"{k} {naam}".strip()


def const_titel(c):
    """PARTNER_LOTTE -> Lotte"""
    return hs.const_naam(c)


def _leeg(v):
    return "—" if v in (0, None) else v


class Gids:
    def __init__(self, tag, teksten):
        self.tag = tag
        self.versie = None
        self.b = hs.Bron(tag)
        self.teksten = teksten
        self.soort = self.b.soorten()
        self.ls = self.b.leersets()
        self.mv = self.b.moves()
        self.ab = self.b.abilities()
        self.it = self.b.items()
        self.party = self.b.party()
        self.mv_naam = {v["name"]: k for k, v in self.mv.items()}
        self.soort_naam = {}
        for k, v in self.soort.items():
            self.soort_naam.setdefault(v["name"], k)
        t = self.b.lees("include/constants/pokedex.h")
        t = t[t.index("enum NationalDexOrder"):]
        self.dexnr = {n: i for i, n in enumerate(re.findall(r"^\s*NATIONAL_DEX_(\w+)", t, re.M))}
        self.gen15 = {n for n, i in self.dexnr.items() if 1 <= i <= 649}
        self.kaarten()
        self.gebruikt_moves, self.gebruikt_abil = set(), set()
        self.rapport = []
        self.duo = {}          # trainer -> partner (gevechten twee tegen twee)

    # --- namen --------------------------------------------------------------------------------------------------
    def soort_const(self, naam):
        if naam in self.soort_naam:
            return self.soort_naam[naam]
        c = "SPECIES_" + re.sub(r"[^A-Z0-9]+", "_", naam.upper().replace("'", "").replace(".", "")).strip("_")
        if c in self.soort:
            return c
        raise KeyError(f"onbekende soort: {naam}")

    def item_naam(self, c):
        it = self.it.get(c)
        if not it:
            return hs.const_naam(c)
        if c.startswith(("ITEM_TM_", "ITEM_HM_")):
            mv = "MOVE_" + c.split("_", 2)[2]
            if mv in self.mv:
                return f"{it['name']} – {self.mv[mv]['name']}"
        return it["name"]

    def types(self, c):
        t = [hs.const_naam(x) for x in self.soort[c]["types"]]
        return t[0], (t[1] if len(t) > 1 and t[1] != t[0] else None)

    def move_rij(self, c):
        m = self.mv[c]
        return [m["name"], hs.const_naam(m["type"]), CAT.get(m["cat"], m["cat"]), _leeg(m["power"]), _leeg(m["acc"]), m["pp"]]

    # --- kaarten ------------------------------------------------------------------------------------------------
    def kaarten(self):
        """self.kaart[map-map] = dict(id, naam, badge, soort, ouder) voor alle eigen kaarten + League-kamers."""
        groepen = self.b.json("data/maps/map_groups.json")
        tr = groepen["gMapGroup_TownsAndRoutes"]
        buiten = tr[tr.index("Hoonhorst"):]
        binnen = groepen.get("gMapGroup_IndoorHoonhorst", []) + groepen.get("gMapGroup_HoonhorstLegendes", []) \
            + groepen.get("gMapGroup_HoonhorstRoutehuizen", [])
        secs = {s["id"]: s.get("name", "") for s in self.b.json("src/data/region_map/region_map_sections.json")["map_sections"]}
        zone = _ast_const(self.b, "tools/wild.py", "KAART_ZONE")
        self.kaart, self.id_map = {}, {}
        for n in buiten + binnen + LEAGUE_KAMERS:
            if not self.b.bestaat(f"data/maps/{n}/map.json"):
                continue
            m = self.b.json(f"data/maps/{n}/map.json")
            self.id_map[m["id"]] = n
            self.kaart[n] = {"id": m["id"], "json": m, "sec": secs.get(m["region_map_section"], "")}
        for n in buiten:
            if n not in self.kaart:
                continue
            if n == "HH_Waddenzee":      # alleen decor van de vaarscène
                del self.kaart[n]
                continue
            k = self.kaart[n]
            r = re.match(r"HH_Route(\d+)$", n)
            if r:
                k["naam"] = f"Route {r.group(1)} ({hs.titel(k['sec'])})"
            elif n == "HH_Leagueweg":
                k["naam"] = "Leagueweg"
            else:
                k["naam"] = STAD_NAAM.get(n, re.sub("^HH_", "", n))
            k["badge"] = OPEN_NA.get(n, zone.get(k["id"]))
            k["soort"] = "buiten"
        for n in binnen:
            if n not in self.kaart:
                continue
            k = self.kaart[n]
            if n in BIJZONDER:
                k["naam"], ouder = BIJZONDER[n]
            else:
                h = re.match(r"HH_Huis_(\w+?)(\d)$", n)
                if h and h.group(1) not in self.kaart:      # Zwolle10: huis 10 in Zwolle
                    h = re.match(r"HH_Huis_(\w+?)(\d\d)$", n) or h
                if h:
                    ouder, k["naam"] = h.group(1), None
                else:
                    ouder, rest = n.split("_", 1)
                    k["naam"] = f"{STAD_NAAM.get(ouder, ouder)} – {SOORT_BINNEN.get(rest, rest)}"
                    k["soort"] = rest
            k["ouder"] = ouder
            if k.get("naam") is None:
                k["naam"] = f"{self.kaart[ouder]['naam']} – huis" if ouder in self.kaart else n
            k["badge"] = self.kaart[ouder]["badge"] if ouder in self.kaart else zone.get(self.kaart[n]["id"])
            k.setdefault("soort", "binnen")
        for n in LEAGUE_KAMERS:
            if n in self.kaart:
                self.kaart[n].update(naam="Pokémon League", badge=8, soort="league")

    def scripts(self, n):
        p = f"data/maps/{n}/scripts.inc"
        return self.b.lees(p) if self.b.bestaat(p) else ""

    def hh_inc(self):
        """[(bestand, tekst)] van data/scripts/hh_*.inc"""
        d = self.b.root / "data/scripts"
        return [(p.name, p.read_text(encoding="utf-8")) for p in sorted(d.glob("hh_*.inc"))]

    def label_kaart(self, label):
        """Eerste eigen kaart die een globaal label gebruikt (in scripts.inc of map.json)."""
        for n, k in self.kaart.items():
            if re.search(r"\b" + re.escape(label) + r"\b", self.scripts(n)) or label in json.dumps(k["json"]):
                return n
        return None

    def inc_stukken(self, tekst):
        """-> [(globaal label, regel)] voor elke regel in een .inc."""
        uit, label = [], None
        for r in tekst.splitlines():
            m = re.match(r"^(\w+)::", r)
            if m:
                label = m.group(1)
            uit.append((label, r))
        return uit

    # --- trainers -----------------------------------------------------------------------------------------------
    def team_rij(self, mon):
        c = self.soort_const(mon["species"])
        moves = mon["moves"] or self.standaard_moves(c, mon["level"])
        for m in moves:
            if m in self.mv_naam:
                self.gebruikt_moves.add(self.mv_naam[m])
        if mon["ability"]:
            self.gebruikt_abil.add(mon["ability"])
        t1, t2 = self.types(c)
        return c, t1, t2, moves

    def standaard_moves(self, c, lvl):
        """Zonder moves in de party: de laatste 4 level-up moves tot en met het level (zoals de game)."""
        uit = []
        for l, m in self.ls.get(self.soort[c]["learnset"], []):
            if l <= lvl and self.mv[m]["name"] not in uit:
                uit.append(self.mv[m]["name"])
        return uit[-4:]

    def spreiding(self, mon):
        delen = []
        if mon["ivs"]:
            v = set(mon["ivs"].values())
            delen.append(f"IV {v.pop()}" if len(v) == 1 and len(mon["ivs"]) == 6 else
                         "IV " + " / ".join(f"{n} {s}" for s, n in mon["ivs"].items()))
        if mon["evs"]:
            delen.append("EV " + " / ".join(f"{n} {s}" for s, n in mon["evs"].items()))
        return " · ".join(delen) or None

    def starters(self):
        """Namen van de drie starters in kiesvolgorde (VAR_STARTER_MON 0, 1, 2)."""
        cs = re.findall(r"#define (?:GRASS|FIRE|WATER)_STARTER .*?:\s*(SPECIES_\w+)\s*\)", self.b.lees("src/starter_choose.c"))
        return [self.soort[c]["name"] for c in cs]

    def trainer_battles(self):
        """-> [(kaart, TRAINER_X, bron, startervariant|None)] in scriptvolgorde, voor eigen kaarten en hh_*.inc."""
        uit = []
        bronnen = [(n, None, self.scripts(n)) for n in self.kaart] + [(None, naam, t) for naam, t in self.hh_inc()]
        for n, naam, tekst in bronnen:
            variant = {lab: int(v) for v, lab in re.findall(r"goto_if_eq VAR_STARTER_MON, (\d), (\w+)", tekst)}
            for label, r in self.inc_stukken(tekst):
                duo = re.search(r"multi_2_vs_2 (TRAINER_\w+), \w+, (TRAINER_\w+), \w+, (PARTNER_\w+)", r)
                m = re.search(r"trainerbattle_\w+ (TRAINER_\w+)", r)
                if not m and not duo:
                    continue
                kaart = n if n else (self.label_kaart(label) if label else None)
                if duo:
                    for t in duo.groups()[:2]:
                        self.duo[t] = duo.group(3)
                        uit.append((kaart, t, naam, None))
                else:
                    uit.append((kaart, m.group(1), naam, variant.get(label)))
        return uit

    def schaalt(self):
        """Kaarten waar trainers meegroeien met de level cap van de speler (src/hh_schalen.c)."""
        rel = "src/hh_schalen.c"
        return set(re.findall(r"MAP_NUM\((\w+)\)", self.b.lees(rel))) if self.b.bestaat(rel) else set()

    def trainers(self, gym_ids):
        # Verhaal = rivaal en de kopstukken van Team Beton; gewone Betonwerkers tellen als normale trainers.
        verhaal = {t for t, p in hs.parse_party(self.b.lees("tools/trainers/verhaal.party")).items()
                   if p["name"] != "BETON"} if self.b.bestaat("tools/trainers/verhaal.party") else set()
        for rel in ("tools/trainers/geheim.party", "tools/trainers/gerard.party"):
            if self.b.bestaat(rel):
                verhaal |= {t for t, p in hs.parse_party(self.b.lees(rel)).items() if p["name"] in ("LOTTE", "GERARD")}
        starters = self.starters()
        rijen, gezien, schaalt = [], set(), self.schaalt()
        for n, t, naam, variant in self.trainer_battles():
            if naam in ("hh_postgame.inc", "hh_jos.inc", "hh_cafe.inc"):
                continue     # rematches staan bij Gyms, Jos' trainingsteams op Start, cafégasten op Extra's
            if n is None or t in gym_ids or t in gezien or t not in self.party:
                continue
            gezien.add(t)
            k, p = self.kaart[n], self.party[t]
            soort = "Gym" if k.get("soort") == "Gym" else "Verhaal" if t in verhaal else "Normaal"
            label = trainer_label(p["class"], p["name"])
            noten = []
            if variant is not None and variant < len(starters):
                noten.append(f"Als je {starters[variant]} koos")
            if p["double"]:
                noten.append("Dubbelgevecht")
            if t in self.duo:
                noten.append(f"Duogevecht met {const_titel(self.duo[t])}")
            if k["id"] in schaalt:
                noten.append("Level stijgt mee met je cap")
            badge = LEAGUE if min(m["level"] for m in p["mons"]) == 100 else k["badge"]      # slotbaas
            for mon in p["mons"][:3] if t in self.duo and p["half"] else p["mons"]:
                c, t1, t2, moves = self.team_rij(mon)
                rijen.append([badge, k["naam"], label, soort, self.soort[c]["name"], mon["level"], t1, t2,
                              mon["item"], mon["ability"], ", ".join(moves), t, " · ".join(noten) or None])
        rijen.sort(key=lambda r: (r[0], r[1]))
        return rijen

    # --- gyms ---------------------------------------------------------------------------------------------------
    def mon_rij(self, mon):
        c, t1, t2, moves = self.team_rij(mon)
        moves = (moves + [None] * 4)[:4]
        return [self.soort[c]["name"], mon["level"], t1, t2, mon["item"], mon["ability"] or "—",
                mon["nature"] or "—", *moves, self.spreiding(mon)]

    def gym_team(self, tid):
        return [self.mon_rij(mon) for mon in self.party[tid]["mons"]]

    def caps(self):
        t = self.b.lees("src/caps.c")
        return [int(x) for x in re.findall(r"\{FLAG_\w+,\s*(\d+)\}", t)]

    def gym_beloning(self, n):
        """-> (van de leider, [(item/mon, soort)]) uit het gymscript."""
        t = self.scripts(n)
        leider, keuze = None, []
        na_badge = False
        for r in t.splitlines():
            if "setflag FLAG_BADGE" in r:
                na_badge = True
            m = re.search(r"giveitem (ITEM_\w+)", r)
            if m:
                if na_badge and leider is None:
                    leider = m.group(1)
                else:
                    keuze.append(("item", m.group(1)))
            m = re.search(r"givemon (SPECIES_\w+), (\d+)", r)
            if m:
                keuze.append(("mon", m.group(1), int(m.group(2))))
        return leider, keuze

    def gyms(self):
        gyms = _ast_gyms(self.b)
        volgorde = json.loads(self.b.lees("tools/blokkades.json"))["gyms"]
        caps = self.caps()
        e4 = _ast_const(self.b, "tools/postgame.py", "E4") or {}
        lv = _ast_const(self.b, "tools/postgame.py", "GYM_LV")
        uit, ids = [], set()
        for g in gyms:
            k = g["k"]
            stad_n = self.id_map[volgorde[k - 1]]
            stad = self.kaart[stad_n]["naam"]
            ids.add(g["leider"])
            leider_item, keuze = self.gym_beloning(f"{stad_n}_Gym")
            items = [self.item_naam(x[1]) for x in keuze if x[0] == "item" and not x[1].startswith(("ITEM_TM_", "ITEM_HM_"))]
            tms = [self.item_naam(x[1]) for x in keuze if x[0] == "item" and x[1].startswith(("ITEM_TM_", "ITEM_HM_"))]
            mons = [f"{self.soort[x[1]]['name']} (Lv. {x[2]})" for x in keuze if x[0] == "mon"]
            tekst = f"{self.item_naam(leider_item)}  +  kies er één:  " + "  ·  ".join(items + mons + tms)
            e = {"title": f"Gym {k} · {hs.titel(g['naam'])} · {stad}",
                 "sub": f"{g['type']} · {_badge_naam(g['badge'])} · cap {caps[k - 1]} → {caps[k]}",
                 "team": self.gym_team(g["leider"]) + [["Na de badge", tekst] + [None] * 9]}
            rid = re.sub(r"_1$", "_2", g["leider"])
            if lv and rid in self.party and rid != g["leider"]:
                e["rematch"] = self.gym_team(rid)
                e["rematchSub"] = f"Rematch na de Champion · Lv {min(lv)}-{max(lv)} · zo vaak je wilt"
                ids.add(rid)
            uit.append(e)
        ronde2 = {v[0]: (v[1], v[2]) for v in e4.values()}
        for i, tid in enumerate(LEAGUE_IDS):
            p = self.party[tid]
            ids.add(tid)
            titel = f"Elite Four {i + 1} · {hs.titel(p['name'])}" if i < 4 else f"Champion · {hs.titel(p['name'])}"
            e = {"title": titel, "sub": f"Leagueweg · level cap {caps[-1]}", "team": self.gym_team(tid)}
            if tid in ronde2 and ronde2[tid][0] in self.party:
                e["rematch"] = self.gym_team(ronde2[tid][0])
                lvs = ronde2[tid][1]
                e["rematchSub"] = f"Ronde 2 na de Champion · Lv {min(lvs)}-{max(lvs)}"
                ids.add(ronde2[tid][0])
            uit.append(e)
        return uit, ids

    def kaiju(self):
        """{SPECIES_X: {badge, weer}}: vaste Pokémon die de volgende dag terugkomen (src/data/hh_kaiju.h, )."""
        rel = "src/data/hh_kaiju.h"
        if not self.b.bestaat(rel):
            return {}
        uit = {}
        for open_, soort, fase in re.findall(r"\{(FLAG_\w+), FLAG_\w+, FLAG_\w+, FLAG_HH_KAIJU_(\w+)_WEG, (\w+)\}", self.b.lees(rel)):
            m = re.match(r"FLAG_BADGE0(\d)_GET", open_)
            uit["SPECIES_" + soort] = {"badge": int(m.group(1)) if m else LEAGUE if open_ == "FLAG_IS_CHAMPION" else None,
                                       "weer": FASE.get(fase)}
        return uit

    def vroege_tabellen(self):
        """{MAP_X: badges} voor kaarten die eerst een makkelijke tabel hebben (VROEG in tools/wild.py)."""
        for n in ast.parse(self.b.lees("tools/wild.py")).body:
            if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", None) == "VROEG":
                return {ast.literal_eval(k): ast.literal_eval(v.elts[0]) for k, v in zip(n.value.keys, n.value.values)}
        return {}

    # --- wild ---------------------------------------------------------------------------------------------------
    def wild(self):
        d = self.b.json("src/data/wild_encounters.json")["wild_encounter_groups"][0]
        velden = {f["type"]: f for f in d["fields"]}
        rijen = []
        vroeg = self.vroege_tabellen()
        for e in d["encounters"]:
            n = self.id_map.get(e["map"])
            if n is None:
                continue
            k, plek, badge = self.kaart[n], self.kaart[n]["naam"], self.kaart[n]["badge"]
            label = e.get("base_label", "")
            if vroeg.get(k["id"]) is not None:          # twee tabellen: eerst de vroege, later een sterkere
                if "_Vroeg" in label:
                    badge = vroeg[k["id"]]
                else:
                    plek = f"{plek} (na badge {badge})"
            gras = "Gras ('s nachts)" if label.endswith("_Night") else "Grot" if n in GROTTEN else "Gras"
            for soort, methode in (("land_mons", gras), ("water_mons", "Surfen"), ("fishing_mons", None)):
                if soort not in e:
                    continue
                kans = velden[soort]["encounter_rates"]
                mons = e[soort]["mons"]
                if methode:
                    groepen = [(methode, list(range(len(mons))))]
                else:
                    groepen = [(naam, velden[soort]["groups"][g]) for g, naam in VIS]
                for naam, slots in groepen:
                    totaal = sum(kans[i] for i in slots)
                    for i in slots:
                        if i >= len(mons):     # 2.0: acht vislijsten missen het tiende vak (1% bij de Superhengel)
                            self.rapport.append(f"- {k['naam']}: {naam} mist vak {i + 1} in de bron")
                            continue
                        m = mons[i]
                        c = m["species"]
                        t1, t2 = self.types(c)
                        rijen.append([badge, plek, naam, self.soort[c]["name"], t1, t2,
                                      m["min_level"], m["max_level"], round(kans[i] / totaal, 4)])
        # eenmalige gevechten (legendarische Pokémon)
        kaiju = self.kaiju()
        for n, k in self.kaart.items():
            for label, r in self.inc_stukken(self.scripts(n)):
                m = re.search(r"setwildbattle (SPECIES_\w+), (\d+)", r)
                if not m or "_Klus" in (label or ""):     # Wooper en Krabby in een klusje: staat bij de missies
                    continue
                c, lv = m.group(1), int(m.group(2))
                t1, t2 = self.types(c)
                terug = kaiju.get(c) if "_EventScript_Kaiju" in (label or "") else None
                rijen.append([terug["badge"] if terug and terug["badge"] is not None else k["badge"], k["naam"],
                              "Terugkerend" if terug or "_VANDAAG" in self.scripts(n) else "Eenmalig", self.soort[c]["name"], t1, t2, lv, lv, None])
        for naam, tekst in self.hh_inc():
            for label, r in self.inc_stukken(tekst):
                m = re.search(r"setwildbattle (SPECIES_\w+), (\d+)", r)
                n = self.label_kaart(label) if m and label else None
                if n:
                    k = self.kaart[n]
                    c = m.group(1)
                    t1, t2 = self.types(c)
                    rijen.append([k["badge"], k["naam"], "Eenmalig", self.soort[c]["name"], t1, t2,
                                  int(m.group(2)), int(m.group(2)), None])
        rijen.sort(key=lambda r: (r[0], r[1]))
        return rijen

    # --- items + gifts ------------------------------------------------------------------------------------------
    def items(self):
        rijen = []

        def item(k, c, n, hoe):
            rijen.append([k["badge"], k["naam"], self.item_naam(c), n, hoe, self.it.get(c, {}).get("desc")])

        def mon(k, c, lv, hoe):
            rijen.append([k["badge"], k["naam"], self.soort[c]["name"], lv, hoe, None])

        bessen = {}
        if self.b.bestaat("data/scripts/hh_bessen.inc"):
            bessen = dict(re.findall(r"setberrytree (\w+), BERRY_ID_(\w+)", self.b.lees("data/scripts/hh_bessen.inc")))
        for n, k in self.kaart.items():
            if k.get("soort") == "league":
                for c in re.findall(r"giveitem (ITEM_\w+)", self.scripts(n)):
                    item({**k, "badge": LEAGUE}, c, 1, "Postgame-beloning")
                continue
            for o in k["json"].get("object_events", []):
                if o.get("script") == "Common_EventScript_FindItem":
                    item(k, o["trainer_sight_or_berry_tree_id"], 1, f"Item ball (x {o['x']}, y {o['y']})")
                boom = bessen.get(o.get("trainer_sight_or_berry_tree_id")) if o["graphics_id"] == "OBJ_EVENT_GFX_BERRY_TREE" else None
                if boom:
                    item(k, f"ITEM_{boom}_BERRY", 1, f"Besboom (x {o['x']}, y {o['y']})")
            for b in k["json"].get("bg_events", []):
                if b.get("type") == "hidden_item":
                    item(k, b["item"], int(b.get("quantity", 1) or 1), f"Verstopt (x {b['x']}, y {b['y']})")
            if k.get("soort") == "Gym":
                leider, keuze = self.gym_beloning(n)
                if leider:
                    item(k, leider, 1, "Van de gymleider bij de badge")
                hoe = f"Gymbeloning (kies 1 van {len(keuze)})"
                for x in keuze:
                    if x[0] == "item":
                        item(k, x[1], 1, hoe)
                    else:
                        mon(k, x[1], x[2], hoe)
                continue
            t = self.scripts(n)
            for label, r in self.inc_stukken(t):
                m = re.search(r"giveitem (ITEM_\w+)(?:, (\d+))?", r)
                if m:
                    slot = "_EventScript_Gerard" in (label or "")
                    item({**k, "badge": LEAGUE} if slot else k, m.group(1), int(m.group(2) or 1),
                         "Postgame-beloning" if slot else "Krijg je van iemand")
            for c in re.findall(r"giveegg (SPECIES_\w+)", t):
                mon(k, c, 1, "Krijg je van iemand (ei)")
            for c, lv in re.findall(r"givemon (SPECIES_\w+), (\d+)", t):
                mon(k, c, int(lv), "Krijg je van iemand")
        for naam, tekst in self.hh_inc():
            if naam == "hh_missies.inc":       # de VVV in elk Pokécenter: één dop per missie, goud als alles af is
                vvv = {"badge": 0, "naam": "Elk Pokécenter (VVV)"}
                item(vvv, "ITEM_BOTTLE_CAP", len(re.findall(r"giveitem ITEM_BOTTLE_CAP", tekst)), "Missiebeloning")
                item(vvv, "ITEM_GOLD_BOTTLE_CAP", 1, "Missiebeloning (alle missies)")
                continue
            for label, r in self.inc_stukken(tekst):
                m = re.search(r"giveitem (ITEM_\w+)(?:, (\d+))?", r) or re.search(r"givemon (SPECIES_\w+), (\d+)", r)
                if not m or not label:
                    continue
                n = self.label_kaart(label)
                if n is None:
                    self.rapport.append(f"- Geen kaart gevonden voor `{label}` ({naam}): {r.strip()}")
                    continue
                k = self.kaart[n]
                hoe = "Postgame-beloning" if naam == "hh_postgame.inc" else "Krijg je van iemand"
                if naam == "hh_postgame.inc":
                    k = {**k, "badge": LEAGUE}
                if m.group(1).startswith("ITEM_"):
                    item(k, m.group(1), int(m.group(2) or 1), hoe)
                else:
                    mon(k, m.group(1), int(m.group(2)), hoe)
        uniek, gezien = [], set()
        for r in rijen:
            s = tuple(r[:5])
            if s not in gezien:
                gezien.add(s)
                uniek.append(r)
        uniek.sort(key=lambda r: (r[0], r[1]))
        return uniek

    # --- winkels ------------------------------------------------------------------------------------------------
    def shops(self):
        rijen = []
        for n, k in self.kaart.items():
            if k.get("soort") != "Mart":
                continue
            for lijst in re.findall(r"^\w+_Pokemart:\n((?:\s*\.2byte ITEM_\w+\n)+)", self.scripts(n), re.M):
                for c in re.findall(r"ITEM_\w+", lijst):
                    it = self.it[c]
                    rijen.append([k["badge"], f"{STAD_NAAM.get(n.split('_')[0], n.split('_')[0])} – Poké Mart",
                                  self.item_naam(c), it["price"], it["desc"]])
        # winkel in de League-hal; voor kampioenen ook alle Mega-stenen (prijs 0 in de bron)
        hal = self.b.lees(f"data/maps/{LEAGUE_HAL}/scripts.inc")
        for label, naam, badge in ((f"{LEAGUE_HAL}_Pokemart", "Pokémon League – winkel", 8),
                                   (f"{LEAGUE_HAL}_Megastenen", "Pokémon League – Mega-stenen", LEAGUE)):
            m = re.search(rf"^{label}:\n((?:\s*\.2byte ITEM_\w+\n)+)", hal, re.M)
            for c in re.findall(r"ITEM_\w+", m.group(1) if m else ""):
                it = self.it[c]
                rijen.append([badge, naam, self.item_naam(c), it["price"] or "gratis", it["desc"]])
        # BP-winkel: prijs en item per keuze uit het script
        zwolle = self.scripts("Zwolle")
        for prijs, c in re.findall(r"setvar VAR_0x8008, (\d+)\n\s*setvar VAR_0x8009, (ITEM_\w+)", zwolle):
            rijen.append([self.kaart["Zwolle"]["badge"], "Zwolle – BP-winkel", self.item_naam(c), f"{prijs} BP", self.it[c]["desc"]])
        m = re.search(r'VERBORGEN ABILITY \((\d+) BP\)', zwolle)
        if m:
            rijen.append([self.kaart["Zwolle"]["badge"], "Zwolle – BP-winkel", "Verborgen ability", f"{m.group(1)} BP",
                          "Geeft een Pokémon uit je team zijn verborgen ability."])
        # TM-kraam (v4.0): per aantal badges een lijst; elke TM telt vanaf de eerste lijst waar hij in staat
        gezien = set()
        for badge, lijst in re.findall(r"^Zwolle_EventScript_TMKraam_Lijst(\d):\n((?:\s*\.2byte ITEM_\w+\n)+)", zwolle, re.M):
            for c in re.findall(r"ITEM_\w+", lijst):
                if c not in gezien:
                    gezien.add(c)
                    it = self.it[c]
                    rijen.append([int(badge), "Zwolle – TM-kraam", self.item_naam(c), it["price"], it["desc"]])
        rijen.sort(key=lambda r: (r[0], r[1]))
        return rijen

    # --- Pokédex ------------------------------------------------------------------------------------------------
    @staticmethod
    def _geslacht(conds):
        g = conds["IF_GENDER"].strip()              # na de preprocessor: MON_MALE = 0x00, MON_FEMALE = 0xFE
        return "alleen " + ("mannetjes" if g in ("MON_MALE", "0x00", "0") else "vrouwtjes")

    def evo_tekst(self, methode, param, cond):
        conds = dict(cond)
        if "IF_IN_MAP" in conds or "IF_IN_MAPSEC" in conds:
            return None
        if methode == "EVO_ITEM":
            return self.item_naam(param) + (f" ({self._geslacht(conds)})" if "IF_GENDER" in conds else "")
        if methode == "EVO_TRADE":
            if "IF_HOLD_ITEM" in conds:
                return f"ruilen (met {self.item_naam(conds['IF_HOLD_ITEM'].strip())})"
            if "IF_TRADE_PARTNER_SPECIES" in conds:
                return "ruilen (trade partner species)"
            return "ruilen"
        if methode == "EVO_LEVEL":
            n = hs.c_eval(param) or 0
            extra = []
            if "IF_MIN_FRIENDSHIP" in conds:
                extra.append("hoge vriendschap")
            if conds.get("IF_NOT_TIME", "").strip() == "TIME_NIGHT":
                extra.append("overdag")
            if conds.get("IF_TIME", "").strip() == "TIME_NIGHT":
                extra.append("'s nachts")
            if conds.get("IF_TIME", "").strip() == "TIME_DAY":
                extra.append("overdag")
            if "IF_KNOWS_MOVE" in conds:
                extra.append(f"kent {self.mv[conds['IF_KNOWS_MOVE'].strip()]['name']}")
            if "IF_KNOWS_MOVE_TYPE" in conds:
                extra.append(f"kent een {hs.const_naam(conds['IF_KNOWS_MOVE_TYPE'].strip())}-move")
            if "IF_GENDER" in conds:
                extra.append(self._geslacht(conds))
            if "IF_HOLD_ITEM" in conds:
                extra.append(f"met {self.item_naam(conds['IF_HOLD_ITEM'].strip())}")
            for k in conds:
                if k not in ("IF_MIN_FRIENDSHIP", "IF_NOT_TIME", "IF_TIME", "IF_KNOWS_MOVE", "IF_KNOWS_MOVE_TYPE",
                             "IF_GENDER", "IF_HOLD_ITEM"):
                    extra.append(k[3:].lower().replace("_", " "))
            if n and not extra:
                return f"Lv. {n}"
            if n:
                return f"Lv. {n} ({', '.join(extra)})"
            return f"level up ({', '.join(extra)})"
        return methode[4:].lower().replace("_", " ")

    def dex_basis(self):
        """{dexnaam: soortconst} — de eerste soort per National Dex-nummer (de basisvorm)."""
        uit = {}
        for c, s in self.soort.items():
            if s["dex"] in self.gen15:
                uit.setdefault(s["dex"], c)
        return uit

    def dex(self, wild, items, gyms):
        basis = self.dex_basis()
        naar_dex = {c: s["dex"] for c, s in self.soort.items() if s["dex"] in self.gen15}
        evo = defaultdict(lambda: defaultdict(list))
        basisvormen = set(basis.values())
        for c, s in self.soort.items():
            if c not in basisvormen:          # regionale vormen (Voltorb van Hisui...) niet meetellen
                continue
            for methode, param, doel, cond in s["evolutions"]:
                if doel in basisvormen and naar_dex[doel] != naar_dex[c]:
                    t = self.evo_tekst(methode, param, cond)
                    if t:
                        evo[naar_dex[c]][naar_dex[doel]].append(t)
        bron = defaultdict(set)
        naam_dex = {self.soort[c]["name"]: d for d, c in basis.items()}
        for r in wild:
            d = naam_dex.get(r[3])
            if d:
                bron[d].add(f"{r[2]}: {r[1]}" if r[2] in ("Eenmalig", "Terugkerend") else r[1])
        for r in items:
            d = naam_dex.get(r[2])
            if d:
                if r[4].startswith("Gymbeloning"):
                    bron[d].add(f"Gymbeloning: {r[1]}")
                elif r[4] == "Postgame-beloning":
                    bron[d].add(f"Postgame: {r[1]}")
                else:
                    bron[d].add(f"Cadeau: {r[1]}")
        for c in re.findall(r"#define (?:GRASS|FIRE|WATER)_STARTER .*?:\s*(SPECIES_\w+)\s*\)", self.b.lees("src/starter_choose.c")):
            bron[self.soort[c]["dex"]].add("Starter (Hoonhorst – School)")
        kan = set(bron)
        todo = list(kan)
        while todo:
            d = todo.pop()
            for doel in evo.get(d, {}):
                if doel not in kan:
                    kan.add(doel)
                    todo.append(doel)
        voor = {}
        for d, doelen in evo.items():
            for doel, t in doelen.items():
                voor.setdefault(doel, (d, t))
        rijen = []
        for d in sorted(kan, key=lambda x: self.dexnr[x]):
            c = basis[d]
            s = self.soort[c]
            t1, t2 = self.types(c)
            ab = [self.ab[a]["name"] if a != "ABILITY_NONE" and a in self.ab else "—" for a in (s["abilities"] + ["ABILITY_NONE"] * 3)[:3]]
            for a in ab:
                if a != "—":
                    self.gebruikt_abil.add(a)
            evo_t = "; ".join(f"{self.soort[basis[doel]]['name']}: {' of '.join(dict.fromkeys(t))}"
                              for doel, t in evo.get(d, {}).items()) or "—"
            if d in voor:
                vd, vt = voor[d]
                pre = f"{self.soort[basis[vd]]['name']} ({' of '.join(dict.fromkeys(vt))})"
            else:
                pre = "—"
            waar = ", ".join(sorted(bron[d])) if bron.get(d) else "door evolutie"
            rijen.append([self.dexnr[d], s["name"], t1, t2, *s["stats"], sum(s["stats"]), *ab, pre, evo_t, waar])
        return rijen

    def learn(self, dex):
        basis = self.dex_basis()
        naam_c = {self.soort[c]["name"]: c for c in basis.values()}
        rijen = []
        for r in dex:
            c = naam_c[r[1]]
            for l, m in self.ls.get(self.soort[c]["learnset"], []):
                self.gebruikt_moves.add(m)
                rijen.append([r[1], l, *self.move_rij(m)])
        return rijen

    def tms(self, items, shops):
        waar = defaultdict(list)
        for r in items:
            if re.match(r"^(TM|HM)\d+ – ", r[2]):
                soort = {"Van de gymleider bij de badge": "gymleider", }.get(
                    r[4], "gymbeloning" if r[4].startswith("Gymbeloning") else "verstopt" if r[4].startswith("Verstopt") else "item ball" if r[4].startswith("Item ball")
                    else "postgame" if r[4] == "Postgame-beloning" else "cadeau")
                waar[r[2]].append(f"{r[1]} ({soort})")
        for r in shops:
            if re.match(r"^(TM|HM)\d+ – ", r[2]):
                waar[r[2]].append(f"{r[1]} (te koop)")
        rijen = []
        for naam in sorted(waar, key=lambda x: (x[:2] != "HM", x)):
            nr, mv = naam.split(" – ", 1)
            c = self.mv_naam[mv]
            self.gebruikt_moves.add(c)
            rijen.append([nr, *self.move_rij(c), "; ".join(dict.fromkeys(waar[naam]))])
        return rijen

    def moves(self):
        rijen = [[*self.move_rij(c)[:1], *self.move_rij(c)[1:], self.mv[c]["desc"]]
                 for c in self.gebruikt_moves if c in self.mv]
        return sorted(rijen, key=lambda r: r[0])

    def abil(self):
        naam = {v["name"]: v["desc"] for v in self.ab.values()}
        return sorted([[a, naam.get(a, "")] for a in self.gebruikt_abil if a in naam], key=lambda r: r[0])

    # --- alles --------------------------------------------------------------------------------------------------
    def bouw(self):
        gyms, gym_ids = self.gyms()
        trainers = self.trainers(gym_ids)
        wild = self.wild()
        items = self.items()
        shops = self.shops()
        dex = self.dex(wild, items, gyms)
        learn = self.learn(dex)
        tms = self.tms(items, shops)
        extra = self.extra(wild)           # vóór moves/abil: de teams van je partners tellen mee
        zwak = self.zwak()                 # vóór abil: de ZWAK+-abilities (Feline Prowess...) tellen mee
        return {"gyms": gyms, "trainers": trainers, "wild": wild, "items": items, "shops": shops, "dex": dex,
                "learn": learn, "tms": tms, "moves": self.moves(), "abil": self.abil(),
                "start": self.start(gyms, dex), "extra": extra, "zwak": zwak}

    def zwak(self):
        """Startoptie ZWAK+: {naam: [HP, Atk, Def, SpA, SpD, Spe, type1, type2|None, ability1, ability2, verborgen]}.
        Vanaf v3.2 de Radical Red-tabel (src/data/hh_zwak.h, tools/zwak_rr.py); daarvoor +10 op elke stat (sZwakkeSoorten)."""
        uit = {}
        if self.b.bestaat("src/data/hh_zwak.h"):
            rx = r"\{(SPECIES_\w+), \{([\d, ]+)\}, \{(TYPE_\w+), (TYPE_\w+)\}, \{(ABILITY_\w+), (ABILITY_\w+), (ABILITY_\w+)\}\}"
            for c, st, t1, t2, *ab in re.findall(rx, self.b.lees("src/data/hh_zwak.h")):
                hp, atk, df, spe, spa, spd = map(int, st.split(","))
                ab = [self.ab[a]["name"] if a != "ABILITY_NONE" and a in self.ab else "—" for a in ab]
                self.gebruikt_abil.update(a for a in ab if a != "—")
                t1, t2 = hs.const_naam(t1), hs.const_naam(t2)
                uit.setdefault(self.soort[c]["name"], [hp, atk, df, spa, spd, spe, t1, t2 if t2 != t1 else None, *ab])
            return uit
        m = re.search(r"sZwakkeSoorten\[\] =\s*\{(.*?)\};", self.b.lees("src/hh_opties.c"), re.S) if self.b.bestaat("src/hh_opties.c") else None
        for c in re.findall(r"SPECIES_\w+", m.group(1) if m else ""):
            s = self.soort[c]
            t1, t2 = self.types(c)
            ab = [self.ab[a]["name"] if a != "ABILITY_NONE" and a in self.ab else "—" for a in (s["abilities"] + ["ABILITY_NONE"] * 3)[:3]]
            uit[s["name"]] = [min(255, v + 10) for v in s["stats"]] + [t1, t2, *ab]
        return uit

    def extra(self, wild):
        """Vaste teksten (gids_teksten.json) aangevuld met wat de bron weet: weer, cafés, partners."""
        x = json.loads(json.dumps(self.teksten.get("extra", {})))
        kaiju = {self.soort[c]["name"]: v for c, v in self.kaiju().items()}
        if "bijzonder" in x:
            x["bijzonder"]["lijst"] = [{**t, "weer": kaiju[t["naam"]]["weer"]} for t in x["bijzonder"]["lijst"] if t["naam"] in kaiju]
        cafes = _ast_const(self.b, "tools/cafe.py", "CAFES") if self.b.bestaat("tools/cafe.py") else None
        if cafes:
            inc = self.b.lees("data/scripts/hh_cafe.inc")
            bp = [int(re.search(rf"_T{b}_0:\n.*?VAR_0x8004, (\d+)", inc, re.S).group(1)) for b in range(1, 10)]
            x.setdefault("cafes", {}).update(
                lijst=[{"naam": hs.titel(naam), "plaats": self.kaart[m]["naam"], "badge": self.kaart[m]["badge"]}
                       for m, _, naam in cafes], bp=bp)
        if "npcs" in x:
            x["npcs"] = self.npcs(x["npcs"])
        pad = "src/data/battle_partners.party"
        if self.duo and self.b.bestaat(pad):
            teams = hs.parse_party(self.b.lees(pad).replace("=== PARTNER_", "=== TRAINER_"))
            x.setdefault("duo", {})["partners"] = [
                {"naam": const_titel(p), "tegen": [t for t, q in self.duo.items() if q == p],
                 "team": [self.mon_rij(m) for m in teams[p.replace("PARTNER_", "TRAINER_")]["mons"]]}
                for p in sorted(set(self.duo.values()))]
        return x

    # --- NPC's --------------------------------------------------------------------------------------------------
    def mensen(self):
        """[(kaart, object)] voor alle figuren op eigen kaarten."""
        return [(n, o) for n, k in self.kaart.items() for o in k["json"].get("object_events", []) if o.get("script", "0") not in ("0", "0x0")]

    @staticmethod
    def sprite(o):
        return re.sub("[^a-z0-9]+", "-", o["graphics_id"].replace("OBJ_EVENT_GFX_", "").lower()).strip("-")

    def plaats(self, n):
        """Buitenkaart waar een (binnen)kaart bij hoort."""
        o = self.kaart[n].get("ouder")
        return self.kaart[o]["naam"] if o in self.kaart else self.kaart[n]["naam"]

    def eerste_zin(self, tekst, label):
        """-> (naam of None, eerste zinnen) van wat iemand zegt als je hem aanspreekt."""
        m = re.search(rf"^{label}:+\n(.*?)(?=^\S*_?end\b|\Z)", tekst, re.M | re.S)
        for lab in re.findall(r"(?:msgbox|message) (\w+)", m.group(1) if m else ""):
            s = re.search(rf"^{lab}:+\n((?:\s*\.string \".*\"\n?)+)", tekst, re.M)
            if s:
                z = re.sub(r"\\[nlp]", " ", "".join(re.findall(r'"(.*)"', s.group(1)))).replace("$", "").strip()
                z = re.sub(r"\s+", " ", re.sub(r"\{\w+\}", "…", z)).replace("POKéMON", "Pokémon")
                wie = re.match(r"([A-ZÉË][A-ZÉË' -]+): (.*)", z)
                naam, z = (wie.group(1).title() if "-" in wie.group(1) else wie.group(1).capitalize(), wie.group(2)) if wie else (None, z)
                zinnen = re.findall(r"[^.!?]+[.!?]+", z) or [z]
                z0 = "".join(zinnen[:2]).strip()
                return naam, re.sub(r"\b[A-ZÉ]{3,}(?: [A-ZÉ]{3,})*\b", lambda w: w.group(0).title(), z0[:1].upper() + z0[1:])
        return None, None

    def npcs(self, x):
        """Helpers en missies (vaste tekst, plek en sprite uit de bron) en iedereen die je iets geeft."""
        mensen = self.mensen()
        bij = defaultdict(list)
        for n, o in mensen:
            bij[o["script"]].append((n, o))
        genoemd = set()
        for h in x["helpers"] + x["missies"]:
            scripts = h.pop("scripts")
            genoemd.update(scripts)
            wie = [w for s in scripts for w in bij.get(s, [])]
            if not wie:                        # oudere tag: deze NPC bestond nog niet
                self.rapport.append(f"- NPC niet gevonden in de bron: {h['naam']} ({scripts})")
                continue
            h["waar"] = list(dict.fromkeys(self.plaats(n) for n, _ in wie))
            h["sprite"] = self.sprite(wie[0][1])
            h["badge"] = max(h.get("badge", 0), min(self.kaart[n]["badge"] for n, _ in wie))
        for lijst in ("helpers", "missies"):
            x[lijst] = [h for h in x[lijst] if "sprite" in h]
        gevers = []
        for script, wie in bij.items():
            n, o = wie[0]
            if script in genoemd or self.kaart[n].get("soort") in ("Gym", "league") or re.search("Baas|Gerard|Koffer|Item", script):
                continue
            tekst = self.scripts(n)
            krijg = []
            for label, r in self.inc_stukken(re.sub(r"^(\w+):(?!:)", r"\1::", tekst, flags=re.M)):
                if label and (label == script or label.startswith(script + "_")):
                    m = re.search(r"giveitem (ITEM_\w+)(?:, (\d+))?", r)
                    if m:
                        krijg.append({"naam": self.item_naam(m.group(1)), "aantal": int(m.group(2) or 1)})
                    m = re.search(r"giveegg (SPECIES_\w+)|givemon (SPECIES_\w+), (\d+)", r)
                    if m:
                        krijg.append({"naam": self.soort[m.group(1) or m.group(2)]["name"], "lv": int(m.group(3) or 1)})
            if krijg:
                naam, zin = self.eerste_zin(tekst, script)
                k = self.kaart[n]
                gevers.append({"plaats": self.plaats(n), "binnen": k["soort"] != "buiten", "badge": k["badge"], "naam": naam,
                               "zegt": zin, "sprite": self.sprite(o), "krijg": krijg})
        x["gevers"] = sorted(gevers, key=lambda g: (g["badge"], g["plaats"], g["binnen"]))
        return x

    def jos(self):
        """Jos' trainingsteams uit de bron: [stat, team] met tot badge 3 een lichter team."""
        if not self.b.bestaat("data/scripts/hh_jos.inc"):
            return self.teksten["jos"]
        inc, uit = self.b.lees("data/scripts/hh_jos.inc"), []
        team = lambda t: ", ".join(dict.fromkeys(self.soort[self.soort_const(m["species"])]["name"] for m in self.party[t]["mons"]))
        for i, stat in enumerate(("HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed")):
            laat = re.search(rf"^Jos_Gevecht{i}:.*?trainerbattle_no_intro (TRAINER_\w+)", inc, re.M | re.S)
            vroeg = re.search(rf"^Jos_Vroeg{i}:.*?trainerbattle_no_intro (TRAINER_\w+)", inc, re.M | re.S)
            if not laat or laat.group(1) not in self.party:
                return self.teksten["jos"]
            uit.append([stat, team(laat.group(1)) + (f". Tot badge 3: {team(vroeg.group(1))}" if vroeg else "")])
        return uit

    def start(self, gyms, dex):
        t = self.teksten
        versie = self.versie or re.sub(r"^hh-v", "", self.tag)
        rijen = [["Pokémon Overijssel Version"], [f"Complete gids · versie {versie} · een game van Rody Damman"],
                 ["Inhoud"], *t["inhoud"], ["Gymvolgorde en level caps"], ["Gym", "Stad", "Leider", "Type", "Badge", "Level cap"]]
        caps = self.caps()
        for i, g in enumerate(gyms[:8]):
            p, s = g["title"].split(" · "), g["sub"].split(" · ")
            rijen.append([p[0], p[2], p[1], s[0], s[1], caps[i]])
        rijen.append(["League", "Leagueweg", f"Elite Four + Champion {gyms[-1]['title'].split(' · ')[1]}", "—", "—", caps[-1]])
        rijen += [[t["capuitleg"].replace("{cap}", str(caps[-1]))], ["Handig om te weten"], *t["tips"],
                  ["Jos Bovenmars: trainingsteams"], *self.jos(), [t["bron"].replace("{versie}", versie)]]
        return rijen


# --- vergelijken ------------------------------------------------------------------------------------------------

def sleutel(sectie, r):
    """Vaste sleutel per rij: welke rij in de oude gids hoort bij welke rij in de nieuwe."""
    if sectie == "gyms":
        return r["title"].split(" · ")[0]
    k = {"trainers": lambda r: (r[1], r[2], r[4], r[5]), "wild": lambda r: (r[1], r[2], r[3], r[6], r[7]),
         "items": lambda r: (r[1], r[2], r[4]), "shops": lambda r: (r[1], r[2]), "dex": lambda r: r[1],
         "learn": lambda r: (r[0], r[1], r[2]), "tms": lambda r: r[0], "moves": lambda r: r[0], "abil": lambda r: r[0],
         "start": lambda r: tuple(r[:1])}[sectie]
    return k(r)


def vergelijk(oud, nieuw, max_voorbeelden=12):
    """-> markdown-rapport per sectie: aantallen, nieuw, weg, gewijzigd (op sleutel)."""
    regels = []
    for s in nieuw:
        if s == "extra":       # vaste teksten, geen rijen
            continue
        o, n = oud.get(s, []), nieuw[s]
        mo = Counter(json.dumps(sleutel(s, r), ensure_ascii=False) for r in o)
        mn = Counter(json.dumps(sleutel(s, r), ensure_ascii=False) for r in n)
        ro = {json.dumps(sleutel(s, r), ensure_ascii=False): r for r in o}
        rn = {json.dumps(sleutel(s, r), ensure_ascii=False): r for r in n}
        weg, bij = list((mo - mn).elements()), list((mn - mo).elements())
        anders = [k for k in ro.keys() & rn.keys() if ro[k] != rn[k]]
        gelijk = sum(1 for k in ro.keys() & rn.keys() if ro[k] == rn[k])
        regels.append(f"## {s}: {len(o)} → {len(n)} rijen  (gelijk {gelijk}, gewijzigd {len(anders)}, nieuw {len(bij)}, weg {len(weg)})")
        for kop, lijst, fn in (("Nieuw", bij, lambda k: rn[k]), ("Weg", weg, lambda k: ro[k]),
                               ("Gewijzigd", anders, None)):
            if not lijst:
                continue
            regels.append(f"**{kop}** ({len(lijst)}):")
            for k in sorted(lijst)[:max_voorbeelden]:
                if fn:
                    regels.append(f"- `{json.dumps(fn(k), ensure_ascii=False)[:220]}`")
                else:
                    a, b = ro[k], rn[k]
                    if isinstance(a, dict):
                        dif = {x: (a.get(x), b.get(x)) for x in set(a) | set(b) if a.get(x) != b.get(x)}
                        regels.append(f"- {k}: velden {sorted(dif)}")
                    else:
                        dif = [(i, a[i] if i < len(a) else None, b[i] if i < len(b) else None)
                               for i in range(max(len(a), len(b))) if (a[i] if i < len(a) else None) != (b[i] if i < len(b) else None)]
                        regels.append(f"- {k}: " + "; ".join(f"[{i}] {x!r} → {y!r}" for i, x, y in dif)[:300])
            if len(lijst) > max_voorbeelden:
                regels.append(f"- … en {len(lijst) - max_voorbeelden} meer")
        regels.append("")
    return "\n".join(regels)


def controleer(d):
    """Schemacheck: kolomaantallen en verplichte velden, zodat de site niet stil breekt."""
    kol = {"trainers": 13, "wild": 9, "items": 6, "shops": 5, "dex": 17, "learn": 8, "tms": 8, "moves": 7, "abil": 2}
    fouten = []
    for s, n in kol.items():
        for i, r in enumerate(d[s]):
            if len(r) != n:
                fouten.append(f"{s}[{i}] heeft {len(r)} kolommen (verwacht {n}): {r}")
            elif r[0] in (None, "") and s not in ("items",):
                fouten.append(f"{s}[{i}] mist het eerste veld: {r}")
    for g in d["gyms"]:
        for r in g["team"] + g.get("rematch", []):
            if len(r) not in (11, 12):
                fouten.append(f"gym {g['title']}: rij met {len(r)} kolommen")
    return fouten


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tag", required=True)
    ap.add_argument("--out")
    ap.add_argument("--vergelijk")
    ap.add_argument("--rapport")
    ap.add_argument("--versie", help="versienummer voor de gids als --tag geen hh-vX is (bijv. een proefcommit)")
    a = ap.parse_args()
    teksten = json.loads((SITE / "scripts/gids_teksten.json").read_text(encoding="utf-8"))
    g = Gids(a.tag, teksten)
    g.versie = a.versie
    d = g.bouw()
    fouten = controleer(d)
    for f in fouten[:30]:
        print("SCHEMA:", f)
    print(" ".join(f"{s}={len(v)}" for s, v in d.items()))
    if a.out:
        Path(a.out).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print("geschreven:", a.out)
    if a.vergelijk:
        oud = json.loads(Path(a.vergelijk).read_text(encoding="utf-8"))
        r = vergelijk(oud, d)
        if g.rapport:
            r += "\n## Opmerkingen\n" + "\n".join(g.rapport)
        if a.rapport:
            Path(a.rapport).write_text(r, encoding="utf-8")
            print("rapport:", a.rapport)
        else:
            print(r)
    sys.exit(1 if fouten else 0)


if __name__ == "__main__":
    main()
