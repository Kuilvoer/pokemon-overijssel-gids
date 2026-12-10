---
name: Pokémon Overijssel Gids
description: Naslag bij Pokémon Overijssel 2.0, gebouwd als lijnenkaart met drie lijnen en stations.
colors:
  enamel: "#0f2d3f"
  enamel-2: "#174258"
  enamel-line: "#24566f"
  enamel-ink: "#e6f2f5"
  enamel-muted: "#93b8c9"
  line-route: "#d9534f"
  line-wereld: "#1fa3b3"
  line-naslag: "#ffcb05"
  paper: "#f2f7f8"
  card: "#ffffff"
  soft: "#e2eef0"
  line: "#d0e1e4"
  ink: "#0d2633"
  muted: "#4b6470"
  knoop: "#0b7285"
  sign: "#ffcb05"
  water: "#0e7490"
  field-line: "#78929e"
  focus: "#0b7285"
  enamel-dark: "#0a2230"
  enamel-2-dark: "#133547"
  enamel-line-dark: "#21495c"
  line-route-dark: "#ef6b66"
  line-wereld-dark: "#3cc6d4"
  paper-dark: "#081b26"
  card-dark: "#0f2c3b"
  soft-dark: "#163a4c"
  line-dark: "#21495c"
  ink-dark: "#e6f2f5"
  muted-dark: "#9dbcc8"
  knoop-dark: "#3cc6d4"
  water-dark: "#5fd0dc"
  field-line-dark: "#5a8597"
  focus-dark: "#ffcb05"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    letterSpacing: "-0.01em"
  subtitle:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    fontFeature: "tnum"
  small:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    fontFeature: "tnum"
  label:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    fontFeature: "tnum"
  brand:
    fontFamily: "Pixelify Sans, ui-monospace, monospace"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.05
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  gutter: "clamp(16px, 3vw, 36px)"
  card: "14px"
  card-roomy: "20px"
  gap-sm: "8px"
  gap-md: "12px"
  section: "40px"
  rail: "264px"
components:
  station:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "40px"
  station-overstap:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.sign}"
    rounded: "{rounded.full}"
  pill:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "1px 10px"
  pill-cap:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.sign}"
    rounded: "{rounded.full}"
    padding: "1px 10px"
  pill-badge:
    backgroundColor: "{colors.knoop}"
    textColor: "{colors.card}"
    rounded: "{rounded.full}"
    padding: "1px 10px"
  card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.xl}"
    padding: "14px"
  move-chip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "3px 10px 3px 8px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
  search-global:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "6px 14px"
  rail:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.enamel-ink}"
    width: "264px"
---

# Design System: Pokémon Overijssel Gids

## Overview

**Creative North Star: "De lijnenkaart"**

De gids is een nachtelijk lijnennetdiagram. Elke pagina is een station op één van drie lijnen: Route (koraal), Wereld (turquoise) en Naslag (geel). De reis langs acht gyms is zelf een lijn met stations en level caps. Een diep rivierblauw email draagt de navigatie, de inhoud staat op koel porselein. Sfeer komt uit de lijnen, de stations en de pixel-sprites, nooit uit decoratie die tabellen minder leesbaar maakt.

Dicht en praktisch: tabellen, gestapelde rijen en chips, met één zoekveld als primaire actie. Licht en donker zijn gelijkwaardig; donker is geen omkering maar een eigen, diepere set waarin geel de focus overneemt.

Afgewezen: de standaard Pokémon-wiki (witte panelen, rode accenten, losse kaarten als structuur).

**Key Characteristics:**
- Drie lijnkleuren als enige structurerende kleuren; elke paginagroep hoort bij één lijn.
- Stations: ringen met een 6px lijn, de overstapcirkel (gevuld, geel op email) markeert keuze en League.
- Eén lettertype (Atkinson Hyperlegible Next) voor alles; Pixelify Sans alleen in het merk.
- Pixel-art op hele schaal, nooit gladgestreken.
- Beweging alleen als micro-interactie met een doel.

## Colors

