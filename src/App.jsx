import { useEffect, useMemo, useRef, useState } from 'react'
import { LuSearch, LuSun, LuMoon } from 'react-icons/lu'
import { DataProvider, norm, presetFilters, useData, useHash } from './store.jsx'
import { cx } from './ui.jsx'
import { parseGym } from './views/Gyms.jsx'
import Drawer from './Drawer.jsx'
import Start from './views/Start.jsx'
import Gyms from './views/Gyms.jsx'
import Trainers from './views/Trainers.jsx'
import { Wild, Items, Shops } from './views/World.jsx'
import { Dex, Learn, Tms, Moves, Abilities } from './views/Reference.jsx'
import Npcs from './views/Npcs.jsx'
import Extra from './views/Extra.jsx'
import Plan from './views/Plan.jsx'
import Postgame from './views/Postgame.jsx'
import Kaart from './views/Kaart.jsx'
import Bijzonder from './views/Bijzonder.jsx'

const NAV = [
  ['Route', 'route', [['start', 'Start', () => ''], ['stappen', 'Stappenplan', d => d.D.extra.route.stappen.length], ['gyms', 'Gyms & League', d => d.D.gyms.length], ['trainers', 'Trainers', d => new Set(d.D.trainers.map(r => r[11])).size], ['npcs', "NPC's", d => { const n = d.D.extra.npcs; return n.helpers.length + n.missies.length + n.gevers.length }], ['extra', "Extra's", () => ''], ['postgame', 'Na de League', () => '']]],
  ['Wereld', 'wereld', [['kaart', 'Kaart', d => d.kaart?.plekken.length ?? ''], ['wild', 'Wilde Pokémon', d => new Set(d.D.wild.map(r => r[1])).size], ['bijzonder', 'Bijzondere Pokémon', d => d.D.wild.filter(r => r[2] === 'Terugkerend').length], ['items', 'Items', d => d.D.items.length], ['winkels', 'Winkels', d => new Set(d.D.shops.map(r => r[1])).size]]],
  ['Naslag', 'naslag', [['pokedex', 'Pokédex', d => d.D.dex.length], ['leersets', 'Leersets', d => d.learnBy.size], ['tms', "TM's en HM's", d => d.D.tms.length], ['moves', 'Moves', d => d.D.moves.length], ['abilities', 'Abilities', d => d.D.abil.length]]],
]
const VIEWS = { start: Start, stappen: Plan, gyms: Gyms, trainers: Trainers, npcs: Npcs, extra: Extra, postgame: Postgame, kaart: Kaart, wild: Wild, bijzonder: Bijzonder, items: Items, winkels: Shops, pokedex: Dex, leersets: Learn, tms: Tms, moves: Moves, abilities: Abilities }

function Brand({ className }) {
  const { versie } = useData()
  return (
    <a href="#start" className={cx('block no-underline', className)}>
      <b className="block font-pixel text-[22px] leading-[1.05] text-enamel-ink">Pokémon <span className="text-naslag">Overijssel</span></b>
      <small className="mt-1 block text-[13px] text-enamel-muted">Complete gids <span className="ml-1 tabular-nums opacity-80">v{versie}</span></small>
    </a>
  )
}

