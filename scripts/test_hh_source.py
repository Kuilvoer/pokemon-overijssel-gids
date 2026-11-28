"""Tests voor scripts/hh_source.py (bron-parsers). Draai: python3 -m unittest discover -s scripts -p 'test_*.py'"""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hh_source as hs  # noqa: E402


class CTekst(unittest.TestCase):
    def test_c_string_samenvoegen(self):
        self.assertEqual(hs.c_string('COMPOUND_STRING(\n "Bulks up the body\\n"\n "to raise both.")'),
                         "Bulks up the body to raise both.")

    def test_c_string_placeholder(self):
        self.assertEqual(hs.c_string('_("Heals a {PKMN}.")'), "Heals a Pokémon.")

    def test_c_string_itemnaam_macro(self):
        self.assertEqual(hs.c_string('((sizeof(COMPOUND_STRING("TM08")) <= (20)) ? COMPOUND_STRING("TM08") : _("TM08"))'), "TM08")

    def test_c_eval(self):
        self.assertEqual(hs.c_eval("8 >= 3 ? 25 : 20"), 25)
        self.assertEqual(hs.c_eval("(1 > 2) ? 5 : (3 == 3 ? 7 : 9)"), 7)
        self.assertEqual(hs.c_eval("40"), 40)
        self.assertIsNone(hs.c_eval("SOMETHING"))
        self.assertEqual(hs.c_eval(hs.veld(".price = (8 >= 6) ? 2000 * ((8 >= 8) ? 2 : 1) : 2100,", "price")), 4000)

    def test_ternair(self):
        self.assertEqual(hs.los_ternair(".types = { (8 >= 5 ? TYPE_FAIRY : TYPE_NORMAL), (8 >= 5 ? TYPE_FAIRY : TYPE_NORMAL) },"),
                         ".types = { TYPE_FAIRY, TYPE_FAIRY },")
        self.assertEqual(hs.los_ternair("x = ((8 >= 7) ? 160 : 220);"), "x = 160;")

    def test_veld_ternair_zonder_haakjes(self):
        self.assertEqual(hs.veld(".type = 8 >= 4 ? TYPE_DARK : TYPE_NORMAL,", "type"), "TYPE_DARK")
        self.assertEqual(hs.veld(".price = (8 >= 7) ? 300 : 200,", "price"), "300")
        self.assertEqual(hs.veld(".pp = 8 >= 5 ? (8 >= 9 ? 1 : 10) : 5,", "pp"), "10")

    def test_condities_met_rekenen(self):
        self.assertEqual(hs.veld(".type = 8 >= 8 + 1 ? TYPE_GRASS : TYPE_NORMAL,", "type"), "TYPE_NORMAL")
        self.assertEqual(hs.veld(".price = (8 >= 1 && 8 <= 5) ? 1200 : 1500,", "price"), "1500")
        self.assertIsNone(hs.c_cond("__import__('os')"))

    def test_afbreekstreep(self):
        self.assertEqual(hs.c_string('COMPOUND_STRING("boosts Electric-\\n" "type moves.")'), "boosts Electric-type moves.")

    def test_blokken(self):
        t = "x = {\n [SPECIES_A] =\n {\n .a = 1,\n .b = { 2, 3 },\n },\n [SPECIES_B] = { .a = 4, },\n};"
        b = dict(hs.blokken(t, "SPECIES_"))
        self.assertEqual(set(b), {"SPECIES_A", "SPECIES_B"})
        self.assertIn(".b = { 2, 3 }", b["SPECIES_A"])
        self.assertEqual(hs.veld(b["SPECIES_B"], "a"), "4")

    def test_veld_met_accolades(self):
        blok = ".types = { TYPE_NORMAL, TYPE_FLYING },\n .catchRate = 45,"
        self.assertEqual(hs.veld(blok, "types"), "{ TYPE_NORMAL, TYPE_FLYING }")
        self.assertEqual(hs.veld(blok, "catchRate"), "45")


class Party(unittest.TestCase):
    TEKST = """
=== TRAINER_ROXANNE_1 ===
Name: RODY
Class: Leader
Double Battle: No

Makuhita
Level: 13
Nature: Adamant
IVs: 20 HP / 20 Atk / 20 Def / 20 SpA / 20 SpD / 20 Spe
Ability: Thick Fat
- Fake Out
- Force Palm

Lillipup @ Eviolite
Level: 13
EVs: 128 HP / 128 Atk / 4 SpD
- Take Down

/*
=== TRAINER_WEG ===
Name: X
*/
=== TRAINER_TEUN ===
Name: TEUN
Class: Youngster

Poochyena
Level: 5
"""

    def test_parse(self):
        p = hs.parse_party(self.TEKST)
        self.assertEqual(list(p), ["TRAINER_ROXANNE_1", "TRAINER_TEUN"])
        r = p["TRAINER_ROXANNE_1"]
        self.assertEqual((r["name"], r["class"], r["double"]), ("RODY", "Leader", False))
        m0, m1 = r["mons"]
        self.assertEqual((m0["species"], m0["level"], m0["nature"], m0["ability"], m0["item"]),
                         ("Makuhita", 13, "Adamant", "Thick Fat", None))
        self.assertEqual(m0["moves"], ["Fake Out", "Force Palm"])
        self.assertEqual(m0["ivs"], {"HP": 20, "Atk": 20, "Def": 20, "SpA": 20, "SpD": 20, "Spe": 20})
        self.assertEqual((m1["species"], m1["item"]), ("Lillipup", "Eviolite"))
        self.assertEqual(m1["evs"], {"HP": 128, "Atk": 128, "SpD": 4})
        self.assertEqual(p["TRAINER_TEUN"]["mons"][0]["level"], 5)

    def test_bijnaam_en_geslacht(self):
        p = hs.parse_party("=== TRAINER_X ===\nName: X\n\nBob (Wurmple) (M) @ Leftovers\nLevel: 50\n")
        m = p["TRAINER_X"]["mons"][0]
        self.assertEqual((m["species"], m["item"]), ("Wurmple", "Leftovers"))


class Namen(unittest.TestCase):
    def test_titel(self):
        self.assertEqual(hs.titel("YOUNGSTER TEUN"), "Youngster Teun")
        self.assertEqual(hs.titel("ROY KHB"), "Roy KHB")
        self.assertEqual(hs.titel("LOT & BRAM"), "Lot & Bram")
        self.assertEqual(hs.titel("DE COLCKHOF"), "De Colckhof")

    def test_const_naam(self):
        self.assertEqual(hs.const_naam("TYPE_FIGHTING"), "Fighting")
        self.assertEqual(hs.const_naam("ITEM_KINGS_ROCK"), "Kings Rock")


if __name__ == "__main__":
    unittest.main()
