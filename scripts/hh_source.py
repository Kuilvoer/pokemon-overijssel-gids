"""Bron van de game (pokeemerald-expansion-repo) lezen: export per git-tag, C-preprocessor, parsers.

Alleen lezen: de game-repo wordt nooit aangeraakt. Per tag gaat er een `git archive` naar .cache/hh/<tag>/,
en src/pokemon.c, src/move.c en src/item.c worden met de arm-preprocessor uitgeschreven naar .i-bestanden.
Zo volgen config-keuzes (#if P_UPDATED_ABILITIES, welke leersets) vanzelf de echte build.

Repo-pad: omgevingsvariabele HOONHORST_REPO (standaard ~/hoonhorst).
"""
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
CACHE = SITE / ".cache" / "hh"
EXPORT_PADEN = ["src", "include", "data/maps", "data/scripts", "tools"]
PP_BRONNEN = ["pokemon", "move", "item"]


def repo():
    return Path(os.environ.get("HOONHORST_REPO", Path.home() / "hoonhorst"))


# --- export + preprocessor ---------------------------------------------------------------------------------------

def bereid_voor(tag, cpp="arm-none-eabi-cpp"):
    """-> map met de export van `tag` (eenmalig aangemaakt) met pp/<naam>.i erin."""
    doel = CACHE / tag
    klaar = doel / ".klaar"
    if klaar.exists():
        return doel
    if doel.exists():
        shutil.rmtree(doel)
    doel.mkdir(parents=True)
    r = repo()
    paden = [p for p in EXPORT_PADEN
             if subprocess.run(["git", "-C", str(r), "cat-file", "-e", f"{tag}:{p}"], capture_output=True).returncode == 0]
    arch = subprocess.run(["git", "-C", str(r), "archive", tag, *paden], capture_output=True, check=True).stdout
    subprocess.run(["tar", "-x", "-C", str(doel)], input=arch, check=True)
    stub = doel / "pp-stub"
    (doel / "pp").mkdir()
    for naam in PP_BRONNEN:
        for _ in range(60):   # ontbrekende gegenereerde headers (map_groups.h, layouts.h...) als lege stub
            p = subprocess.run([cpp, "-iquote", "include", "-iquote", str(stub), "-Wno-trigraphs", "-DMODERN=1",
                                "-DTESTING=0", "-DEMERALD", "-std=gnu17", f"src/{naam}.c", "-o", f"pp/{naam}.i"],
                               cwd=doel, capture_output=True, text=True)
            m = re.search(r"fatal error: (\S+): No such file", p.stderr)
            if not m:
                if p.returncode:
                    raise RuntimeError(p.stderr[-2000:])
                break
            (stub / m.group(1)).parent.mkdir(parents=True, exist_ok=True)
            (stub / m.group(1)).touch()
        else:
            raise RuntimeError(f"preprocessor blijft headers missen voor {naam}.c")
    klaar.touch()
    return doel


# --- C-tekst ------------------------------------------------------------------------------------------------------

def c_string(s):
    """Alle "..."-literals in s samengevoegd; \\n wordt een spatie. Bij macro's met herhaling (ITEM_NAME) de eerste."""
    if s is None:
        return None
    m = re.search(r'(?:COMPOUND_STRING|_)\(\s*((?:"(?:[^"\\]|\\.)*"\s*)+)\)', s)
    lits = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1) if m else s)
    t = "".join(lits)
    t = re.sub(r"(?<=[A-Za-z])-\\n", "-", t)
    t = t.replace("\\n", " ").replace('\\"', '"').replace("\\'", "'").replace("{PKMN}", "Pokémon")
    t = t.replace("{POKEBLOCK}", "Pokéblock")
    return re.sub(r"\s+", " ", t).strip()


