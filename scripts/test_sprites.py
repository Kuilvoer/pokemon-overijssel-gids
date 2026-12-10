"""Elke leider en elke Pokémon die de gids toont (Pokédex, gymteams incl. rematch, trainers, wild, cadeaus) heeft een sprite."""
import json
import unittest
from pathlib import Path

PUB = Path(__file__).resolve().parent.parent / "public"


def getoonde_pokemon(D):
    dex = {r[1] for r in D["dex"]}
    namen = set(dex)
    for g in D["gyms"]:
        for t in g["team"] + g.get("rematch", []):
            if isinstance(t[1], int):
                namen.add(t[0])
    namen.update(r[4] for r in D["trainers"] if r[4])
    namen.update(r[3] for r in D["wild"] if r[3])
    namen.update(r[2] for r in D["items"] if r[2] in dex)
    namen.update(t[0] for p in D["extra"].get("duo", {}).get("partners", []) for t in p["team"])
    return namen


class Sprites(unittest.TestCase):
    def test_elke_getoonde_pokemon_heeft_sprite(self):
        D = json.loads((PUB / "data.json").read_text(encoding="utf-8"))
        names = json.loads((PUB / "sprites" / "names.json").read_text(encoding="utf-8"))
        zonder = sorted(n for n in getoonde_pokemon(D) if n not in names or not (PUB / "sprites" / names[n]).exists())
        self.assertEqual(zonder, [])

    def test_elke_leider_heeft_sprite(self):
        D = json.loads((PUB / "data.json").read_text(encoding="utf-8"))
        t = json.loads((PUB / "sprites" / "trainers" / "manifest.json").read_text(encoding="utf-8"))
        leiders = {g["title"].split(" · ")[1] for g in D["gyms"]}
        zonder = sorted(n for n in leiders if n not in t or not (PUB / "sprites" / "trainers" / t[n]).exists())
        self.assertEqual(zonder, [])

    def test_hoofdpersonen_hebben_sprite(self):
        t = json.loads((PUB / "sprites" / "trainers" / "manifest.json").read_text(encoding="utf-8"))
        for n in ("Lotte", "Sem", "Gerard", "Niek", "Big Zorin", "Kees", "Tamara", "Van Asfalt", "Team Beton"):
            self.assertTrue(n in t and (PUB / "sprites" / "trainers" / t[n]).exists(), n)


if __name__ == "__main__":
    unittest.main()