/* Desktop: verticaal lijnendiagram. Elke groep is een lijn, elke pagina een halte. */
function Rail({ view, inert }) {
  const d = useData()
  return (
    <nav aria-label="Gids" inert={inert} className="sticky top-0 h-screen overflow-y-auto bg-enamel px-4 py-6 max-[900px]:hidden">
      <Brand className="px-2" />
      {NAV.map(([g, line, items]) => (
        <div key={g} className="mt-7">
          <p className="mb-1.5 px-2 text-[13px] font-extrabold tracking-wide text-enamel-muted">{g}</p>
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
  const [q, setQ] = useState(''), [openList, setOpenList] = useState(false), [act, setAct] = useState(0)
  const box = useRef(null), input = useRef(null)
  const idx = useMemo(() => {
    const a = []
    d.D.dex.forEach(r => a.push({ t: 'mon', n: r[1], e: 'Pokémon #' + r[0], k: norm(r[1]) }))
    d.D.moves.forEach(r => a.push({ t: 'move', n: r[0], e: 'Move, ' + r[1], k: norm(r[0]) }))
    d.D.abil.forEach(r => a.push({ t: 'abil', n: r[0], e: 'Ability', k: norm(r[0]) }))
    ;[...new Set(d.D.items.map(r => r[2]))].filter(n => !d.dexMap.has(n)).forEach(n => a.push({ t: 'item', n, e: 'Item', k: norm(n) }))
    const gevonden = new Set(d.D.items.map(r => r[2]))
    ;[...new Set(d.D.shops.map(r => r[2]))].filter(n => !gevonden.has(n)).forEach(n => a.push({ t: 'winkel', n, e: 'In de winkel', k: norm(n) }))
    const x = d.D.extra
    ;[['stappen', 'Stappenplan', 'Route'], ['extra', x.wadden.titel, "Extra's"], ['extra', x.cafes.titel, "Extra's"], ['extra', x.duo.titel, "Extra's"], ['postgame', 'Rematches', 'Na de League'], ['postgame', x.mega.titel, 'Na de League'],
      ['bijzonder', 'Bijzondere Pokémon', 'Wereld'], ['npcs', 'Missies', "NPC's"], ['npcs', 'Move relearner', "NPC's"],
      ...x.npcs.helpers.filter(h => h.naam !== 'Caféhouder').map(h => ['npcs', h.naam, h.rol]), ...x.npcs.missies.filter(m => !m.spoiler).map(m => ['npcs', m.naam, 'Missie']), ...x.cafes.lijst.map(c => ['extra', c.naam, 'Café in ' + c.plaats])].forEach(([view, n, e]) => a.push({ t: 'view', view, n, e, k: norm(n) }))
    d.D.gyms.map(parseGym).forEach((p, sel) => {
      const e = p.kind === 'gym' ? `Gym ${p.n}, ${p.city}` : p.kind === 'e4' ? `Elite Four ${p.n}` : 'Champion'
      a.push({ t: 'gym', n: p.leader, e, sel, k: norm(p.leader) })
      if (p.kind === 'gym') a.push({ t: 'gym', n: p.city, e: `Gym ${p.n}, ${p.leader}`, sel, k: norm(p.city) })
    })
    d.kaart?.plekken.forEach(p => a.push({ t: 'plek', n: p.naam, e: 'Kaart', k: norm(p.naam) }))
    ;[...new Set(d.D.wild.map(r => r[1]))].forEach(n => a.push({ t: 'loc', n, e: 'Wilde Pokémon', k: norm(n) }))
    ;[...new Map(d.D.trainers.map(r => [r[2], r[1]]))].forEach(([n, l]) => a.push({ t: 'trainer', n, e: 'Trainer, ' + l, k: norm(n) }))
    d.D.tms.forEach(r => a.push({ t: 'move', n: r[1], label: `${r[0]} ${r[1]}`, e: r[0][0] === 'H' ? 'HM' : 'TM', k: norm(r[0] + ' ' + r[1]) }))
    return a
  }, [d])
  const nq = norm(q.trim())
  const hits = nq ? idx.filter(i => i.k.includes(nq)).sort((a, b) => (b.k.startsWith(nq) - a.k.startsWith(nq)) || a.k.length - b.k.length).slice(0, 10) : []
  useEffect(() => {
    const f = e => { if (!box.current?.contains(e.target)) setOpenList(false) }
    /* '/' springt naar het zoekveld, zoals op veel naslagsites. */
    const k = e => { if (e.key === '/' && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) { e.preventDefault(); input.current?.focus() } }
    document.addEventListener('click', f); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('click', f); document.removeEventListener('keydown', k) }
  }, [])
  const go = (view, id, p) => { presetFilters(id, p); location.hash = view }
  const pick = h => {
    setOpenList(false); setQ(''); input.current?.blur()
    if (h.t === 'item') go('items', 'items', { q: h.n, l: '', h: '', b: '' })
    else if (h.t === 'winkel') go('winkels', 'shops', { q: h.n, l: '', b: '' })
    else if (h.t === 'view') location.hash = h.view
    else if (h.t === 'gym') go('gyms', 'gym', { sel: h.sel })
    else if (h.t === 'loc') go('wild', 'wild', { l: h.n, q: '', m: '', b: '' })
    else if (h.t === 'trainer') go('trainers', 'trainers', { q: h.n, b: '', l: '', s: '' })
    else d.open(h.t, h.n)
  }
  const show = openList && nq
  const onKey = e => {
    if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); setOpenList(true); setAct(i => (i + 1) % hits.length) }
    else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); setAct(i => (i - 1 + hits.length) % hits.length) }
    else if (e.key === 'Enter' && hits[act]) pick(hits[act])
    else if (e.key === 'Escape') setOpenList(false)
  }
  return (
    <div ref={box} className="relative max-w-[560px] flex-1 max-[900px]:order-last max-[900px]:max-w-none max-[900px]:basis-full">
      <LuSearch aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input ref={input} type="search" value={q} aria-label="Zoek in de hele gids" placeholder="Pokémon, trainer, gym, move of item" autoComplete="off"
        role="combobox" aria-expanded={!!show} aria-controls="zoeklijst" aria-autocomplete="list"
        aria-activedescendant={show && hits[act] ? `zoek-${act}` : undefined}
        onChange={e => { setQ(e.target.value); setAct(0); setOpenList(true) }} onFocus={() => setOpenList(true)} onKeyDown={onKey}
        className="h-12 w-full rounded-full border-[1.5px] border-line bg-card pl-10 pr-4 text-ink outline-none placeholder:text-muted focus:border-knoop focus:ring-3 focus:ring-knoop/25 max-[900px]:border-enamel-line" />
      <p className="sr-only" aria-live="polite">{show ? (hits.length ? `${hits.length} resultaten` : 'Niets gevonden') : ''}</p>
      {show && (
        <div id="zoeklijst" role="listbox" aria-label="Zoekresultaten" className="pop absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-[60vh] overflow-auto rounded-xl border border-line bg-card p-1.5 text-ink shadow-[0_12px_32px_-12px_rgba(8,27,38,.45)]">
          {hits.length ? hits.map((h, i) => (
            <div key={i} id={`zoek-${i}`} role="option" aria-selected={i === act} onMouseDown={e => e.preventDefault()} onClick={() => pick(h)} onMouseEnter={() => setAct(i)}
              className={cx('flex w-full cursor-pointer justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-100', i === act && 'bg-soft')}>
              <span>{h.label || h.n}</span><em className="text-right text-[13px] not-italic text-muted">{h.e}</em>
            </div>)) : <p className="m-2.5 text-muted">Niets gevonden. Probeer een Pokémon, trainer, gym, plaats of move.</p>}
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
  const { detail } = useData()
  const busy = detail.length > 0
  useEffect(() => { window.scrollTo(0, 0) }, [view])
  return (
    <div className="min-h-screen min-[901px]:grid min-[901px]:grid-cols-[264px_minmax(0,1fr)]">
      <Rail view={view} inert={busy} />
      <div className="min-w-0" inert={busy}>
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
