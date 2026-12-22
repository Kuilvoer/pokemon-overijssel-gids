"""Versie 3.2: ZWAK+ als Radical Red (src/data/hh_zwak.h) komt goed uit de bron.

TAG: de releasetag hh-v3.2, of een proefcommit via HH_GIDS_TAG. Wordt overgeslagen zonder game-repo, zonder
arm-none-eabi-cpp of als de tag (nog) niet bestaat.
"""
import json
import os
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import hh_source as hs  # noqa: E402
from test_v30 import _laad_extract  # noqa: E402

TAG = os.environ.get("HH_GIDS_TAG", "hh-v3.2")


def _bestaat(tag):
    return hs.repo().exists() and subprocess.run(["git", "-C", str(hs.repo()), "cat-file", "-e", f"{tag}^{{commit}}"],
                                                  capture_output=True).returncode == 0


@unittest.skipUnless(shutil.which("arm-none-eabi-cpp") and _bestaat(TAG), f"game-repo, arm-preprocessor of {TAG} ontbreekt")
class Versie32(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ex = _laad_extract()
        teksten = json.loads((HIER / "gids_teksten.json").read_text(encoding="utf-8"))
        g = ex.Gids(TAG, teksten)
        g.versie = "3.2"
        cls.d = g.bouw()
        cls.ex = ex

    def test_schema(self):
        self.assertEqual(self.ex.controleer(self.d), [])

    def test_zwak_als_radical_red(self):
        z = self.d["zwak"]
        self.assertEqual(len(z), 152)
        self.assertNotIn("Beedrill", z)
        dex = {r[1] for r in self.d["dex"]}
        self.assertEqual([n for n in z if n not in dex], [])
        self.assertEqual(z["Luvdisc"][6:8], ["Water", "Fairy"])
        self.assertEqual(z["Luvdisc"][3], 100)                        # Sp. Atk 40 -> 100
        self.assertEqual(z["Delcatty"][10], "Feline Prowess")
        self.assertEqual(z["Spinda"][:6], [80] * 6)
        self.assertIn(["Feline Prowess", "Doubles Sp. Atk."], self.d["abil"])

    def test_nieuwe_moves(self):
        furret = {(r[1], r[2]) for r in self.d["learn"] if r[0] == "Furret"}
        self.assertIn((32, "Sucker Punch"), furret)                   # Radical Red: in plaats van Rest
        self.assertNotIn((32, "Rest"), furret)


if __name__ == "__main__":
    unittest.main()