def c_eval(s):
    """Simpele C-expressie (getallen, rekenen, vergelijkingen, ?:) -> int, anders None."""
    s = los_ternair(s.strip())
    while s.startswith("(") and _sluit(s, 0) == len(s) - 1:
        s = s[1:-1].strip()
    if re.fullmatch(r"-?\d+", s):
        return int(s)
    diepte, q = 0, -1
    for i, c in enumerate(s):
        diepte += c == "("
        diepte -= c == ")"
        if c == "?" and diepte == 0:
            q = i
            break
    if q >= 0:
        rest, diepte, k = s[q + 1:], 0, 0
        for i, c in enumerate(rest):
            diepte += c in "(?"
            diepte -= c in "):"
            if c == ":" and diepte < 0:
                k = i
                break
        cond = c_eval(s[:q])
        if cond is None:
            return None
        return c_eval(rest[:k]) if cond else c_eval(rest[k + 1:])
    r = c_getal(s)
    if r is not None:
        return r
    m = re.fullmatch(r"(-?\d+)\s*(>=|<=|==|!=|>|<)\s*(-?\d+)", s)
    if m:
        a, op, b = int(m.group(1)), m.group(2), int(m.group(3))
        return int({">=": a >= b, "<=": a <= b, "==": a == b, "!=": a != b, ">": a > b, "<": a < b}[op])
    return None


import ast as _ast

_OK = (_ast.Expression, _ast.BoolOp, _ast.And, _ast.Or, _ast.UnaryOp, _ast.Not, _ast.USub, _ast.BinOp, _ast.Add,
       _ast.Sub, _ast.Mult, _ast.Compare, _ast.Eq, _ast.NotEq, _ast.Gt, _ast.GtE, _ast.Lt, _ast.LtE, _ast.Constant)


def c_cond(s):
    """Rekenkundige C-conditie met alleen getallen ('8 >= 8 + 1', '8 >= 1 && 8 <= 5') -> bool, of None."""
    py = re.sub(r"!(?!=)", " not ", s.replace("&&", " and ").replace("||", " or "))
    try:
        boom = _ast.parse(py.strip(), mode="eval")
    except SyntaxError:
        return None
    if not all(isinstance(n, _OK) for n in _ast.walk(boom)):
        return None
    return bool(eval(compile(boom, "<c>", "eval"), {"__builtins__": {}}))


def c_getal(s):
    """Rekensom met alleen gehele getallen ('2000 * 2', '(3 + 1) * 5') -> int, of None."""
    try:
        boom = _ast.parse(s.strip(), mode="eval")
    except SyntaxError:
        return None
    if not all(isinstance(n, _OK) for n in _ast.walk(boom)):
        return None
    v = eval(compile(boom, "<c>", "eval"), {"__builtins__": {}})
    return int(v) if isinstance(v, (int, bool)) else None


_TERN = re.compile(r"\(\s*\(?([\d\s+\-*<>=!&|]+?)\)?\s*\?\s*([^()?:,{}]+?)\s*:\s*([^()?:,{}]+?)\s*\)")


def los_ternair(t):
    """Vervangt '(8 >= 5 ? TYPE_FAIRY : TYPE_NORMAL)' door de gekozen tak (herhaald, van binnen naar buiten)."""
    def kies(m):
        ok = c_cond(m.group(1))
        if ok is None:
            return m.group(0)
        return m.group(2) if ok else m.group(3)
    while True:
        n = _TERN.sub(kies, t)
        if n == t:
            return t
        t = n


def _sluit(t, i):
    """Index van het sluithaakje bij t[i] ( '(' of '{' )."""
    open_, dicht = t[i], {"(": ")", "{": "}", "[": "]"}[t[i]]
    d, j, instr = 0, i, False
    while j < len(t):
        c = t[j]
        if instr:
            if c == "\\":
                j += 1
            elif c == '"':
                instr = False
        elif c == '"':
            instr = True
        elif c == open_:
            d += 1
        elif c == dicht:
            d -= 1
            if d == 0:
                return j
        j += 1
    return -1


def blokken(tekst, prefix):
    """Genereert (CONST, inhoud) voor elk `[PREFIXxxx] = { ... }` in tekst."""
    for m in re.finditer(r"\[(" + re.escape(prefix) + r"\w+)\]\s*=\s*\{", tekst):
        i = m.end() - 1
        j = _sluit(tekst, i)
        if j > 0:
            yield m.group(1), tekst[i + 1:j]


