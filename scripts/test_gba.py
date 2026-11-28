"""Tests voor de GBA-decoders. Draai: python3 -m unittest scripts/test_gba.py"""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
from gba import (BitReader, bgr555_to_rgb, build_tans_table, decode_4bpp, lz77_decompress,  # noqa: E402
                 parse_smol_header, read_palette, smol_decode_instructions, smol_decompress,
                 unpack_freqs)


class TestLZ77(unittest.TestCase):
    def test_alleen_letterlijke_bytes(self):
        data = bytes([0x10, 4, 0, 0, 0b00000000]) + b"ABCD"
        self.assertEqual(lz77_decompress(data), b"ABCD")

    def test_terugverwijzing(self):
        # A, B, C letterlijk, dan "kopieer 6 bytes van 3 terug"
        data = bytes([0x10, 9, 0, 0, 0b00010000]) + b"ABC" + bytes([0x30, 0x02])
        self.assertEqual(lz77_decompress(data), b"ABCABCABC")

    def test_overlappende_kopie(self):
        # A letterlijk, dan "kopieer 5 bytes van 1 terug" (run)
        data = bytes([0x10, 6, 0, 0, 0b01000000]) + b"A" + bytes([0x20, 0x00])
        self.assertEqual(lz77_decompress(data), b"AAAAAA")

    def test_grootte_over_meerdere_vlagblokken(self):
        data = bytes([0x10, 10, 0, 0, 0]) + b"01234567" + bytes([0]) + b"89"
        self.assertEqual(lz77_decompress(data), b"0123456789")

    def test_verkeerde_header(self):
        with self.assertRaises(ValueError):
            lz77_decompress(bytes([0x11, 4, 0, 0, 0]) + b"ABCD")

    def test_verwijzing_voor_begin(self):
        with self.assertRaises(ValueError):
            lz77_decompress(bytes([0x10, 4, 0, 0, 0b10000000, 0x10, 0x05]))

    def test_te_kort(self):
        with self.assertRaises(ValueError):
            lz77_decompress(bytes([0x10, 8, 0, 0, 0]) + b"AB")


class Test4bpp(unittest.TestCase):
    def test_lage_nibble_is_linker_pixel(self):
        tile = bytes([0x21, 0x43, 0x65, 0x87]) + bytes(28)
        px = decode_4bpp(tile, 8, 8)
        self.assertEqual(px[0][:8], [1, 2, 3, 4, 5, 6, 7, 8])
        self.assertEqual(px[1], [0] * 8)

    def test_tiles_rij_voor_rij(self):
        # 16x8: twee tiles naast elkaar; tile 2 heeft overal kleur 5
        data = bytes(32) + bytes([0x55] * 32)
        px = decode_4bpp(data, 16, 8)
        self.assertEqual(px[3][:8], [0] * 8)
        self.assertEqual(px[3][8:], [5] * 8)

    def test_tweede_tilerij(self):
        # 8x16: tile 2 komt onder tile 1
        data = bytes(32) + bytes([0xFF] * 32)
        px = decode_4bpp(data, 8, 16)
        self.assertEqual(px[7], [0] * 8)
        self.assertEqual(px[8], [15] * 8)

    def test_te_weinig_data(self):
        with self.assertRaises(ValueError):
            decode_4bpp(bytes(31), 8, 8)


class TestPalet(unittest.TestCase):
    def test_kleuren(self):
        self.assertEqual(bgr555_to_rgb(0x0000), (0, 0, 0))
        self.assertEqual(bgr555_to_rgb(0x7FFF), (255, 255, 255))
        self.assertEqual(bgr555_to_rgb(0x001F), (255, 0, 0))
        self.assertEqual(bgr555_to_rgb(0x03E0), (0, 255, 0))
        self.assertEqual(bgr555_to_rgb(0x7C00), (0, 0, 255))
        self.assertEqual(bgr555_to_rgb(0x0010), (132, 0, 0))

    def test_bovenste_bit_genegeerd(self):
        self.assertEqual(bgr555_to_rgb(0x8000 | 0x001F), (255, 0, 0))

    def test_read_palette_little_endian(self):
        pal = read_palette(bytes([0x1F, 0x00, 0xE0, 0x03]) + bytes(28))
        self.assertEqual(len(pal), 16)
        self.assertEqual(pal[0], (255, 0, 0))
        self.assertEqual(pal[1], (0, 255, 0))


