# Pokémon Overijssel Gids

React 19 + Tailwind CSS 4 + Vite. Alle gegevens staan in `public/data.json` (uit de Excel-gids, versie 1.0).

    npm install
    npm run dev       # ontwikkelen
    npm run build     # statische site in dist/, te hosten waar je wilt
    npm run sprites   # na het toevoegen van eigen sprites in public/sprites

`dist/` bevat een kant-en-klare build die direct te hosten is (open via een webserver, niet via file://).

## Eigen sprites
Zie `public/sprites/README.md`. Zonder sprites toont de site een embleem in de typekleuren.

## Structuur
- `src/store.jsx`   data laden, indexen, filterstand, hash-router
- `src/ui.jsx`      type-chips, sprite-component, tabellen, formulierelementen
- `src/views/`      de elf pagina's
- `src/Drawer.jsx`  detailpaneel voor Pokémon, moves en abilities
