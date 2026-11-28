import { norm, useData, useFilters } from '../store.jsx'
import { Count, Controls, Empty, PageHead, SearchField, SelectField, badgeOpts, optsOf } from '../ui.jsx'
import { TrainerCard } from './Gyms.jsx'

export default function Trainers() {
  const { D } = useData()
  const [f, set] = useFilters('trainers', { q: '', b: '', l: '', s: '' })
  const groups = []; let key = ''
  D.trainers.forEach(r => { const k = r[1] + '|' + r[2] + '|' + r[0]; if (k !== key) { groups.push([]); key = k } groups[groups.length - 1].push(r) })
  const q = norm(f.q)
  const list = groups.filter(g => (!f.b || String(g[0][0]) === f.b) && (!f.l || g[0][1] === f.l) && (!f.s || g[0][3] === f.s) &&
    (!q || g.some(r => norm([r[1], r[2], r[4], r[10]].join(' ')).includes(q))))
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
        {list.length ? list.map((rows, i) => <TrainerCard key={i} rows={rows} />) : <Empty>Geen trainers gevonden. Pas je filters aan.</Empty>}
      </div>
    </>
  )
}
