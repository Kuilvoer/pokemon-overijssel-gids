import { has, norm, useData, useFilters } from '../store.jsx'
import { BadgePill, Card, Controls, Count, Empty, Mon, MonSprite, PageHead, SearchField, SelectField, SortTable, Types, badgeOpts, optsOf, cx } from '../ui.jsx'

const METHODS = ['Gras', "Gras ('s nachts)", 'Grot', 'Surfen', 'Oude hengel', 'Goede hengel', 'Superhengel', 'Terugkerend', 'Eenmalig']
const pct = c => Math.round(c * 100) + '%'

export function Wild() {
  const { D } = useData()
  const [f, set] = useFilters('wild', { q: '', l: '', m: '', b: '' })
  const q = norm(f.q)
  const rows = D.wild.filter(r => (!f.l || r[1] === f.l) && (!f.m || r[2] === f.m) && (!f.b || String(r[0]) === f.b) && (!q || norm(r[3]).includes(q)))
  const byLoc = new Map(); rows.forEach(r => { if (!byLoc.has(r[1])) byLoc.set(r[1], []); byLoc.get(r[1]).push(r) })
  const locs = [...new Set(D.wild.map(r => r[1]))]
  return (
    <>
      <PageHead title="Wilde Pokémon" text="Waar je ze vindt, welk level ze hebben en hoe vaak je ze ziet. De kans geldt binnen één methode (gras, surfen of die hengel). Surfen kan vanaf badge 4. Nacht is van 18 tot 4 uur. Terugkerend: staat zichtbaar op een plek en komt de volgende dag terug, tot je hem vangt. Eenmalig: een verrassing die je maar één keer tegenkomt." />
      <Controls>
        <SearchField label="Zoek een Pokémon" placeholder="Bijvoorbeeld Gible" value={f.q} onChange={q => set({ q })} />
        <SelectField label="Locatie" value={f.l} onChange={l => set({ l })} options={[['', 'Alle locaties'], ...locs.map(l => [l, l])]} />
        <SelectField label="Methode" value={f.m} onChange={m => set({ m })} options={[['', 'Alle methoden'], ...METHODS.map(m => [m, m])]} />
        <SelectField label="Badges" value={f.b} onChange={b => set({ b })} options={badgeOpts} />
      </Controls>
      <Count>{rows.length} ontmoetingen op {byLoc.size} locaties</Count>
      {byLoc.size === 0 && <Empty />}
      <div className="flex flex-col gap-3.5">
        {[...byLoc].map(([loc, rs]) => {
          const byM = new Map(); rs.forEach(r => { if (!byM.has(r[2])) byM.set(r[2], []); byM.get(r[2]).push(r) })
          const ms = [...byM.keys()].sort((a, b) => METHODS.indexOf(a) - METHODS.indexOf(b))
          return (
            <Card key={loc} className="overflow-hidden">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft px-3.5 py-2.5">
                <h2 className="text-[1.375rem] font-extrabold">{loc}</h2><BadgePill b={rs[0][0]} />
              </header>
              <div className="grid [grid-template-columns:repeat(auto-fit,minmax(310px,1fr))]">
                {ms.map(m => (
                  <div key={m} className="border-b border-r border-line px-3.5 pb-3 pt-2.5">
                    <h3 className="mb-1.5 text-[15px] font-extrabold text-water">{m}</h3>
                    <table className="w-full border-collapse text-sm">
                      <thead><tr className="text-left text-[12.5px] text-muted"><th className="px-1.5 py-1 font-semibold">Pokémon</th><th className="px-1.5 py-1 font-semibold">Lv</th><th className="px-1.5 py-1 font-semibold">Kans</th></tr></thead>
                      <tbody>
                        {byM.get(m).slice().sort((a, b) => b[8] - a[8]).map((r, i) => (
                          <tr key={i} className="border-t border-dashed border-line align-middle">
                            <td className="px-1.5 py-1.5"><div className="flex items-center gap-2"><MonSprite name={r[3]} size={36} /><div><Mon name={r[3]} /><div className="mt-0.5"><Types a={r[4]} b={r[5]} compact /></div></div></div></td>
                            <td className="whitespace-nowrap px-1.5 py-1.5 tabular-nums">{r[6] === r[7] ? r[6] : `${r[6]}–${r[7]}`}</td>
                            <td className="px-1.5 py-1.5">{r[8] == null ? <span className="text-[13px] text-muted">{m === 'Eenmalig' ? 'één keer' : 'vaste plek'}</span> : <div className="flex items-center gap-2"><span aria-hidden className="block h-2 w-16 overflow-hidden rounded-r bg-soft sm:w-28"><i className="block h-full rounded-r bg-water" style={{ width: `${Math.max(3, r[8] * 100)}%` }} /></span><b className="text-[13px] tabular-nums">{pct(r[8])}</b></div>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </Card>
          )
        })}
      </div>
    </>
  )
}

export function Items() {
  const { D, dexMap } = useData()
  const [f, set] = useFilters('items', { q: '', l: '', h: '', b: '' })
  const q = norm(f.q)
  const rows = D.items.filter(r => (!f.l || r[1] === f.l) && (!f.b || String(r[0]) === f.b) &&
    (!f.h || (f.h === 'Gymbeloning' ? /^Gymbeloning|gymleider/.test(r[4]) : String(r[4]).startsWith(f.h))) && (!q || norm(r[1] + r[2] + (r[5] || '')).includes(q)))
  const cols = [
    { h: 'Item', v: r => r[2], r: r => (dexMap.has(r[2]) ? <span className="flex items-center gap-2"><MonSprite name={r[2]} size={32} /><Mon name={r[2]} /></span> : <b>{r[2]}</b>), m: 'head' },
    { h: 'Aantal', v: r => r[3], n: true, r: r => (dexMap.has(r[2]) ? 'Lv ' + r[3] : r[3]) },
    { h: 'Locatie', v: r => r[1] },
    { h: 'Hoe', v: r => r[4] || '', c: 'text-[13.5px] text-muted' },
    { h: 'Badges', v: r => r[0], n: true, r: r => <BadgePill b={r[0]} />, m: 'head' },
    { h: 'Omschrijving', v: r => r[5] || '', c: 'text-[13.5px] text-muted', m: 'text' },
  ]
  return (
    <>
      <PageHead title="Items" text="Item balls, verstopte items, besbomen, cadeaus van inwoners en beloningen per locatie. Verstopte items vind je door op de plek op A te drukken." />
      <Controls>
        <SearchField label="Zoeken" placeholder="Item of omschrijving" value={f.q} onChange={q => set({ q })} />
        <SelectField label="Locatie" value={f.l} onChange={l => set({ l })} options={optsOf(D.items, 1, 'Alle locaties')} />
        <SelectField label="Hoe" value={f.h} onChange={h => set({ h })} options={[['', 'Alles'], ['Item ball', 'Item ball'], ['Verstopt', 'Verstopt'], ['Krijg je van iemand', 'Cadeau'], ['Besboom', 'Besboom'], ['Missiebeloning', 'Missiebeloning'], ['Gymbeloning', 'Gymbeloning'], ['Postgame-beloning', 'Postgame']]} />
        <SelectField label="Badges" value={f.b} onChange={b => set({ b })} options={badgeOpts} />
      </Controls>
      <Count>{rows.length} items</Count>
      <SortTable cols={cols} rows={rows} def={{ k: 4, dir: 1 }} />
    </>
  )
}

export function Shops() {
  const { D } = useData()
  const [f, set] = useFilters('shops', { q: '', l: '', b: '' })
  const q = norm(f.q)
  const rows = D.shops.filter(r => (!f.l || r[1] === f.l) && (!f.b || String(r[0]) === f.b) && (!q || norm(r[2] + (r[4] || '')).includes(q)))
  const g = new Map(); rows.forEach(r => { if (!g.has(r[1])) g.set(r[1], []); g.get(r[1]).push(r) })
  return (
    <>
      <PageHead title="Winkels" text="Wat elke Poké Mart verkoopt, met prijzen in Poké Dollars. Ook de BP-winkel in Zwolle en de winkels van de Pokémon League." />
      <Controls>
        <SearchField label="Zoek een item" placeholder="Bijvoorbeeld Revive" value={f.q} onChange={q => set({ q })} />
        <SelectField label="Winkel" value={f.l} onChange={l => set({ l })} options={optsOf(D.shops, 1, 'Alle winkels')} />
        <SelectField label="Badges" value={f.b} onChange={b => set({ b })} options={badgeOpts} />
      </Controls>
      <Count>{g.size} winkels, {rows.length} items</Count>
      <div className="grid items-start gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr))]">
        {g.size === 0 && <Empty />}
        {[...g].map(([name, rs]) => (
          <Card key={name} className="overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft px-3.5 py-2.5"><h2 className="text-[1.125rem] font-extrabold">{name}</h2><BadgePill b={rs[0][0]} /></header>
            <table className="w-full border-collapse text-[14.5px]"><tbody>
              {rs.map((r, i) => (
                <tr key={i}><td className="border-b border-line px-3.5 py-2"><b>{r[2]}</b><div className="text-[13px] text-muted">{r[4]}</div></td>
                  <td className="whitespace-nowrap border-b border-line px-3.5 py-2 text-right font-semibold tabular-nums">{typeof r[3] === 'string' ? r[3] : '₽' + (r[3] ?? 0).toLocaleString('nl-NL')}</td></tr>
              ))}
            </tbody></table>
          </Card>
        ))}
      </div>
    </>
  )
}
