"""Kalibratie: extract-data.py op tag hh-v1.0 moet de oude gids (versie 1.0, uit de Excel) reproduceren.

Toegestane verschillen zijn bekende fouten in die Excel (aangetoond tegen de bron, zie de commit):
- ternaries in de bron nam de Excel steeds als eerste tak (GEN_CHAMPIONS/GEN_7): movekracht, PP, types, prijzen
  en itembeschrijvingen; ability-beschrijvingen ontbraken;
- regionale vormen (Deerling, Darmanitan, Cherrim, Sawsbuck) en enkele voorgangers ontbraken in de Pokédex;
- trainerklassen staan nu zoals het spel ze noemt (Team Beton in plaats van Team Magma, Rivaal in plaats van Rival);
- de winkel in de League-hal ontbrak;
- nieuw in het script: eenmalige gevechten (Suicune) en een kolom met IV's/EV's bij de gymteams.
De referentie is git-versie 3d43dd3 van public/data.json (1.0), zodat de test blijft werken na de update naar 1.1.

Wordt overgeslagen zonder game-repo of zonder arm-none-eabi-cpp.
"""
import importlib.util
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
import hh_source as hs  # noqa: E402

REF_COMMIT = "3d43dd3"


def _laad_extract():
    spec = importlib.util.spec_from_file_location("extract_data", HIER / "extract-data.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@unittest.skipUnless(hs.repo().exists() and shutil.which("arm-none-eabi-cpp"), "game-repo of arm-preprocessor ontbreekt")
class Kalibratie10(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ex = _laad_extract()
        teksten = json.loads((HIER / "gids_teksten.json").read_text(encoding="utf-8"))
        cls.nieuw = ex.Gids("hh-v1.0", teksten).bouw()
        cls.ex = ex
        ref = subprocess.run(["git", "-C", str(hs.SITE), "show", f"{REF_COMMIT}:public/data.json"],
                             capture_output=True, text=True, check=True).stdout
        cls.oud = json.loads(ref)

    def multiset(self, rijen, kolommen=None):
        return sorted(json.dumps(r if kolommen is None else [r[i] for i in kolommen], ensure_ascii=False) for r in rijen)

    def test_trainers_exact(self):
        def klasse(r):
            k = next((k for k in self.ex.KLASSE if r[2].startswith(k + " ")), None)
            return [*r[:2], self.ex.trainer_label(k, r[2][len(k) + 1:]) if k else r[2], *r[3:]]
        self.assertEqual(self.multiset(self.nieuw["trainers"], range(11)), self.multiset(map(klasse, self.oud["trainers"])))

    def test_rivaal_per_starter(self):
        noten = {r[12] for r in self.nieuw["trainers"] if r[2] == "Rivaal Sem"}
        self.assertEqual(noten, {"Als je Treecko koos", "Als je Torchic koos", "Als je Mudkip koos"})

    def test_wild_exact_plus_eenmalig(self):
        gewoon = [r for r in self.nieuw["wild"] if r[2] != "Eenmalig"]
        self.assertEqual(self.multiset(gewoon), self.multiset(self.oud["wild"]))

    def test_gyms_zelfde_teams(self):
        for o, n in zip(self.oud["gyms"], self.nieuw["gyms"]):
            self.assertEqual((o["title"], o["sub"]), (n["title"], n["sub"]))
            self.assertEqual([r[:11] for r in n["team"]], o["team"])

    def test_tms_en_start_exact(self):
        self.assertEqual(self.nieuw["tms"], self.oud["tms"])
        gymtabel = lambda d: [r for r in d["start"] if len(r) == 6]            # de rest is vaste tekst (gids_teksten.json)
        self.assertEqual(gymtabel(self.nieuw), gymtabel(self.oud))

    def test_items_zonder_beschrijving(self):
        oud = [r for r in self.oud["items"] if r[1] is not None]     # 1.0 had één lege 'Pokémon cadeau'-rij
        self.assertEqual(self.multiset(self.nieuw["items"], range(5)), self.multiset(oud, range(5)))

    def test_shops_zelfde_items(self):
        nieuw = [r for r in self.nieuw["shops"] if not r[1].startswith("Pokémon League")]
        self.assertEqual(self.multiset(nieuw, range(3)), self.multiset(self.oud["shops"], range(3)))

    def test_dex_oud_is_deelverzameling(self):
        nieuw = {r[1]: r for r in self.nieuw["dex"]}
        for r in self.oud["dex"]:
            self.assertIn(r[1], nieuw)
            self.assertEqual(nieuw[r[1]][:14], r[:14], r[1])         # nummer, types, stats, abilities
            self.assertEqual(nieuw[r[1]][16], r[16], r[1])           # vindplaatsen

    def test_leersets_zelfde_moves(self):
        oud = self.multiset(self.oud["learn"], range(3))
        nieuw = set(self.multiset(self.nieuw["learn"], range(3)))
        self.assertFalse([r for r in oud if r not in nieuw])

    def test_schema(self):
        self.assertEqual(self.ex.controleer(self.nieuw), [])


if __name__ == "__main__":
    unittest.main()
