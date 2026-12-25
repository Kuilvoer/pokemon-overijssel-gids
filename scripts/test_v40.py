"""Versie 4.0: TM-kraam, nieuwe plekken en versienummer komen goed uit de bron.

TAG: hh-v4.0, of een proefcommit via HH_GIDS_TAG40. Wordt overgeslagen zolang die niet bestaat.
"""
import json
import os
import shutil
import sys
import unittest
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
from test_v30 import _laad_extract  # noqa: E402
from test_v32 import _bestaat  # noqa: E402

TAG = os.environ.get("HH_GIDS_TAG40", "hh-v4.0")


@unittest.skipUnless(shutil.which("arm-none-eabi-cpp") and _bestaat(TAG), f"game-repo, arm-preprocessor of {TAG} ontbreekt")
class Versie40(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ex = _laad_extract()
        teksten = json.loads((HIER / "gids_teksten.json").read_text(encoding="utf-8"))
        g = ex.Gids(TAG, teksten)
        g.versie = "4.0"
        cls.d, cls.ex = g.bouw(), ex

    def test_schema_en_versie(self):
        self.assertEqual(self.ex.controleer(self.d), [])
        self.assertIn("versie 4.0", self.d["start"][1][0])

    def test_tm_kraam(self):
        kraam = {r[2].split(" – ")[1]: (r[0], r[3]) for r in self.d["shops"] if r[1] == "Zwolle – TM-kraam"}
        self.assertEqual(len(kraam), 15)
        self.assertEqual(kraam["Thief"][0], 4)
        self.assertEqual(kraam["Rock Slide"], (5, 6000))
        self.assertEqual(kraam["Scald"], (6, 8000))
        self.assertEqual(kraam["Stone Edge"], (7, 10000))

    def test_alle_helpers_en_missies(self):
        """Niemand valt stil weg als een script anders gaat heten."""
        vast = json.loads((HIER / "gids_teksten.json").read_text(encoding="utf-8"))["extra"]["npcs"]
        for lijst in ("helpers", "missies"):
            self.assertEqual({x["naam"] for x in self.d["extra"]["npcs"][lijst]}, {x["naam"] for x in vast[lijst]})

    def test_vogels_komen_terug(self):
        soort = {r[3]: r[2] for r in self.d["wild"] if r[2] in ("Eenmalig", "Terugkerend")}
        self.assertEqual({soort[v] for v in ("Zapdos", "Articuno", "Moltres")}, {"Terugkerend"})
        self.assertEqual({v for v, s in soort.items() if s == "Eenmalig"},        # kleine verrassingen onderweg
                         {"Ducklett", "Farfetch'd", "Chatot", "Cherubi", "Burmy", "Houndour", "Magmar", "Lampent"})

    def test_tms_hebben_een_vindplaats(self):
        self.assertIn("Zwolle – TM-kraam (te koop)", next(r for r in self.d["tms"] if r[1] == "Dark Pulse")[-1])
