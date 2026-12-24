"""De kaart hoort bij de gegevens: elke plek bestaat in de gids en elk item ligt binnen zijn kaart."""
import json
import re
import unittest
from pathlib import Path

PUB = Path(__file__).resolve().parent.parent / "public"
D = json.loads((PUB / "data.json").read_text(encoding="utf-8"))
K = json.loads((PUB / "kaart/kaart.json").read_text(encoding="utf-8"))
PLEK = {p["naam"]: p for p in K["plekken"]}
BINNEN = {"Dassenburcht (Route 1)", "Bunker (Terschelling)", "Slenkgrot (Engelsmanplaat)", "Victory Road 1 (Holterberg)",
          "Victory Road 2 (Holterberg)", "Lemelerberg – top", "Bellingeweer (na badge 7)",
          "Stroomhal (Route 12)", "IJskelder (Route 6)", "Ruïne (zandgroeve)", "Hanzekelders (Zwolle)", "Boorgang (Zwolle)"}


class Kaart(unittest.TestCase):
    def test_alle_vangplekken_buiten(self):
        self.assertEqual({r[1] for r in D["wild"]} - BINNEN - set(PLEK), set())

    def test_afbeeldingen(self):
        for p in [*K["plekken"], {"bestand": "wereld.webp"}]:
            self.assertTrue((PUB / "kaart" / p["bestand"]).exists(), p["bestand"])

    def test_items_binnen_de_kaart(self):
        n = 0
        for r in D["items"]:
            m = re.search(r"\(x (\d+), y (\d+)\)", r[4])
            if m and r[1] in PLEK:
                n += 1
                self.assertTrue(int(m[1]) < PLEK[r[1]]["w"] and int(m[2]) < PLEK[r[1]]["h"], r)
        self.assertGreater(n, 30)

    def test_kaarten_overlappen_niet(self):
        ps = K["plekken"]
        for i, a in enumerate(ps):
            self.assertTrue(a["x"] >= 0 and a["y"] >= 0 and a["x"] + a["w"] <= K["w"] and a["y"] + a["h"] <= K["h"])
            for b in ps[i + 1:]:
                los = a["x"] + a["w"] <= b["x"] or b["x"] + b["w"] <= a["x"] or a["y"] + a["h"] <= b["y"] or b["y"] + b["h"] <= a["y"]
                self.assertTrue(los, (a["naam"], b["naam"]))


if __name__ == "__main__":
    unittest.main()