Rivierblauw email, koel porselein en drie lijninkten; typekleuren uit de game komen alleen in chips, balken en sprite-fallbacks.

### Primary
- **Knoop-turquoise** (`knoop`): interactie-accent. Linkonderstreping (45% dekking, vol bij hover), actieve randen, focusrand van velden, stat-balken, filterteller. 5,2:1 op porselein, wit erop 5,6:1; donker 8,6:1 op papier.

### Secondary
- **Routekoraal** (`line-route`): lijn en stationringen van Route en de gymlijn. Grafisch, geen tekstkleur: 4,0:1 op wit (licht), 4,8:1 (donker).
- **Wereld-turquoise** (`line-wereld`): lijnkleur van de Wereld-groep in rail en mobiele strook.
- **Pokémon-geel** (`line-naslag` / `sign`): Naslag-lijn, League-stations, cap-tekst op email (9,4:1), `::selection`, focusring in donker. Tekst erop altijd `#0d2633` (10,3:1).

### Tertiary
- **Diepwater** (`water`): verhaal-pill en kansbalken; wit erop 5,4:1, donker papier erop 9,7:1.

### Neutral
- **Rivieremail** (`enamel`, `enamel-2`, `enamel-line`): rail, mobiele kop, cap-pill, beloningsbalk. `enamel-2` is de actieve/hover-laag.
- **Emailinkt / emailgrijs** (`enamel-ink` 12,5:1, `enamel-muted` 6,8:1 op email): tekst en tellers op email.
- **Porselein** (`paper`), **kaartwit** (`card`), **zacht** (`soft`): pagina, kaarten en tabellen, tabelkoppen en hover.
- **Inkt** (`ink`, 14,5:1) en **gedempt** (`muted`, 5,8:1 op porselein, 6,3:1 op wit; donker 7,3:1).
- **Lijn** (`line`): randen en scheidingen. **Veldrand** (`field-line`): randen van invoervelden, 3,0:1 licht en 4,4:1 donker.

Donkere waarden staan als `*-dark` in de frontmatter en worden via `.dark` op `<html>` gezet. `--tint` (34% licht, 20% donker) mengt typekleuren met `card` voor de drawerkop.

### Named Rules
**De Drie-Lijnen-Regel.** Alleen koraal, turquoise en geel structureren. Een nieuwe pagina krijgt de kleur van zijn lijn; er komt geen vierde lijnkleur bij.

**De Geel-op-Donker-Regel.** Geel is nooit tekst op porselein. Op geel staat altijd `#0d2633`; op email staat geel als tekst.

**De Contrastkeuze-Regel.** Tekst op een typekleur wordt per kleur gekozen (wit of `#1a1a14`, wat het hoogste WCAG-contrast geeft), nooit vast wit.

## Typography

**Display Font:** Atkinson Hyperlegible Next (variabel 200–800, zelf gehost, met system-ui)
**Body Font:** Atkinson Hyperlegible Next
**Brand Font:** Pixelify Sans 700, alleen in het merk "Pokémon Overijssel"

**Character:** Eén hoogleesbaar lettertype voor koppen, tabellen en cijfers, met `tabular-nums` op de hele body. Het pixellettertype is een merkteken, geen stijlmiddel.

### Hierarchy
- **Display** (800, 2.25rem, 1.25, -0.01em): paginatitel vanaf `sm`, gymleidernaam, drawertitel.
- **Headline** (800, 1.75rem): paginatitel op mobiel, grote kerncijfers in de move-drawer.
- **Title** (800, 1.375rem): sectiekoppen en drawersecties, kerncijfers op Start.
- **Subtitle** (800, 1.125rem): kaarttitels, trainernamen, introtekst Start.
- **Body** (400, 1rem): lopende tekst, maximaal 70ch in paginakoppen, 48ch in de intro.
- **Small** (0.875rem): tabellen en meta. **Label** (600, 0.75rem): tellers in de rail.

### Named Rules
**De Pixel-Is-Merk-Regel.** Pixelify Sans verschijnt alleen in het merk. Nooit voor cijfers, levels, caps, tabellen of koppen.