def veld(blok, naam):
    """Waarde van `.naam = ...` op het hoogste niveau van het blok (tot de komma), of None."""
    for m in re.finditer(r"\." + re.escape(naam) + r"\s*=\s*", blok):
        voor = blok[:m.start()]
        if voor.count("{") - voor.count("}") != 0:
            continue
        i, d, instr = m.end(), 0, False
        j = i
        while j < len(blok):
            c = blok[j]
            if instr:
                if c == "\\":
                    j += 1
                elif c == '"':
                    instr = False
            elif c == '"':
                instr = True
            elif c in "({[":
                d += 1
            elif c in ")}]":
                if d == 0:
                    break
                d -= 1
            elif c == "," and d == 0:
                break
            j += 1
        return kies_tak(blok[i:j].strip())
    return None


_TOP = re.compile(r"^\(?([\d\s+\-*<>=!&|]+?)\)?\s*\?(.*)$", re.S)


def kies_tak(v):
    """'8 >= 6 ? A : B' (zonder haakjes eromheen) -> A of B; anders v ongewijzigd."""
    while v.startswith("(") and _sluit(v, 0) == len(v) - 1:
        v = v[1:-1].strip()
    m = _TOP.match(v)
    if not m:
        return v
    ok = c_cond(m.group(1))
    if ok is None:
        return v
    rest, d = m.group(2), 0
    for i, c in enumerate(rest):
        d += c in "(?"
        d -= c in ")"
        if c == ":" and d == 0:
            return kies_tak((rest[:i] if ok else rest[i + 1:]).strip())
        if c == ":":
            d -= 1
    return v


def const_naam(c):
    """TYPE_FIGHTING -> Fighting (zonder voorvoegsel, woorden met hoofdletter)."""
    return " ".join(w.capitalize() for w in c.split("_", 1)[1].split("_"))


KLEIN_HOUDEN = {"KHB"}


def titel(s):
    """HOOFDLETTERS -> Titelvorm; afkortingen uit KLEIN_HOUDEN blijven zoals ze zijn."""
    return " ".join(w if w in KLEIN_HOUDEN or not w.isalpha() else w.capitalize() for w in s.split(" "))


# --- trainers.party ---------------------------------------------------------------------------------------------

def parse_party(tekst):
    """-> {TRAINER_X: {name, class, double, mons: [{species, item, level, nature, ability, ivs, evs, moves}]}}"""
    tekst = re.sub(r"/\*.*?\*/", "", tekst, flags=re.S)
    uit = {}
    for m in re.finditer(r"^=== (TRAINER_\w+) ===\n(.*?)(?=^=== |\Z)", tekst, re.M | re.S):
        kop, *mons = re.split(r"\n\s*\n", m.group(2).strip())
        attr = dict(re.findall(r"^([\w ]+?):\s*(.*)$", kop, re.M))
        t = {"name": attr.get("Name", ""), "class": attr.get("Class", ""),
             "double": attr.get("Double Battle", "No").strip() == "Yes",
             "half": attr.get("Multi Party", "").strip() == "Half", "mons": []}
        for blok in mons:
            regels = [r.strip() for r in blok.strip().splitlines() if r.strip() and not r.strip().startswith("//")]
            if not regels:
                continue
            eerste, item = regels[0], None
            if " @ " in eerste:
                eerste, item = (x.strip() for x in eerste.split(" @ ", 1))
            eerste = re.sub(r"\s*\((?:M|F)\)\s*$", "", eerste)
            nick = re.match(r"^.*?\((.+)\)$", eerste)
            soort = nick.group(1).strip() if nick else eerste.strip()
            mon = {"species": soort, "item": item, "level": None, "nature": None, "ability": None,
                   "ivs": None, "evs": None, "moves": []}
            for r in regels[1:]:
                if r.startswith("- "):
                    mon["moves"].append(r[2:].strip())
                elif ":" in r:
                    k, v = (x.strip() for x in r.split(":", 1))
                    if k == "Level":
                        mon["level"] = int(v)
                    elif k == "Nature":
                        mon["nature"] = v
                    elif k == "Ability":
                        mon["ability"] = v
                    elif k in ("IVs", "EVs"):
                        mon[k.lower()] = {s: int(n) for n, s in re.findall(r"(\d+)\s+(\w+)", v)}
            t["mons"].append(mon)
        uit[m.group(1)] = t
    return uit


# --- bron lezen ---------------------------------------------------------------------------------------------------

