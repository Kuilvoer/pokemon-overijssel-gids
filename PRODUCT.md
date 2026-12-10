# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Nederlandstalige spelers van Pokémon Overijssel, een ROM-hack van Pokémon Emerald. Ze spelen in een emulator en gebruiken de gids als naslag tijdens het spelen, vaak op hun telefoon naast de emulator, of in een tweede venster op desktop. Ze zoeken iets specifieks op: het team van de volgende gymleider, waar ze een Pokémon kunnen vangen, wat een move doet, welke TM waar ligt.

## Product Purpose

De officiële, complete gids bij versie 2.0 van de game: teams van alle gyms, de Elite Four en de Champion, trainers, wilde Pokémon, items, winkels, Pokédex, leersets, TM's en HM's, moves en abilities. De gids is geslaagd als een speler binnen een paar seconden het antwoord vindt en daarna weer verder speelt.

## Positioning

De gids is gemaakt door de maker van de game zelf (Rody Damman). Alle gegevens komen rechtstreeks uit de broncode van de game, dus ze kloppen met wat de speler in het spel ziet. Er is geen andere gids voor deze hack.

## Operating Context

- Snel opzoeken onder tijdsdruk: het spel staat op pauze en de speler wil terug naar het spel.
- Mobiel (390 px) is een hoofdscenario, desktop ook (gids naast de emulator).
- Licht en donker thema; donker wordt veel gebruikt bij avondspelen.
- Spoilers: alles staat open. Het is naslag; wie het opzoekt, wil het weten.

## Capabilities and Constraints

- Statische site: React 19 + Tailwind CSS 4 + Vite. Alle gegevens in `public/data.json`, gemaakt uit de broncode van de game (tag `hh-v2.0`).
- Elf views met hash-routing: Start, Gyms & League, Trainers, Wilde Pokémon, Items, Winkels, Pokédex, Leersets, TM's en HM's, Moves, Abilities. Globale zoekfunctie en een detailpaneel (drawer) voor Pokémon, moves en abilities.
- Hosting: GitHub Pages (statisch; mogelijk is een base-pad nodig in de Vite-config).
- De ROM (`*.gba`) komt nooit in git, `public/` of `dist/`. Sprites worden er lokaal uit geëxtraheerd naar `public/sprites/`.
- Zonder sprite toont de site een embleem in de typekleuren als fallback.
- Geen shadcn/ui.
- Termen: Pokémon-termen blijven Engels zoals in de game (moves, abilities, items, types); de interface is Nederlands.

## Brand Commitments

- Naam: "Pokémon Overijssel" / "Pokémon Overijssel Gids".
- Stijlbron die de gebruiker vastlegde: de titelafbeelding `PokemonOverijssel.jpg` (hemelsblauw, Pokémon-geel, koraalrood, nachtblauw, pixel-art, molen en rivier). Pixel-accenten mogen; bodytekst en tabellen blijven in een goed leesbaar lettertype.
- De titelafbeelding is opgeschaald en niet pixel-exact. Gebruik hem als groot beeld; knip er geen kleine pixel-iconen uit.
- Stem: van de maker zelf, direct en praktisch, Nederlands.

## Evidence on Hand

- `public/data.json` / `Excel.xlsx`: 13 gym/league-teams, 505 trainerregels, 669 regels wilde Pokémon, 69 items, 143 winkelregels, 308 Pokédex-soorten, 4768 regels leersets, 16 TM's/HM's, 473 moves, 152 abilities.
- `PokemonOverijssel.jpg`: titelafbeelding van 2 MB.
- Sprites van Nintendo/Game Freak blijven hun eigendom; de eigen sprites van de hack zijn van de maker. Verzin geen recensies, downloadcijfers, community-claims of releasedata.

## Product Principles

1. Opzoeken gaat boven spektakel: elk scherm beantwoordt zo snel mogelijk een vraag uit het spel.
2. Data klopt met de game: nooit afronden, hernoemen of aanvullen buiten de bron.
3. Mobiel naast de emulator is het maatgevende scenario.
4. Sfeer uit de game, maar nooit ten koste van leesbaarheid van tabellen.

## Accessibility & Inclusion

Leesbare tabellen op 390 px, voldoende contrast in licht en donker thema, toetsenbordbediening van zoeken en drawer, en respect voor `prefers-reduced-motion`.