**De Cijfers-Staan-Recht-Regel.** Alle cijfers zijn tabulair en rechts uitgelijnd in numerieke kolommen.

## Layout

- **Desktop (>900px):** grid `264px | minmax(0,1fr)`. Links een sticky rail op email als verticaal lijnendiagram; rechts een sticky kop (porselein 90%, backdrop-blur) met zoekveld (max 560px) en thema-knop. Inhoud max 1280px, zijmarge `clamp(16px,3vw,36px)`.
- **Mobiel (≤900px):** rail verdwijnt. Donkere kop met merk en thema, zoekveld op volle breedte, daaronder een horizontaal scrollende lijnenstrook (onderrand 3px in de lijnkleur, actief item op `enamel-2`, scrollt zichzelf naar het midden).
- **Tabellen (<768px):** `SortTable` wordt een lijst gestapelde rijen (kop, "label waarde"-feiten, tekst), maximaal 200 met een sorteerkeuze erboven. Gymteams worden kaarten onder `md`.
- **Filters (<768px):** alleen het zoekveld zichtbaar, de rest achter één knop "Filters" met teller.
- **Gymlijn:** horizontaal scrollbaar, stations minimaal 78px (Gyms) en 112px (Start) breed.
- **Ritme:** sectie start 40px boven, kopgap 14px; kaartgrids met `auto-fill` (250, 290 of 520px minimum) en 12–14px gap.

## Elevation & Depth

Grotendeels vlak: diepte komt van email tegenover porselein en van randen. Schaduwen zijn zacht, negatief gespreid en getint met het nachtblauw.

### Shadow Vocabulary
- **Kaartrust** (`0 6px 18px -12px rgba(13,38,51,.35)`): elke `Card`.
- **Kaarthover** (`0 10px 24px -14px rgba(8,27,38,.45)`): klikbare Pokédex-kaarten.
- **Zweeflaag** (`0 12px 32px -12px rgba(8,27,38,.45)`): zoekresultaten.
- **Drawer** (`-16px 0 40px -20px rgba(8,27,38,.5)`): detailpaneel, met scrim `#081b26` op 55%.
- **Overstapring** (`0 0 0 4px` lijnkleur): gekozen station en actieve halte (3px).

## Shapes

Rond waar het een station of knop is, zacht afgerond waar het een vlak is. Stations, haltes, pills, zoekveld en thema-knop zijn volledig rond. Kaarten, tabellen en filterblokken 12px, knoppen, velden en move-chips 8px, typechips 6px, titelbeeld 16px. Lijnen zijn 6px dik met ronde uiteinden. Lege toestanden krijgen een gestippelde rand van 1.5px.

## Components

### Station (signatuur)
Ring met 6px rand in de lijnkleur op kaartwit, extrabold cijfer op 36% van de grootte (40px op Gyms, 44px op Start). **League:** gele rand. **Overstap (gekozen of League op Start):** gevuld email met geel cijfer en een 4px ring in de lijnkleur; in donker omgekeerd (geel vlak, email cijfer). Stations liggen op een 6px lijn die van koraal naar geel overgaat bij de League. Rail-haltes: 16px, 3px rand; actief gevuld met emailinkt en 3px ring.

### Stappenplan
Verticale lijn met het verhaal op volgorde. Gyms en de League zijn stations (40px, gymnummer of L), tussenstappen kleine haltes (24px). De huidige stap is gevuld. Daarboven een emailvlak "Volgend doel" met één gele knop; op Start staat hetzelfde vlak met een link. Spoilers van de finale en de slotbaas staan achter een knop. Voortgang en gevangen Pokémon staan in `localStorage` (`ov-stap`, `ov-gevangen`).

### Kaart
De wereld uit de game op een emailvlak, minimaal 980px breed en op mobiel horizontaal te schuiven (start bij Hoonhorst). Elke plek is een knop met een naampill; routes tonen alleen hun nummer. Hover krijgt een gele ring. Een plek opent in de drawer, met genummerde items: geel voor een item ball, koraal voor verstopt.

