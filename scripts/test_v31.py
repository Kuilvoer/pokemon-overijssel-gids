"""Versie 3.1: de levels na de speeltest en het versienummer komen goed uit de bron (tag hh-v3.1).

Wordt overgeslagen zonder game-repo of zonder arm-none-eabi-cpp.
"""
import json
import shutil
import sys
import unittest
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import hh_source as hs  # noqa: E402
from test_v30 import _laad_extract  # noqa: E402

TAG = "hh-v3.1"


@unittest.skipUnless(hs.repo().exists() and shutil.which("arm-none-eabi-cpp"), "game-repo of arm-preprocessor ontbreekt")
class Versie31(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ex = _laad_extract()
        teksten = json.loads((HIER / "gids_teksten.json").read_text(encoding="utf-8"))
        cls.d = ex.Gids(TAG, teksten).bouw()
        cls.ex = ex

    def levels(self, tid):
        return [r[5] for r in self.d["trainers"] if r[11] == tid]

    def test_schema_en_versie(self):
        self.assertEqual(self.ex.controleer(self.d), [])
        self.assertIn("versie 3.1", self.d["start"][1][0])

    def test_levels(self):
        self.assertEqual(max(self.levels("TRAINER_GRUNT_SEAFLOOR_CAVERN_1")), 17)       # Sem, Route 1
        self.assertEqual(max(self.levels("TRAINER_GRUNT_RUSTURF_TUNNEL")), 23)          # Sem, Dalfsen
        self.assertEqual(max(self.levels("TRAINER_MATT")), 36)                          # Sem, Zwolle-Zuid
        self.assertEqual(max(self.levels("TRAINER_SHELLY_WEATHER_INSTITUTE")), 46)      # Kees, Texel (duo: 3 Pokémon)
        self.assertEqual(max(self.levels("TRAINER_ARCHIE")), 60)                        # finale (duo: 3 Pokémon)
        self.assertEqual(self.levels("TRAINER_EDWIN_2"), [50] * 6)                      # Big Zorin
        self.assertEqual(max(self.levels("TRAINER_OWEN")), 62)                          # Victory Road
        self.assertEqual(min(self.levels("TRAINER_EDGAR")), 58)
        self.assertEqual(self.levels("TRAINER_KALEB"), [5])                             # Moezenbelt begint bij lv 5

    def test_zwak_plus(self):
        """v3.1: de 33 soorten van ZWAK+ (sZwakkeSoorten) met +10 op elke stat, als namen die in de Pokédex staan."""
        z = self.d["zwak"]
        self.assertEqual(len(z), 33)
        self.assertIn("Farfetch'd", z)
        delcatty = next(r for r in self.d["dex"] if r[1] == "Delcatty")
        self.assertEqual(z["Delcatty"][:6], [v + 10 for v in delcatty[4:10]])
        self.assertEqual(z["Delcatty"][6:], [delcatty[2], delcatty[3], *delcatty[11:14]])
        dex = {r[1] for r in self.d["dex"]}
        self.assertEqual([n for n in z if n not in dex], [])

    def test_data_json_is_v3(self):
        d = json.loads((HIER.parent / "public/data.json").read_text(encoding="utf-8"))
        self.assertRegex(d["start"][1][0], r"versie \d\.\d")


if __name__ == "__main__":
    unittest.main()
