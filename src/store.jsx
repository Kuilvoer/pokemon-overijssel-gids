import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

export const BASE = import.meta.env.BASE_URL
const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

const group = (arr, i) => {
  const m = new Map()
  arr.forEach(r => { if (!m.has(r[i])) m.set(r[i], []); m.get(r[i]).push(r) })
  return m
}
export const has = v => v !== null && v !== undefined && v !== '' && v !== '—'
export const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function build(D, sprites, spriteNames, trainerSprites, kaart) {
  const dexMap = new Map(D.dex.map(r => [r[1], r]))
  const gymUse = new Map()
  D.gyms.forEach(g => [[g.team, ''], [g.rematch || [], g.title.startsWith('Gym') ? ' (rematch)' : ' (ronde 2)']].forEach(([team, extra]) => team.forEach(t => {
    if (t[0] === 'Na de badge') return
    if (!gymUse.has(t[0])) gymUse.set(t[0], [])
    gymUse.get(t[0]).push({ title: g.title + extra, lv: t[1] })
  })))
  const names = [...dexMap.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  /* Startteksten staan in vaste blokken: tips tussen 'Handig om te weten' en de Jos-kop, daarna Jos' teams. */
  const at = t => D.start.findIndex(r => r[0] === t)
  const tipsAt = at('Handig om te weten'), josAt = at('Jos Bovenmars: trainingsteams')
  const versie = (String(D.start[1]?.[0] || '').match(/versie ([\d.]+)/) || [])[1] || ''
  return {
    D, sprites, spriteNames, trainerSprites, dexMap, kaart: kaart.plekken ? kaart : null,
    moveMap: new Map(D.moves.map(r => [r[0], r])),
    abilMap: new Map(D.abil.map(r => [r[0], r[1]])),
    learnBy: group(D.learn, 0), wildBy: group(D.wild, 3), trainBy: group(D.trainers, 4),
    gymUse,
    linkRe: new RegExp('(?<![\\w])(' + names.join('|') + ')(?![\\w])', 'g'),
    routeRows: D.start.filter(r => r.length === 6 && /^(Gym \d|League)/.test(r[0])),
    tips: D.start.slice(tipsAt + 1, josAt).filter(r => r.length === 2),
    jos: D.start.slice(josAt + 1).filter(r => r.length === 2),
    versie,
  }
}

export function DataProvider({ children }) {
  const [ctx, setCtx] = useState(null)
  const [err, setErr] = useState(null)
  const [detail, setDetail] = useState([])
  useEffect(() => {
    Promise.all([
      fetch(BASE + 'data.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json() }),
      ...['sprites/manifest.json', 'sprites/names.json', 'sprites/trainers/manifest.json', 'kaart/kaart.json']
        .map(f => fetch(BASE + f).then(r => (r.ok ? r.json() : {})).catch(() => ({}))),
    ]).then(r => setCtx(build(...r))).catch(setErr)
  }, [])
  /* De drawer staat in de browsergeschiedenis: de terug-knop of -veeggebaar sluit hem, niet de pagina eronder. */
  const stack = useRef([])
  const sync = n => { stack.current = stack.current.slice(0, n); setDetail(stack.current) }
  const open = useCallback((kind, name) => {
    stack.current = [...stack.current, { kind, name }]
    history.pushState({ ovDrawer: stack.current.length }, '')
    setDetail(stack.current)
  }, [])
  const back = useCallback(() => { if (stack.current.length) history.back() }, [])
  const close = useCallback(() => { const n = stack.current.length; if (n) history.go(-n) }, [])
  useEffect(() => {
    const f = () => sync(history.state?.ovDrawer || 0)
    window.addEventListener('popstate', f)
    return () => window.removeEventListener('popstate', f)
  }, [])
  if (err) return <div className="p-10 text-center text-muted">De gegevens konden niet worden geladen ({String(err.message || err)}). Vernieuw de pagina.</div>
  if (!ctx) return <div className="p-20 text-center text-muted">Gids laden…</div>
  return <Ctx.Provider value={{ ...ctx, open, back, close, detail }}>{children}</Ctx.Provider>
}

/* Kleine persoonlijke stand (voortgang, gevangen) in de browser. Zonder opslag werkt hij tot je de pagina sluit. */
export function useOpslag(key, init) {
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? init } catch { return init } })
  const set = useCallback(n => { setV(n); try { localStorage.setItem(key, JSON.stringify(n)) } catch { /* privémodus */ } }, [key])
  return [v, set]
}

/* Spring naar een andere pagina met de juiste filters al ingevuld. */
const naar = (view, id, p) => { presetFilters(id, p); location.hash = view }
export const naarGym = (sel, ronde = 0) => naar('gyms', 'gym', { sel, ronde })
export const naarTrainers = l => naar('trainers', 'trainers', { q: '', b: '', l, s: '' })
export const naarWild = l => naar('wild', 'wild', { q: '', l, m: '', b: '' })
export const naarWinkel = l => naar('winkels', 'shops', { q: '', l, b: '' })

/* Trainers die aan een voorwaarde voldoen, één lijst rijen per trainer-ID. */
export const trainersWaar = (D, f) => [...group(D.trainers.filter(f), 11).values()]

/* Filterstand blijft bewaard tijdens het wisselen van pagina. */
const saved = new Map()
export function useFilters(id, init) {
  const [, force] = useState(0)
  // Een link (Start, zoeken) kan filters zetten voordat de pagina ooit open was: vul dan de ontbrekende standaarden aan.
  const cur = saved.get(id)
  if (!cur || Object.keys(init).some(k => !(k in cur))) saved.set(id, { ...init, ...cur })
  const set = useCallback(p => { saved.set(id, { ...saved.get(id), ...p }); force(n => n + 1) }, [id])
  useEffect(() => {
    const f = e => { if (e.detail === id) force(n => n + 1) }
    window.addEventListener('ov-filters', f)
    return () => window.removeEventListener('ov-filters', f)
  }, [id])
  return [saved.get(id), set]
}
/* Zet filters van buitenaf (zoeken, Start) en laat een open view meteen bijwerken: geen reload nodig. */
export const presetFilters = (id, p) => {
  saved.set(id, { ...(saved.get(id) || {}), ...p })
  window.dispatchEvent(new CustomEvent('ov-filters', { detail: id }))
}

export function useHash() {
  const read = () => (location.hash || '#start').slice(1)
  const [h, setH] = useState(read)
  useEffect(() => {
    const f = () => setH(read())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return h
}
