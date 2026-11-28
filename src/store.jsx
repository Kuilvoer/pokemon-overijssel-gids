import { createContext, useCallback, useContext, useEffect, useState } from 'react'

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

function build(D, sprites, spriteNames, trainerSprites) {
  const dexMap = new Map(D.dex.map(r => [r[1], r]))
  const gymUse = new Map()
  D.gyms.forEach(g => g.team.forEach(t => {
    if (!gymUse.has(t[0])) gymUse.set(t[0], [])
    gymUse.get(t[0]).push({ title: g.title, lv: t[1] })
  }))
  const names = [...dexMap.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const josNames = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed']
  const tipNames = ['Starter', 'Exp. Share', 'Jos Bovenmars', 'Gymbeloning', 'Kaizo-regels', 'Pokémon cadeau']
  return {
    D, sprites, spriteNames, trainerSprites, dexMap,
    moveMap: new Map(D.moves.map(r => [r[0], r])),
    abilMap: new Map(D.abil.map(r => [r[0], r[1]])),
    learnBy: group(D.learn, 0), wildBy: group(D.wild, 3), trainBy: group(D.trainers, 4),
    gymUse,
    linkRe: new RegExp('(?<![\\w])(' + names.join('|') + ')(?![\\w])', 'g'),
    routeRows: D.start.filter(r => r.length === 6 && /^(Gym \d|League)/.test(r[0])),
    tips: D.start.filter(r => r.length === 2 && tipNames.includes(r[0])),
    jos: D.start.filter(r => r.length === 2 && josNames.includes(r[0])),
  }
}

export function DataProvider({ children }) {
  const [ctx, setCtx] = useState(null)
  const [err, setErr] = useState(null)
  const [detail, setDetail] = useState([])
  useEffect(() => {
    Promise.all([
      fetch(BASE + 'data.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json() }),
      ...['sprites/manifest.json', 'sprites/names.json', 'sprites/trainers/manifest.json']
        .map(f => fetch(BASE + f).then(r => (r.ok ? r.json() : {})).catch(() => ({}))),
    ]).then(([D, m, names, trainers]) => setCtx(build(D, m, names, trainers))).catch(setErr)
  }, [])
  const open = useCallback((kind, name) => setDetail(s => [...s, { kind, name }]), [])
  const back = useCallback(() => setDetail(s => s.slice(0, -1)), [])
  const close = useCallback(() => setDetail([]), [])
  if (err) return <div className="p-10 text-center text-muted">De gegevens konden niet worden geladen ({String(err.message || err)}). Vernieuw de pagina.</div>
  if (!ctx) return <div className="p-20 text-center text-muted">Gids laden…</div>
  return <Ctx.Provider value={{ ...ctx, open, back, close, detail }}>{children}</Ctx.Provider>
}

/* Filterstand blijft bewaard tijdens het wisselen van pagina. */
const saved = new Map()
export function useFilters(id, init) {
  const [, force] = useState(0)
  if (!saved.has(id)) saved.set(id, { ...init })
  const set = useCallback(p => { saved.set(id, { ...saved.get(id), ...p }); force(n => n + 1) }, [id])
  return [saved.get(id), set]
}
export const presetFilters = (id, p) => saved.set(id, { ...(saved.get(id) || {}), ...p })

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
