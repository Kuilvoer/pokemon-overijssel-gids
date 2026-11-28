import { useEffect, useMemo, useRef, useState } from 'react'
import { LuSearch, LuSun, LuMoon } from 'react-icons/lu'
import { DataProvider, norm, presetFilters, useData, useHash } from './store.jsx'
import { cx } from './ui.jsx'
import Drawer from './Drawer.jsx'
import Start from './views/Start.jsx'
import Gyms from './views/Gyms.jsx'
import Trainers from './views/Trainers.jsx'
import { Wild, Items, Shops } from './views/World.jsx'
import { Dex, Learn, Tms, Moves, Abilities } from './views/Reference.jsx'

const NAV = [
  ['Route', 'route', [['start', 'Start', () => ''], ['gyms', 'Gyms & League', d => d.D.gyms.length], ['trainers', 'Trainers', d => new Set(d.D.trainers.map(r => r[1] + r[2])).size]]],
  ['Wereld', 'wereld', [['wild', 'Wilde Pokémon', d => new Set(d.D.wild.map(r => r[1])).size], ['items', 'Items', d => d.D.items.length], ['winkels', 'Winkels', d => new Set(d.D.shops.map(r => r[1])).size]]],
  ['Naslag', 'naslag', [['pokedex', 'Pokédex', d => d.D.dex.length], ['leersets', 'Leersets', d => d.learnBy.size], ['tms', "TM's en HM's", d => d.D.tms.length], ['moves', 'Moves', d => d.D.moves.length], ['abilities', 'Abilities', d => d.D.abil.length]]],
]
const VIEWS = { start: Start, gyms: Gyms, trainers: Trainers, wild: Wild, items: Items, winkels: Shops, pokedex: Dex, leersets: Learn, tms: Tms, moves: Moves, abilities: Abilities }

function Brand({ className }) {
  return (
    <a href="#start" className={cx('block no-underline', className)}>
      <b className="block font-pixel text-[22px] leading-[1.05] text-enamel-ink">Pokémon <span className="text-naslag">Overijssel</span></b>
      <small className="mt-1 block text-[13px] text-enamel-muted">Complete gids · versie 1.0</small>
    </a>
  )
}