### Pills
Volledig rond, 12.5px semibold. Tonen: neutraal (`soft`), `cap` (email met gele extrabold tekst, voor level caps), `g` (knoop, badges), `y` (geel, gymtrainer), `b` (water, verhaal).

### Typechip
Typekleur uit de game als vlak, 6px rond, Lucide-icoon van 14px plus naam; tekstkleur via de Contrastkeuze-Regel. Compact: alleen icoon met verborgen naam.

### Sprites
`Sprite`, `MonSprite` en `TrainerSprite` tonen pixel-art met `image-rendering: pixelated` op vaste maat. Zonder bestand: een embleem met verloop in de typekleuren, beginletter en typeicoon (Pokémon), of een leeg `soft`-vlak (trainer).

### Cards / Containers
12px rond, kaartwit, 1px `line`-rand, kaartrustschaduw, 14px binnenruimte (20px voor de gymleiderkaart). Kaartkoppen op `soft` met onderrand.

### Inputs / Fields
Porselein, 1.5px rand in `field-line`, 8px rond. Focus: rand `knoop` plus 3px ring `knoop` op 25%. Label 13px semibold `muted` erboven. Globale zoekbalk: 48px hoog, volledig rond, combobox met pijltjes, Enter, Escape en `/` om te focussen; maximaal 10 resultaten.

### Navigation
Rail: groepslabel (Route, Wereld, Naslag) in `enamel-muted`, items 15px semibold met halte links en teller rechts, actief op `enamel-2`. Mobiel: zie Layout.

### Move-chip en links
Move: kaartwit, 8px rond, rand `line`, typekleurstip van 10px, hover rand `knoop`. Links naar Pokémon en abilities zijn knoppen met knoop-onderstreping (1.5px, offset 3px).

### Drawer
Rechts, max 640px, op porselein; sticky balk met Terug en Sluiten. Pokémonkop met verloop van beide typekleuren gemengd via `--tint`. Focus gaat erin en terug bij sluiten, Escape sluit, de pagina eronder is `inert`.

### Beweging
- Easing: `ease-out` `cubic-bezier(0.23,1,0.32,1)` voor binnenkomen, `ease-in-out` `cubic-bezier(0.77,0,0.175,1)` voor weggaan.
- Duren: druk 120ms (`scale .97`, zacht `.985` in 100ms), kleur 150ms, station 200ms, zoeklijst 140ms (eenmalig bij openen), paginawissel 160ms alleen dekking, drawer 280ms in / 200ms uit.
- Geen beweging op tabellen of tabelrijen; de paginawissel animeert alleen opacity zodat tabellen niet verschuiven.
- Zoekresultaten animeren niet per toetsaanslag.
- `prefers-reduced-motion: reduce` zet alle transities en animaties uit; drukschaal staat alleen onder `no-preference`.

## Do's and Don'ts

### Do:
- **Do** geef elke nieuwe pagina een plek op één van de drie lijnen en gebruik die lijnkleur in rail en strook.
- **Do** gebruik de overstapcirkel voor keuze en League, en de `cap`-pill voor level caps.
- **Do** maak tabellen onder 768px tot gestapelde rijen en zet filters achter één knop.
- **Do** houd cijfers in Atkinson met `tabular-nums`.
- **Do** toon sprites pixelated op hele schaal en val terug op het typeembleem.
- **Do** kies tekstkleur op typekleuren via contrast.

### Don't:
- **Don't** zet de ROM (`*.gba`) ooit in git, `public/` of `dist/`.
- **Don't** gebruik shadcn/ui.
- **Don't** voeg GSAP of een andere animatiebibliotheek toe zonder akkoord.
- **Don't** zet kicker- of eyebrow-labels boven koppen.
- **Don't** gebruik Pixelify Sans voor cijfers, levels, caps of tabellen; alleen voor het merk.
- **Don't** animeer tabellen, tabelrijen of resultaten tijdens het typen.
- **Don't** zet geel als tekst op porselein.
- **Don't** knip kleine pixel-iconen uit de titelafbeelding; die is opgeschaald en alleen bruikbaar als groot beeld.
