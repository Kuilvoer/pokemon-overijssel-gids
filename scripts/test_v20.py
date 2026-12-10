"""Versie 2.0: nieuwe kaarten, terugkerende Pokémon, duogevechten, cafés, BP-winkel en Mega's komen goed uit de bron.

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

TAG = "hh-v2.0"


def _laad_extract():
    spec = importlib.util.spec_from_file_location("extract_data", HIER / "extract-data.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@unittest.skipUnless(hs.repo().exists() and shutil.which("arm-none-eabi-cpp"), "game-repo of arm-preprocessor ontbreekt")
class Versie20(unittest.TestCase):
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
        for naam, badge in {"Texel": 6, "Vlieland": 6, "Terschelling": 6, "Ameland": 6, "Schiermonnikoog": 9, "Bellingeweer": 7,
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
                              "Life Orb": "24 BP", "Verborgen ability": "32 BP"})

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

    def test_nieuwe_tms(self):
        nrs = {r[0] for r in self.d["tms"]}
        self.assertLessEqual({f"TM{i}" for i in range(51, 63)}, nrs)


if __name__ == "__main__":
    unittest.main()