class Bron:
    """Eén versie van de game, gelezen uit een geëxporteerde tag."""

    def __init__(self, tag):
        self.tag = tag
        self.root = bereid_voor(tag)
        self._pp = {n: los_ternair((self.root / "pp" / f"{n}.i").read_text(errors="replace")) for n in PP_BRONNEN}

    def lees(self, rel):
        return (self.root / rel).read_text(encoding="utf-8", errors="replace")

    def json(self, rel):
        return json.loads(self.lees(rel))

    def bestaat(self, rel):
        return (self.root / rel).exists()

    # soorten, moves, abilities, items
    def soorten(self):
        uit = {}
        for c, b in blokken(self._pp["pokemon"], "SPECIES_"):
            naam = veld(b, "speciesName")
            if naam is None or c in uit:
                continue
            types = re.findall(r"TYPE_\w+", veld(b, "types") or "")
            abil = re.findall(r"ABILITY_\w+", veld(b, "abilities") or "")
            evo = veld(b, "evolutions") or ""
            uit[c] = {
                "name": c_string(naam), "types": types, "abilities": abil,
                "stats": [c_eval(veld(b, k) or "0") or 0 for k in
                          ("baseHP", "baseAttack", "baseDefense", "baseSpAttack", "baseSpDefense", "baseSpeed")],
                "dex": (veld(b, "natDexNum") or "").replace("NATIONAL_DEX_", ""),
                "learnset": veld(b, "levelUpLearnset"),
                "evolutions": _evoluties(evo),
            }
        # aliassen in de enum: SPECIES_DEERLING = SPECIES_DEERLING_SPRING
        for a, doel in re.findall(r"^\s*(SPECIES_\w+)\s*=\s*(SPECIES_\w+)\s*,", self.lees("include/constants/species.h"), re.M):
            if doel in uit and a not in uit:
                uit[a] = uit[doel]
        return uit

    def leersets(self):
        uit = {}
        for m in re.finditer(r"struct LevelUpMove (\w+)\[\] = \{(.*?)\n\};", self._pp["pokemon"], re.S):
            uit[m.group(1)] = [(int(l), mv) for mv, l in re.findall(r"\.move = (MOVE_\w+), \.level = (\d+)", m.group(2))]
        return uit

    def moves(self):
        uit = {}
        for c, b in blokken(self._pp["move"], "MOVE_"):
            if veld(b, "name") is None or c in uit:
                continue
            uit[c] = {"name": c_string(veld(b, "name")), "desc": c_string(veld(b, "description")),
                      "type": veld(b, "type"), "power": c_eval(veld(b, "power") or "0") or 0,
                      "acc": c_eval(veld(b, "accuracy") or "0") or 0, "pp": c_eval(veld(b, "pp") or "0") or 0,
                      "cat": veld(b, "category")}
        return uit

    def abilities(self):
        uit = {}
        for c, b in blokken(self._pp["pokemon"], "ABILITY_"):
            if veld(b, "name") is not None and veld(b, "description") is not None and c not in uit:
                uit[c] = {"name": c_string(veld(b, "name")), "desc": c_string(veld(b, "description"))}
        return uit

    def items(self):
        uit = {}
        for c, b in blokken(self._pp["item"], "ITEM_"):
            if veld(b, "name") is None or c in uit:
                continue
            uit[c] = {"name": c_string(veld(b, "name")), "price": c_eval(veld(b, "price") or "0") or 0,
                      "desc": c_string(veld(b, "description")), "pocket": veld(b, "pocket")}
        return uit

    def party(self):
        return parse_party(self.lees("src/data/trainers.party"))


def _evoluties(t):
    """'{EVO_LEVEL, 36, SPECIES_PIDGEOT, CONDITIONS(...)}, ...' -> [(methode, param, doel, [condities])]"""
    uit = []
    i = 0
    while True:
        i = t.find("{EVO_", i)
        if i < 0:
            break
        j = _sluit(t, i)
        binnen = t[i + 1:j]
        m = re.match(r"(EVO_\w+)\s*,\s*([^,]+?)\s*,\s*(SPECIES_\w+)(.*)", binnen, re.S)
        if m:
            uit.append((m.group(1), m.group(2).strip(), m.group(3), re.findall(r"\{\s*(IF_\w+)\s*,?\s*([^}]*)\}", m.group(4))))
        i = j + 1
    return uit
