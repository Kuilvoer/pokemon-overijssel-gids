"""Kleine decoders voor GBA-grafiek: LZ77 (BIOS-type 0x10), 4bpp-tiles en BGR555-paletten."""


def lz77_decompress(data, offset=0):
    """Pak een LZ77-blok (header 0x10 + 24-bit lengte) uit vanaf offset."""
    if len(data) < offset + 4 or data[offset] != 0x10:
        raise ValueError("geen LZ77-header (0x10)")
    size = data[offset + 1] | data[offset + 2] << 8 | data[offset + 3] << 16
    out = bytearray()
    pos = offset + 4
    try:
        while len(out) < size:
            flags = data[pos]
            pos += 1
            for bit in range(7, -1, -1):
                if len(out) >= size:
                    break
                if flags >> bit & 1:
                    b1, b2 = data[pos], data[pos + 1]
                    pos += 2
                    length = (b1 >> 4) + 3
                    disp = ((b1 & 0xF) << 8 | b2) + 1
                    if disp > len(out):
                        raise ValueError("terugverwijzing voor het begin")
                    start = len(out) - disp
                    for i in range(length):
                        out.append(out[start + i])
                else:
                    out.append(data[pos])
                    pos += 1
    except IndexError:
        raise ValueError("LZ77-data te kort") from None
    return bytes(out[:size])


