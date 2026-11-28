import { useDeferredValue, useMemo, useState } from 'react'
import { norm, useData, useFilters } from '../store.jsx'
import { Count, Controls, Empty, PageHead, SearchField, SelectField, badgeOpts, optsOf } from '../ui.jsx'
import { TrainerCard } from './Gyms.jsx'

export default function Trainers() {
  const { D } = useData()
  const [f, set] = useFilters('trainers', { q: '', b: '', l: '', s: '' })
  const groups = useMemo(() => {
    const g = []; let key = ''
    D.trainers.forEach(r => { const k = r[11]; if (k !== key) { g.push([]); key = k } g[g.length - 1].push(r) })
    return g.map(rows => ({ rows, text: norm(rows.map(r => [r[1], r[2], r[4], r[10], r[12] || ''].join(' ')).join(' ')) }))
  }, [D])
  /* Typen blijft vloeiend: de lijst volgt de zoekterm net na de toetsaanslag. */
  const q = norm(useDeferredValue(f.q))
  const [limit, setLimit] = useState(24)
  const list = useMemo(() => groups.filter(({ rows: g, text }) => (!f.b || String(g[0][0]) === f.b) && (!f.l || g[0][1] === f.l) && (!f.s || g[0][3] === f.s) &&
    (!q || text.includes(q))).map(x => x.rows), [groups, f.b, f.l, f.s, q])
  return (
    <>
      <PageHead title="Trainers" text="Alle trainers buiten de gymleiders en de League. Het aantal badges is wat je nodig hebt om er te komen." />
      <Controls>
        <SearchField label="Zoeken" placeholder="Trainer, Pokémon of move" value={f.q} onChange={q => set({ q })} />
        <SelectField label="Badges" value={f.b} onChange={b => set({ b })} options={badgeOpts} />
        <SelectField label="Locatie" value={f.l} onChange={l => set({ l })} options={optsOf(D.trainers, 1, 'Alle locaties')} />
        <SelectField label="Soort" value={f.s} onChange={s => set({ s })} options={[['', 'Alle soorten'], ['Normaal', 'Normaal'], ['Gym', 'Gymtrainer'], ['Verhaal', 'Verhaal']]} />
      </Controls>
      <Count>{list.length} trainers</Count>
      <div className="grid items-start gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr))]">
        {list.length ? list.slice(0, limit).map(rows => <TrainerCard key={rows[0][11]} rows={rows} level={2} />) : <Empty>Geen trainers gevonden. Pas je filters aan.</Empty>}
      </div>
      {list.length > limit && (
        <button type="button" onClick={() => setLimit(l => l + 24)} className="press mx-auto mt-5 flex rounded-lg border-[1.5px] border-[var(--field-line)] bg-card px-4 py-2 font-semibold">
          Toon meer trainers ({list.length - limit} over)
        </button>
      )}
    </>
  )
}
