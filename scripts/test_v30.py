"""Versie 3.0: nieuwe kaarten, dag en nacht, NPC's, terugkerende Pokémon, duogevechten, cafés, BP-winkel en Mega's komen goed uit de bron.

Wordt overgeslagen zonder game-repo of zonder arm-none-eabi-cpp.
"""
import importlib.util
import json
import re
import shutil
import sys
import unittest
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import hh_source as hs  # noqa: E402

TAG = "hh-v3.0"


def _laad_extract():
    spec = importlib.util.spec_from_file_location("extract_data", HIER / "extract-data.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@unittest.skipUnless(hs.repo().exists() and shutil.which("arm-none-eabi-cpp"), "game-repo of arm-preprocessor ontbreekt")
class Versie30(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ex = _laad_extract()
        cls.teksten = json.loads((HIER / "gids_teksten.json").read_text(encoding="utf-8"))
        cls.g = ex.Gids(TAG, cls.teksten)
        cls.d = cls.g.bouw()
        cls.ex = ex

    def trainer(self, tid):
        return [r for r in self.d["trainers"] if r[11] == tid]

    def test_schema(self):
        self.assertEqual(self.ex.controleer(self.d), [])

    def test_namen_zonder_voorvoegsel(self):
        for s in ("trainers", "wild", "items", "shops"):
            for r in self.d[s]:
                self.assertNotIn("HH", r[1], r)
                self.assertIsInstance(r[0], int, r)

    def test_nieuwe_kaarten(self):
        plek = {r[1]: r[0] for s in ("trainers", "wild") for r in self.d[s] if r[2] not in ("Eenmalig", "Terugkerend")}
        for naam, badge in {"Texel": 6, "Vlieland": 6, "Terschelling": 6, "Ameland": 6, "Schiermonnikoog": 9, "Bellingeweer": 2,
                            "Bellingeweer (na badge 7)": 7, "Dassenburcht (Route 1)": 1, "Bunker (Terschelling)": 6,
                            "Engelsmanplaat": 9, "Slenkgrot (Engelsmanplaat)": 9, "Victory Road 1 (Holterberg)": 8,
                            "Victory Road 2 (Holterberg)": 8,
                            "Zandgroeve": 8, "Ruïne (zandgroeve)": 8, "Peperbus (Zwolle)": 4, "Kasteel Rechteren (Route 9)": 3}.items():
            self.assertEqual(plek.get(naam), badge, naam)

    def test_terugkerende_pokemon(self):
        tabel = self.g.b.lees("src/data/hh_kaiju.h")
        soorten = {m.title() for m in re.findall(r"FLAG_HH_KAIJU_(\w+)_WEG", tabel)}
        rijen = {r[3]: r for r in self.d["wild"] if r[2] == "Terugkerend"}
        self.assertEqual(set(rijen), soorten)
        self.assertEqual(rijen["Aerodactyl"][:2] + rijen["Aerodactyl"][6:8], [3, "Dalfsen", 32, 32])
        self.assertEqual(rijen["Arcanine"][0], 8)          # na de badge van Raalte, niet ervoor
        for s in ("Lugia", "Raikou", "Entei"):
            self.assertEqual(rijen[s][0], 9, s)            # pas als Champion
        self.assertEqual({r[3] for r in self.d["wild"] if r[2] == "Eenmalig"}, {"Zapdos", "Articuno", "Moltres"})

    def test_bijzonder_heeft_bij_elke_soort_een_tekst(self):
        b = {x["naam"]: x for x in self.d["extra"]["bijzonder"]["lijst"]}
        self.assertEqual(set(b), {r[3] for r in self.d["wild"] if r[2] == "Terugkerend"})
        for x in b.values():
            self.assertTrue(x["plek"] and x["open"], x)
        self.assertEqual((b["Raikou"]["weer"], b["Entei"]["weer"], b["Lugia"]["weer"]), ("onweer", "stoppelbrand", None))

    def test_duogevechten(self):
        kees = self.trainer("TRAINER_SHELLY_WEATHER_INSTITUTE")
        self.assertEqual(len(kees), 3)                      # Multi Party: Half
        self.assertIn("Duogevecht met Lotte", kees[0][12])
        self.assertIn("Duogevecht met Sem", self.trainer("TRAINER_ARCHIE")[0][12])
        self.assertEqual(len(self.trainer("TRAINER_TABITHA_MOSSDEEP")), 3)
        self.assertEqual({p["naam"]: [m[0] for m in p["team"]] for p in self.d["extra"]["duo"]["partners"]},
                         {"Lotte": ["Quagsire", "Ludicolo", "Yanmega"], "Sem": ["Staraptor", "Luxray", "Lucario"]})

    def test_namen_zoals_in_het_spel(self):
        namen = {r[2] for r in self.d["trainers"]}
        self.assertFalse([n for n in namen if re.search("Magma|Rival |Frlg|Beton Beton", n)])
        self.assertLessEqual({"Team Beton", "Team Beton Henk", "Beton-admin Kees", "Baas Van Asfalt", "Rivaal Lotte"}, namen)

    def test_geslacht_bij_evolutie(self):
        evo = {r[1]: r[15] for r in self.d["dex"]}
        self.assertEqual(evo["Burmy"], "Wormadam: Lv. 20 (alleen vrouwtjes); Mothim: Lv. 20 (alleen mannetjes)")
        self.assertIn("Gallade: Dawn Stone (alleen mannetjes)", evo["Kirlia"])

    def test_cafeteams_niet_bij_trainers(self):
        ids = set(re.findall(r"=== (TRAINER_\w+) ===", self.g.b.lees("tools/trainers/cafe.party")))
        self.assertEqual(len(ids), 44)
        self.assertFalse(ids & {r[11] for r in self.d["trainers"]})

    def test_cafes_en_bpwinkel(self):
        c = self.d["extra"]["cafes"]
        self.assertEqual([x["plaats"] for x in c["lijst"]], ["Hoonhorst", "Zwolle", "Heino", "Raalte", "Ommen", "Texel"])
        self.assertEqual(c["bp"], [2, 2, 2, 3, 3, 3, 4, 4, 6])
        bp = {r[2]: r[3] for r in self.d["shops"] if r[1] == "Zwolle – BP-winkel"}
        self.assertEqual(bp, {"Destiny Knot": "16 BP", "Choice Band": "24 BP", "Choice Specs": "24 BP", "Choice Scarf": "24 BP",
                              "Life Orb": "24 BP", "Verborgen ability": "12 BP"})

    def test_mega(self):
        vondst = {r[2]: r[1] for r in self.d["items"] if r[4].startswith("Item ball") and r[2].endswith("ite") and r[2] != "Eviolite"}
        self.assertEqual(vondst, {"Ampharosite": "Vlieland", "Lopunnite": "Terschelling", "Sharpedonite": "Ameland",
                                  "Pidgeotite": "Schiermonnikoog", "Gyaradosite": "Bellingeweer", "Aerodactylite": "Lemelerberg"})
        winkel = [r for r in self.d["shops"] if r[1] == "Pokémon League – Mega-stenen"]
        self.assertGreater(len(winkel), 40)
        self.assertEqual({(r[0], r[3]) for r in winkel}, {(9, "gratis")})
        self.assertTrue(any(r[2] == "Mega Ring" and r[0] == 9 for r in self.d["items"]))

    def test_gerard_en_postgame(self):
        g = self.trainer("TRAINER_ISAAC_2")
        self.assertEqual(({r[5] for r in g}, g[0][0], g[0][1], len(g)), ({100}, 9, "Lemelerberg", 6))
        self.assertTrue(all(r[0] == 9 for r in self.d["items"] if r[4] == "Postgame-beloning"))
        self.assertIn([9, "Lemelerberg", "Shiny Charm"], [r[:3] for r in self.d["items"]])

    def test_zorin_geeft_ei(self):
        ei = [r for r in self.d["items"] if r[2] == "Spiritomb"]
        self.assertEqual([(r[1], r[3], r[4]) for r in ei], [("Zorinsgrot (Route 6)", 1, "Krijg je van iemand (ei)")])

    def test_route_klopt_met_de_caps(self):
        caps = self.g.caps()
        st = self.d["extra"]["route"]["stappen"]
        self.assertEqual(len(st), 16)
        for s in st:
            self.assertEqual(s["cap"], caps[s["badges"]] if s["badges"] < 9 else None, s["titel"])
        self.assertEqual([s["gym"] for s in st if "gym" in s], list(range(1, 9)))

    def test_verwijzingen_bestaan(self):
        """Elke Pokémon, plek en gym die de vaste teksten noemen, staat ook in de gegevens."""
        x = self.d["extra"]
        dex = {r[1] for r in self.d["dex"]}
        plekken = {r[1] for s in ("wild", "trainers", "items") for r in self.d[s]}
        for s in x["route"]["stappen"]:
            self.assertLessEqual(set(s.get("mons", [])), dex, s["titel"])
        for e in x["wadden"]["eilanden"]:
            self.assertIn(e["naam"], plekken)
        for l in x["geheim"]["lijst"]:
            self.assertIn(l["plek"], plekken)
        self.assertEqual(set(x["gymtips"]), {str(i) for i in range(1, 9)})

    def test_dag_en_nacht(self):
        """Elke graskaart met een nachttabel heeft twee lijsten die allebei op 100% uitkomen; grotten hebben er één."""
        som = {}
        for r in self.d["wild"]:
            if r[8] is not None:
                som[r[1], r[2]] = som.get((r[1], r[2]), 0) + r[8]
        self.assertFalse({k: v for k, v in som.items() if abs(v - 1) > 0.02})
        nacht = {k[0] for k in som if k[1] == "Gras ('s nachts)"}
        self.assertGreater(len(nacht), 30)
        self.assertLessEqual(nacht, {k[0] for k in som if k[1] == "Gras"})
        self.assertIn(("Dassenburcht (Route 1)", "Grot"), som)

    def test_aantal_soorten(self):
        self.assertEqual(len(self.d["dex"]), 595)            # telling uit de changelog van 3.0

    def test_huizen_hebben_een_plaatsnaam(self):
        self.assertFalse([r for s in ("items", "trainers") for r in self.d[s] if "_" in r[1]])

    def test_besbomen(self):
        b = [r for r in self.d["items"] if r[4].startswith("Besboom")]
        self.assertGreaterEqual(len(b), 36)                  # drie per route
        self.assertTrue(all(r[2].endswith("Berry") for r in b), b[:3])

    def test_schalende_gebieden(self):
        plek = {r[1] for r in self.d["trainers"] if "stijgt mee" in (r[12] or "")}
        self.assertLessEqual({"Vlieland", "Peperbus (Zwolle)", "Bellingeweer", "Lemelerberg"}, plek)
        self.assertNotIn("Texel", plek)

    def test_helpers(self):
        h = {x["naam"]: x for x in self.d["extra"]["npcs"]["helpers"]}
        self.assertLessEqual({"Jos Bovenmars", "Natuurcoach Nina", "Jan van de Kamp", "De movehulp", "Conservator Corry",
                              "VVV-medewerker", "Oud-meester Kees", "Oma Geesje"}, set(h))
        self.assertEqual(len(h["Jos Bovenmars"]["waar"]), 13)
        self.assertEqual(h["Conservator Corry"]["waar"], ["Heino"])
        self.assertTrue(all(x["waar"] and x["sprite"] for x in h.values()))
        vast = self.teksten["extra"]["npcs"]                 # niemand valt stil weg als een script anders gaat heten
        self.assertEqual(set(h), {x["naam"] for x in vast["helpers"]} - {"Marktkoopman"})      # die is er pas sinds 4.0

    def test_bedragen_van_helpers(self):
        """Prijzen in de vaste tekst staan ook echt in het script."""
        inc = self.g.b.lees("data/scripts/hh_coaches.inc")
        self.assertEqual(sorted({int(x) for x in re.findall(r"checkmoney (\d+)", inc)}), [3000, 5000, 10000, 15000])
        prijs = {x["naam"]: x["kost"] for x in self.d["extra"]["npcs"]["helpers"]}
        self.assertIn("₽3.000", prijs["Jan van de Kamp"])
        self.assertIn("₽5.000", prijs["Natuurcoach Nina"])
        self.assertIn("₽10.000", prijs["Conservator Corry"])
        self.assertIn("₽15.000", prijs["Conservator Corry"])

    def test_missies(self):
        """Elke missie van de VVV staat in de gids, met de beloning uit de bron."""
        inc = self.g.b.lees("data/scripts/hh_missies.inc")
        vlaggen = re.findall(r"goto_if_unset (FLAG_HH_\w+), HHVVV_Dop\d+\n\tgoto_if_set FLAG_HH_DOP", inc)
        m = self.d["extra"]["npcs"]["missies"]
        self.assertEqual([x["vlag"] for x in m], vlaggen)
        klus = {x["naam"]: x for x in m}
        items = {(r[1], r[2]) for r in self.d["items"]}
        for x in klus.values():
            for b in x["beloning"]:
                self.assertTrue(any(b == i for _, i in items), (x["naam"], b))

    def test_gevers(self):
        g = self.d["extra"]["npcs"]["gevers"]
        self.assertGreaterEqual(len(g), 65)
        self.assertTrue(all(x["plaats"] and x["krijg"] and x["sprite"] for x in g))
        self.assertIn(("Ankum", "Eevee"), {(x["plaats"], k["naam"]) for x in g for k in x["krijg"]})

    def test_nieuwe_tms(self):
        nrs = {r[0] for r in self.d["tms"]}
        self.assertLessEqual({f"TM{i}" for i in range(51, 63)}, nrs)


if __name__ == "__main__":
    unittest.main()