def decode_4bpp(data, width, height):
    """4bpp-tiles (8x8, rij voor rij) naar een lijst rijen met paletindexen."""
    tiles_x, tiles_y = width // 8, height // 8
    if len(data) < tiles_x * tiles_y * 32:
        raise ValueError("te weinig tiledata")
    px = [[0] * width for _ in range(height)]
    for t in range(tiles_x * tiles_y):
        tx, ty = (t % tiles_x) * 8, (t // tiles_x) * 8
        base = t * 32
        for row in range(8):
            for col in range(4):
                b = data[base + row * 4 + col]
                px[ty + row][tx + col * 2] = b & 0xF
                px[ty + row][tx + col * 2 + 1] = b >> 4
    return px


def bgr555_to_rgb(color):
    """15-bit GBA-kleur (xBBBBBGGGGGRRRRR) naar 8-bit RGB."""
    def scale(c):
        return c << 3 | c >> 2
    return (scale(color & 0x1F), scale(color >> 5 & 0x1F), scale(color >> 10 & 0x1F))


def read_palette(data, count=16):
    return [bgr555_to_rgb(data[i * 2] | data[i * 2 + 1] << 8) for i in range(count)]


# --- smol (pokeemerald-expansion) ---------------------------------------------
# Python-port van src/decompress.c (SmolDecompressData) uit pokeemerald-expansion:
# tANS-entropiecodering (tabel van 64) over twee vectoren, gevolgd door LZ-achtige
# instructies (lengte/offset in "lo", waarden als u16 in "sym").

from collections import namedtuple

SmolHeader = namedtuple("SmolHeader", "mode image_size sym_size initial_state bitstream_size lo_size")
BASE_ONLY, ENCODE_SYMS, ENCODE_DELTA_SYMS, ENCODE_LO, ENCODE_BOTH, ENCODE_BOTH_DELTA_SYMS = 1, 2, 3, 4, 5, 6
TANS_TABLE_SIZE = 64


def _u32(data, off):
    return int.from_bytes(data[off:off + 4], "little")


def parse_smol_header(data, offset=0):
    w0, w1 = _u32(data, offset), _u32(data, offset + 4)
    return SmolHeader(w0 & 0xF, w0 >> 4 & 0x3FFF, w0 >> 18 & 0x3FFF,
                      w1 & 0x3F, w1 >> 6 & 0x1FFF, w1 >> 19 & 0x1FFF)


def unpack_freqs(data, offset=0):
    freqs = [0] * 16
    for i in range(3):
        w = _u32(data, offset + i * 4)
        for j in range(5):
            freqs[i * 5 + j] = w >> (6 * j) & 0x3F
        freqs[15] += (w & 0xC0000000) >> (30 - 2 * i)
    return freqs


def build_tans_table(freqs):
    """Lijst van 64 (symbool, k, y); zelfde volgorde als BuildDecompressionTable."""
    if sum(freqs) != TANS_TABLE_SIZE:
        raise ValueError(f"tANS-frequenties tellen op tot {sum(freqs)}, niet 64")
    table = []
    for sym, f in enumerate(freqs):
        for x in range(f, 2 * f):
            k = 6 - (x.bit_length() - 1)
            table.append((sym, k, (x << k) - 64))
    return table


class BitReader:
    """Leest bits LSB-eerst uit een reeks little-endian woorden."""

    def __init__(self, data, offset=0):
        self.data, self.pos = data, offset * 8

    def read(self, n):
        v = 0
        for i in range(n):
            byte = self.data[self.pos >> 3]
            v |= (byte >> (self.pos & 7) & 1) << i
            self.pos += 1
        return v


def _tans_nibbles(reader, table, state, count):
    out = []
    for _ in range(count):
        sym, k, y = table[state]
        out.append(sym)
        state = y + reader.read(k)
    return out, state


def smol_decode_instructions(lo, sym):
    out, i, s = [], 0, 0
    while i < len(lo):
        if lo[i] & 0x80:
            length = (lo[i] & 0x7F) | lo[i + 1] << 7
            offset = lo[i + 2] & 0x7F
            if lo[i + 2] & 0x80:
                offset |= lo[i + 3] << 7
                i += 4
            else:
                i += 3
        else:
            length = lo[i] & 0x7F
            offset = lo[i + 1] & 0x7F
            if lo[i + 1] & 0x80:
                offset |= lo[i + 2] << 7
                i += 3
            else:
                i += 2
        if length:
            out.append(sym[s])
            s += 1
            if offset == 1:
                out.extend([out[-1]] * length)
            else:
                start = len(out) - offset
                if start < 0:
                    raise ValueError("smol: offset voor het begin")
                for j in range(length):
                    out.append(out[start + j])
        else:
            out.extend(sym[s:s + offset])
            s += offset
    return out


def smol_decompress(data, offset=0):
    """Pak een smol-blok uit; geeft bytes terug (u16-waarden, little-endian)."""
    h = parse_smol_header(data, offset)
    if h.mode not in (1, 2, 3, 4, 5, 6):
        raise ValueError(f"geen smol-modus: {h.mode}")
    if h.lo_size == 0 or h.sym_size == 0:
        return b""
    base = offset + 8
    lo_enc = h.mode in (ENCODE_LO, ENCODE_BOTH, ENCODE_BOTH_DELTA_SYMS)
    sym_enc = h.mode in (ENCODE_SYMS, ENCODE_DELTA_SYMS, ENCODE_BOTH, ENCODE_BOTH_DELTA_SYMS)
    delta = h.mode in (ENCODE_DELTA_SYMS, ENCODE_BOTH_DELTA_SYMS)

    if h.mode == BASE_ONLY:
        sym = [int.from_bytes(data[base + i * 2:base + i * 2 + 2], "little") for i in range(h.sym_size)]
        lo = data[base + h.sym_size * 2:base + h.sym_size * 2 + h.lo_size]
    else:
        n_freq = (1 if lo_enc else 0) + (1 if sym_enc else 0)
        lo_freq_off = base if lo_enc else None
        sym_freq_off = base + (12 if lo_enc else 0) if sym_enc else None
        stream_off = base + 12 * n_freq
        reader = BitReader(data, stream_off)
        state = h.initial_state
        lo = sym = None
        if lo_enc:
            nib, state = _tans_nibbles(reader, build_tans_table(unpack_freqs(data, lo_freq_off)), state, h.lo_size * 2)
            lo = bytes(nib[i] | nib[i + 1] << 4 for i in range(0, len(nib), 2))
        if sym_enc:
            nib, state = _tans_nibbles(reader, build_tans_table(unpack_freqs(data, sym_freq_off)), state, h.sym_size * 4)
            if delta:
                cur = 0
                for i, v in enumerate(nib):
                    cur = (cur + v) & 0xF
                    nib[i] = cur
            sym = [nib[i] | nib[i + 1] << 4 | nib[i + 2] << 8 | nib[i + 3] << 12 for i in range(0, len(nib), 4)]
        # Na het laatste symbool leest de decoder nog k (<= 6) bits voor een toestand
        # die niet meer gebruikt wordt; de C-code doet dat ook. Meer dan dat is fout.
        if reader.pos > (stream_off + 4 * h.bitstream_size) * 8 + 6:
            raise ValueError("smol: bitstream langer dan de header aangeeft")
        left = stream_off + 4 * h.bitstream_size
        if not sym_enc:
            sym = [int.from_bytes(data[left + i * 2:left + i * 2 + 2], "little") for i in range(h.sym_size)]
            left += h.sym_size * 2
        if not lo_enc:
            lo = data[left:left + h.lo_size]

    words = smol_decode_instructions(lo, sym)
    out = b"".join(w.to_bytes(2, "little") for w in words)
    if h.image_size and len(out) != h.image_size * 4:
        raise ValueError(f"smol: {len(out)} bytes uitgepakt, header zegt {h.image_size * 4}")
    return out
