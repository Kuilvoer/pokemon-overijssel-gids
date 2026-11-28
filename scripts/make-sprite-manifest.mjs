// Scans public/sprites for files named <pokedex-nummer>.png (or .webp/.gif) and writes manifest.json.
// Run: npm run sprites
import { readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sprites')
const files = readdirSync(dir).filter(f => /^\d+\.(png|webp|gif)$/i.test(f))
const manifest = Object.fromEntries(files.map(f => [parseInt(f, 10), f]))
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest))
console.log(`${files.length} sprites in manifest.json`)