class TestSmol(unittest.TestCase):
    def test_header(self):
        w0 = 6 | (512 << 4) | (300 << 18)
        w1 = 17 | (40 << 6) | (900 << 19)
        h = parse_smol_header(w0.to_bytes(4, "little") + w1.to_bytes(4, "little"))
        self.assertEqual((h.mode, h.image_size, h.sym_size), (6, 512, 300))
        self.assertEqual((h.initial_state, h.bitstream_size, h.lo_size), (17, 40, 900))

    def test_frequenties_uitpakken(self):
        # woord i: 5 freqs van 6 bits; de bovenste 2 bits vormen samen freq 15
        w = [1 | 2 << 6 | 3 << 12 | 4 << 18 | 5 << 24 | 0b01 << 30,
             6 | 7 << 6 | 8 << 12 | 9 << 18 | 10 << 24 | 0b10 << 30,
             0 | 0 << 6 | 0 << 12 | 0 << 18 | 0 << 24 | 0b00 << 30]
        data = b"".join(x.to_bytes(4, "little") for x in w)
        f = unpack_freqs(data)
        self.assertEqual(f[:10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
        self.assertEqual(f[15], 0b1001)

    def test_tabel(self):
        freqs = [0] * 16
        freqs[0], freqs[3] = 63, 1
        t = build_tans_table(freqs)
        self.assertEqual(len(t), 64)
        # symbool 3 met frequentie 1: k=6, y=0, mask=63
        self.assertEqual(t[63], (3, 6, 0))
        # eerste entry van symbool 0 (x=63): k=1, y=62
        self.assertEqual(t[0], (0, 1, 62))

    def test_tabel_moet_64_zijn(self):
        with self.assertRaises(ValueError):
            build_tans_table([1] * 16)

    def test_bitlezer_lsb_eerst_over_woordgrens(self):
        r = BitReader(bytes([0b10110101, 0xFF, 0, 0, 0b1, 0, 0, 0]))
        self.assertEqual(r.read(3), 0b101)
        self.assertEqual(r.read(5), 0b10110)
        r.read(24)
        self.assertEqual(r.read(1), 1)

    def test_instructies(self):
        sym = [7, 8, 9, 1, 2]
        # (len 0, off 2): kopieer 2 symbolen letterlijk -> 7, 8
        # (len 3, off 1): symbool 9 en dan 3 keer herhalen -> 9 9 9 9
        # (len 2, off 3): symbool 1, dan 2 kopieren van 3 terug -> 1, 9, 9
        lo = bytes([0, 2, 3, 1, 2, 3])
        self.assertEqual(smol_decode_instructions(lo, sym), [7, 8, 9, 9, 9, 9, 1, 9, 9])

    def test_instructies_lange_waarden(self):
        # lengte 130 = 0x82 | (1 << 7) via continue-bit; offset 1
        lo = bytes([0x80 | 2, 1, 1])
        out = smol_decode_instructions(lo, [5])
        self.assertEqual(out, [5] * 131)

    def test_base_only_end_to_end(self):
        # mode 1: symbolen (u16) en lo-bytes ongecodeerd na de header
        sym = [0x1111, 0x2222]
        lo = bytes([0, 2])
        w0 = 1 | (1 << 4) | (len(sym) << 18)
        w1 = 0 | (0 << 6) | (len(lo) << 19)
        blob = (w0.to_bytes(4, "little") + w1.to_bytes(4, "little")
                + b"".join(v.to_bytes(2, "little") for v in sym) + lo)
        self.assertEqual(smol_decompress(blob), bytes([0x11, 0x11, 0x22, 0x22]))

    def test_verkeerde_uitvoerlengte(self):
        # header belooft 2 woorden van 4 bytes (image_size 2 -> 8 bytes), data levert 4 bytes
        w0 = 1 | (2 << 4) | (2 << 18)
        w1 = 2 << 19
        blob = (w0.to_bytes(4, "little") + w1.to_bytes(4, "little")
                + bytes([0x11, 0x11, 0x22, 0x22]) + bytes([0, 2]))
        with self.assertRaises(ValueError):
            smol_decompress(blob)



class TestKoppeling(unittest.TestCase):
    def setUp(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location(
            "extract", os.path.join(os.path.dirname(__file__), "extract-sprites.py"))
        self.ex = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.ex)

    def test_tekst_codering(self):
        self.assertEqual(self.ex.encode("Bulbasaur"), bytes([0xBC, 0xE9, 0xE0, 0xD6, 0xD5, 0xE7, 0xD5, 0xE9, 0xE6]))
        self.assertEqual(self.ex.decode(bytes([0xCC, 0xC9, 0xBE, 0xD3, 0xFF, 0xBB])), "RODY")

    def test_naam_normaliseren(self):
        n = self.ex.norm
        self.assertEqual(n("Farfetch'd"), n("FARFETCH’D"))
        self.assertEqual(n("Porygon-Z"), "porygonz")
        self.assertEqual(n("Flabébé"), "flabebe")

    def test_slug(self):
        self.assertEqual(self.ex.slug("De Burgemeester"), "de-burgemeester")
        self.assertEqual(self.ex.slug("Roy KHB"), "roy-khb")

    def test_leidernamen_uit_gyms(self):
        gyms = [{"title": "Gym 1 · Rody · Hoonhorst"}, {"title": "Elite Four 3 · Witte Wief"},
                {"title": "Champion · Justin"}]
        self.assertEqual(self.ex.leaders_from_gyms(gyms),
                         [("Rody", "leader"), ("Witte Wief", "elite"), ("Justin", "champion")])

    def test_romnaam_past_bij_leider(self):
        m = self.ex.rom_name_matches
        self.assertTrue(m("ORANJE P", "Oranje Perkamentus"))
        self.assertTrue(m("ORANJE P.", "Oranje Perkamentus"))
        self.assertTrue(m("MATHIJS", "Mathijs Prins Carnaval"))
        self.assertTrue(m("BURGVADER", "De Burgemeester"))  # alias
        self.assertFalse(m("JARI", "Rody"))


if __name__ == "__main__":
    unittest.main()
