# Pokémon Overijssel Gids

React 19 + Tailwind CSS 4 + Vite. Alle gegevens staan in `public/data.json` (versie 3.0, gemaakt uit de broncode van de game).

    npm install
    npm run dev       # ontwikkelen
    npm run build     # statische site in dist/, te hosten waar je wilt
    npm run sprites   # na het toevoegen van eigen sprites in public/sprites

`dist/` bevat een kant-en-klare build die direct te hosten is (open via een webserver, niet via file://).

## Eigen sprites
Zie `public/sprites/README.md`. Zonder sprites toont de site een embleem in de typekleuren.

## Bijwerken naar een nieuwe gameversie
1. `python3 scripts/extract-data.py --tag hh-v3.0 --out public/data.json` leest de tag uit de game-repo. Vaste teksten staan in `scripts/gids_teksten.json`.
2. `python3 scripts/extract-sprites.py --rom "Pokemon Overijssel 3.0.gba"` en daarna `npm run sprites`. De ROM staat in `.gitignore`.
3. `python3 scripts/extract-kaart.py --tag hh-v3.0` tekent de wereldkaart en alle plekken naar `public/kaart/`.
4. `python3 scripts/extract-npcs.py --tag hh-v3.0` haalt de sprites van de NPC's naar `public/sprites/npcs/`.
5. `python3 -m unittest discover -s scripts -p 'test_*.py'` controleert de data en de sprites.

## Structuur
- `src/store.jsx`   data laden, indexen, filterstand, hash-router
- `src/ui.jsx`      type-chips, sprite-component, tabellen, formulierelementen
- `src/views/`      de pagina's
- `src/Drawer.jsx`  detailpaneel voor Pokémon, moves en abilities