/* Desktop: verticaal lijnendiagram. Elke groep is een lijn, elke pagina een halte. */
function Rail({ view }) {
  const d = useData()
  return (
    <nav aria-label="Gids" className="sticky top-0 h-screen overflow-y-auto bg-enamel px-4 py-6 max-[900px]:hidden">
      <Brand className="px-2" />
      {NAV.map(([g, line, items]) => (
        <div key={g} className="mt-7">
          <h2 className="mb-1.5 px-2 text-[13px] font-extrabold tracking-wide text-enamel-muted">{g}</h2>
          <ul className="lijn relative m-0 list-none p-0" style={{ '--c': `var(--line-${line})` }}>
            {items.map(([id, label, count]) => (
              <li key={id}>
                <a href={`#${id}`} aria-current={view === id ? 'page' : undefined}
                  className={cx('flex items-center gap-3 rounded-lg py-1.5 transition-colors duration-150 pl-1 pr-2.5 text-[15px] font-semibold text-enamel-ink no-underline',
                    view === id ? 'bg-enamel-2' : 'hover:bg-enamel-2/60')}>
                  <span aria-hidden className="halte" />
                  <span className="flex-1">{label}</span>
                  <span className="text-xs font-semibold tabular-nums text-enamel-muted">{count(d)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/* Mobiel: dezelfde lijnen als horizontale strook, de lijnkleur als onderstreping. */
function MobileLines({ view }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [view])
  return (
    <nav ref={ref} aria-label="Gids" className="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] min-[901px]:hidden">
      {NAV.flatMap(([, line, items]) => items.map(([id, label]) => (
        <a key={id} href={`#${id}`} aria-current={view === id ? 'page' : undefined} style={{ '--c': `var(--line-${line})` }}
          className={cx('shrink-0 whitespace-nowrap rounded-t-md border-b-[3px] border-[var(--c)] px-2.5 pb-1.5 pt-2 text-[14px] font-semibold no-underline',
            view === id ? 'bg-enamel-2 text-white' : 'text-enamel-muted')}>{label}</a>
      )))}
    </nav>
  )
}

function GlobalSearch() {
  const d = useData()
  const [q, setQ] = useState(''), [openList, setOpenList] = useState(false)
  const box = useRef(null)
  const idx = useMemo(() => {
    const a = []
    d.D.dex.forEach(r => a.push({ t: 'mon', n: r[1], e: 'Pokémon #' + r[0], k: norm(r[1]) }))
    d.D.moves.forEach(r => a.push({ t: 'move', n: r[0], e: 'Move, ' + r[1], k: norm(r[0]) }))
    d.D.abil.forEach(r => a.push({ t: 'abil', n: r[0], e: 'Ability', k: norm(r[0]) }))
    ;[...new Set(d.D.items.map(r => r[2]))].filter(n => !d.dexMap.has(n)).forEach(n => a.push({ t: 'item', n, e: 'Item', k: norm(n) }))
    return a
  }, [d])
  const nq = norm(q.trim())
  const hits = nq ? idx.filter(i => i.k.includes(nq)).sort((a, b) => (b.k.startsWith(nq) - a.k.startsWith(nq)) || a.k.length - b.k.length).slice(0, 10) : []
  useEffect(() => {
    const f = e => { if (!box.current?.contains(e.target)) setOpenList(false) }
    document.addEventListener('click', f); return () => document.removeEventListener('click', f)
  }, [])
  const pick = h => {
    setOpenList(false); setQ('')
    if (h.t === 'item') { presetFilters('items', { q: h.n, l: '', h: '', b: '' }); location.hash === '#items' ? location.reload() : (location.hash = 'items') }
    else d.open(h.t, h.n)
  }
  return (
    <div ref={box} className="relative max-w-[560px] flex-1 max-[900px]:order-last max-[900px]:max-w-none max-[900px]:basis-full">
      <LuSearch aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input type="search" value={q} aria-label="Zoek in de hele gids" placeholder="Pokémon, move, ability of item" autoComplete="off"
        onChange={e => { setQ(e.target.value); setOpenList(true) }} onFocus={() => setOpenList(true)}
        onKeyDown={e => { if (e.key === 'Enter' && hits[0]) pick(hits[0]); if (e.key === 'Escape') setOpenList(false) }}
        className="h-12 w-full rounded-full border-[1.5px] border-line bg-card pl-10 pr-4 text-ink outline-none placeholder:text-muted focus:border-knoop focus:ring-3 focus:ring-knoop/25 max-[900px]:border-enamel-line" />
      {openList && nq && (
        <div className="pop absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-[60vh] overflow-auto rounded-xl border border-line bg-card p-1.5 text-ink shadow-[0_12px_32px_-12px_rgba(8,27,38,.45)]">
          {hits.length ? hits.map(h => (
            <button key={h.t + h.n} type="button" onClick={() => pick(h)} className="flex w-full justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-100 hover:bg-soft focus-visible:bg-soft">
              <span>{h.n}</span><em className="text-[13px] not-italic text-muted">{h.e}</em>
            </button>)) : <p className="m-2.5 text-muted">Niets gevonden.</p>}
        </div>
      )}
    </div>
  )
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const toggle = () => {
    const n = !dark; setDark(n)
    document.documentElement.classList.toggle('dark', n)
    try { localStorage.setItem('ov-theme', n ? 'dark' : 'light') } catch (e) {}
  }
  return (
    <button type="button" onClick={toggle} aria-label={dark ? 'Schakel naar licht thema' : 'Schakel naar donker thema'}
      className="press grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-line bg-card text-ink hover:border-knoop max-[900px]:border-enamel-line max-[900px]:bg-enamel-2 max-[900px]:text-enamel-ink">
      {dark ? <LuSun aria-hidden /> : <LuMoon aria-hidden />}
    </button>
  )
}

function Shell() {
  const hash = useHash()
  const view = VIEWS[hash] ? hash : 'start'
  const View = VIEWS[view]
  useEffect(() => { window.scrollTo(0, 0) }, [view])
  return (
    <div className="min-h-screen min-[901px]:grid min-[901px]:grid-cols-[264px_minmax(0,1fr)]">
      <Rail view={view} />
      <div className="min-w-0">
        <header className="z-20 border-b border-line bg-paper/90 backdrop-blur min-[901px]:sticky min-[901px]:top-0 max-[900px]:border-enamel-line max-[900px]:bg-enamel">
          <div className="flex items-center gap-3 px-[clamp(16px,3vw,36px)] py-3 max-[900px]:flex-wrap">
            <Brand className="flex-1 min-[901px]:hidden" />
            <GlobalSearch /><ThemeToggle />
          </div>
          <MobileLines view={view} />
        </header>
        <main key={view} className="view-in mx-auto max-w-[1280px] px-[clamp(16px,3vw,36px)] pb-20 pt-[clamp(20px,3vw,40px)]"><View /></main>
      </div>
      <Drawer />
    </div>
  )
}

export default function App() {
  return <DataProvider><Shell /></DataProvider>
}
