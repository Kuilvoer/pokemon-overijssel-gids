import { useMemo } from 'react'
import { has, norm, useData, useFilters } from '../store.jsx'
import { AbilLink, Card, Controls, Count, Empty, Mon, Move, MonSprite, PageHead, Pill, SearchField, SelectField, Sprite, SortTable, StackRow, ToggleField, TypeChip, Types, tyc, typeOpts, useWide, cx } from '../ui.jsx'

export const STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']
export const SN = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed']

/* Startoptie ZWAK+: zwakke soorten krijgen de stats, types en abilities uit Radical Red. De tabel komt uit de game
   (data.json "zwak": naam -> [HP, Atk, Def, SpA, SpD, Spe, type1, type2, ability1, ability2, verborgen]). */
export const DEX_INIT = { q: '', t: '', o: 'nr', g: '', z: false }
export const useZwak = () => {
  const { D } = useData()
  return useMemo(() => new Map(Object.entries(D.zwak && !Array.isArray(D.zwak) ? D.zwak : {})), [D])
}
/* Dex-rij zoals hij met ZWAK+ is (zelfde kolommen als D.dex); z = rij uit useZwak() of undefined. */
export const zwakRij = (r, z) => z
  ? [r[0], r[1], z[6], z[7] ?? null, ...z.slice(0, 6), z.slice(0, 6).reduce((s, v) => s + v, 0), z[8], z[9], z[10], ...r.slice(14)]
  : r
/* Per stat het stuk dat ZWAK+ erbij geeft (0 als de stat gelijk blijft of lager wordt). */
export const winst = (r, s) => s.slice(4, 10).map((v, i) => Math.max(0, v - r[4 + i]))
export const verschil = (r, s) => s[10] - r[10]

function DexCard({ r: r0, zwak, aan }) {
  const { open } = useData()
  const r = aan ? zwakRij(r0, zwak) : r0
  const a = tyc(r[2]), b = has(r[3]) ? tyc(r[3]) : a
  const extra = winst(r0, r)
  const plus = verschil(r0, r)
  return (
    <button type="button" onClick={() => open('mon', r[1])}
      className="press-soft group flex flex-col overflow-hidden rounded-xl border border-line bg-card text-left transition-[box-shadow,border-color,scale] duration-200 hover:border-knoop hover:shadow-[0_10px_24px_-14px_rgba(8,27,38,.45)]">
      <span className="relative grid h-28 place-items-center" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${a} 30%, var(--card)), color-mix(in srgb, ${b} 30%, var(--card)))` }}>
        <span className="absolute left-2.5 top-2 text-[13px] font-semibold tabular-nums text-ink/75">#{String(r[0]).padStart(3, '0')}</span>
        {zwak && <span className="absolute right-2 top-1.5"><Pill tone="y">ZWAK+</Pill></span>}
        <Sprite nr={r[0]} name={r[1]} a={r[2]} b={r[3]} size={84} className="transition-transform duration-200 ease-[var(--ease-out)] motion-safe:group-hover:scale-105" />
      </span>
      <span className="flex flex-col gap-1.5 px-3 pb-3 pt-2.5">
        <span className="text-[1.125rem] font-extrabold leading-tight">{r[1]}</span>
        <Types a={r[2]} b={r[3]} compact />
        <span aria-hidden className="mt-0.5 flex h-8 items-end gap-[3px]">
          {r.slice(4, 10).map((v, i) => (
            <span key={i} className="flex flex-1 flex-col-reverse" style={{ height: `${Math.min(100, v / 1.6)}%`, minHeight: 2 }}>
              <i className="block w-full rounded-t-[2px] bg-knoop/85" style={{ flex: `${v - extra[i]} 0 0` }} />
              {extra[i] > 0 && <i className="block w-full rounded-t-[2px] border-b border-card bg-boost" style={{ flex: `${extra[i]} 0 0`, minHeight: 4 }} />}
            </span>
          ))}
        </span>
        <span className="text-[13px] text-muted">Totaal <b className="tabular-nums text-ink">{r[10]}</b>
          {plus !== 0 && <b className="ml-1 tabular-nums text-boost-ink" title={`Zonder ZWAK+: ${r0[10]}`}>{plus > 0 ? '+' : '−'}{Math.abs(plus)}</b>}</span>
      </span>
    </button>
  )
}

export function Dex() {
  const { D } = useData()
  const zwak = useZwak()
  const [f, set] = useFilters('dex', DEX_INIT)
  const q = norm(f.q)
  const list = useMemo(() => {
    const rij = r => (f.z ? zwakRij(r, zwak.get(r[1])) : r)   // met ZWAK+ aan tellen type, stats en zoeken met de nieuwe waarden
    const l = D.dex.filter(r0 => { const r = rij(r0); return (!f.t || r[2] === f.t || r[3] === f.t) && (!f.g || zwak.has(r[1]))
      && (!q || norm(r[1]).includes(q) || String(r[0]) === q.replace('#', '') || norm(r[16]).includes(q)) })
    const o = f.o
    const tot = r => rij(r)[10]
    const st = (r, i) => rij(r)[4 + i]
    return l.sort((a, b) => o === 'nr' ? a[0] - b[0] : o === 'name' ? a[1].localeCompare(b[1], 'nl') : o === 'tot' ? tot(b) - tot(a) : st(b, +o[1]) - st(a, +o[1]))
  }, [D, zwak, f.t, f.o, f.g, f.z, q])
  return (
    <>
      <PageHead title="Pokédex" text="Elke Pokémon die je kunt vangen of krijgen, plus hun evoluties. Klik een Pokémon voor stats, locaties, trainers en leerset." />
      <Controls>
        <SearchField label="Zoeken" placeholder="Naam, nummer of locatie" value={f.q} onChange={q => set({ q })} />
        <SelectField label="Type" value={f.t} onChange={t => set({ t })} options={typeOpts} />
        <SelectField label="Groep" value={f.g} onChange={g => set({ g })} options={[['', 'Alle Pokémon'], ['zwak', `ZWAK+ (${zwak.size})`]]} />
        <SelectField label="Sorteren op" value={f.o} onChange={o => set({ o })} options={[['nr', 'Nummer'], ['name', 'Naam'], ['tot', 'Totaal'], ...STATS.map((s, i) => ['s' + i, SN[i]])]} />
        <ToggleField label="ZWAK+ stats" value={f.z} onChange={z => set({ z })} hint="als Radical Red" />
      </Controls>
      <Count>{list.length} Pokémon{f.z && <> · <span className="font-semibold text-boost-ink">stats met ZWAK+</span></>}</Count>
      <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
        {list.length ? list.map(r => <DexCard key={r[0] + r[1]} r={r} zwak={zwak.get(r[1])} aan={f.z} />) : <Empty>Geen Pokémon gevonden. Pas je filters aan.</Empty>}
      </div>
    </>
  )
}

export function LearnTable({ rows, withMon }) {
  const wide = useWide()
  if (!wide) return (
    <ul className="m-0 grid list-none gap-2 p-0">
      {rows.map((r, i) => <StackRow key={i} head={<><b className="min-w-[3.5ch] tabular-nums">{r[1] === 0 ? 'evo' : 'Lv ' + r[1]}</b>{withMon && <Mon name={r[0]} />}<Move name={r[2]} /><TypeChip t={r[3]} compact /></>}
        facts={[['Soort', r[4]], ['Kracht', r[5]], ['Nauwk.', r[6]], ['PP', r[7]]]} />)}
    </ul>
  )
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card">
      <table className="w-full border-collapse text-[14.5px]">
        <thead><tr>{[...(withMon ? ['Pokémon'] : []), 'Lv', 'Move', 'Type', 'Soort', 'Kracht', 'Nauwk.', 'PP'].map((h, i) => <th key={h} className={cx('whitespace-nowrap border-b border-line bg-soft px-3 py-2 text-[13px] font-semibold', ['Lv', 'Kracht', 'Nauwk.', 'PP'].includes(h) ? 'text-right' : 'text-left')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {withMon && <td className="border-b border-line px-3 py-1.5"><Mon name={r[0]} /></td>}
              <td className="border-b border-line px-3 py-1.5 text-right tabular-nums">{r[1] === 0 ? 'evolutie' : r[1]}</td>
              <td className="border-b border-line px-3 py-1.5"><Move name={r[2]} /></td>
              <td className="border-b border-line px-3 py-1.5"><TypeChip t={r[3]} compact /></td>
              <td className="border-b border-line px-3 py-1.5 text-[13.5px] text-muted">{r[4]}</td>
              <td className="border-b border-line px-3 py-1.5 text-right tabular-nums">{r[5]}</td>
              <td className="border-b border-line px-3 py-1.5 text-right tabular-nums">{r[6]}</td>
              <td className="border-b border-line px-3 py-1.5 text-right tabular-nums">{r[7]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Learn() {
  const { learnBy, dexMap } = useData()
  const names = useMemo(() => [...learnBy.keys()].sort((a, b) => a.localeCompare(b, 'nl')), [learnBy])
  const [f, set] = useFilters('learn', { p: learnBy.has('Treecko') ? 'Treecko' : names[0], q: '' })
  const q = norm(f.q), d = dexMap.get(f.p)
  const rows = (learnBy.get(f.p) || []).filter(r => !q || norm(r[2]).includes(q))
  return (
    <>
      <PageHead title="Leersets" text="Level-up moves per Pokémon. Level 0 betekent dat de move bij evolutie wordt geleerd." />
      <Controls>
        <SelectField label="Pokémon" value={f.p} onChange={p => set({ p })} options={names.map(n => [n, n])} />
        <SearchField label="Filter op move" placeholder="Move" value={f.q} onChange={q => set({ q })} />
      </Controls>
      {d && <div className="mb-4 flex items-center gap-3"><MonSprite name={f.p} size={56} /><Mon name={f.p} className="!text-[1.375rem] !font-extrabold" /><Types a={d[2]} b={d[3]} /></div>}
      {rows.length ? <LearnTable rows={rows} /> : <Empty>Geen moves gevonden.</Empty>}
    </>
  )
}

export function Tms() {
  const { D } = useData()
  const cols = [
    { h: 'Nr', v: r => r[0], r: r => <Pill tone={r[0][0] === 'H' ? 'b' : 'g'}>{r[0]}</Pill>, m: 'head' },
    { h: 'Move', v: r => r[1], r: r => <Move name={r[1]} />, m: 'head' },
    { h: 'Type', v: r => r[2], r: r => <TypeChip t={r[2]} />, m: 'head' },
    { h: 'Soort', v: r => r[3], c: 'text-[13.5px] text-muted' },
    { h: 'Kracht', v: r => r[4], n: true }, { h: 'Nauwk.', v: r => r[5], n: true }, { h: 'PP', v: r => r[6], n: true },
    { h: 'Waar te krijgen', v: r => r[7], c: 'text-[13.5px] text-muted', m: 'text' },
  ]
  return (<><PageHead title="TM's en HM's" text="Alle TM's en HM's die je in het spel vindt, krijgt of koopt. TM's zijn herbruikbaar." /><SortTable cols={cols} rows={D.tms} def={{ k: 0, dir: 1 }} /></>)
}

export function Moves() {
  const { D } = useData()
  const [f, set] = useFilters('moves', { q: '', t: '', c: '' })
  const q = norm(f.q)
  const rows = D.moves.filter(r => (!f.t || r[1] === f.t) && (!f.c || r[2] === f.c) && (!q || norm(r[0] + ' ' + (r[6] || '')).includes(q)))
  const cols = useMemo(() => [
    { h: 'Move', v: r => r[0], r: r => <Move name={r[0]} />, m: 'head' },
    { h: 'Type', v: r => r[1], r: r => <TypeChip t={r[1]} />, m: 'head' },
    { h: 'Soort', v: r => r[2], c: 'text-[13.5px] text-muted' },
    { h: 'Kracht', v: r => r[3], n: true }, { h: 'Nauwk.', v: r => r[4], n: true }, { h: 'PP', v: r => r[5], n: true },
    { h: 'Omschrijving', v: r => r[6] || '', c: 'text-[13.5px] text-muted', m: 'text' },
  ], [])
  return (
    <>
      <PageHead title="Moves" text="Type, kracht, nauwkeurigheid en PP van alle moves in deze gids. Een streepje bij nauwkeurigheid betekent dat de move altijd raakt." />
      <Controls>
        <SearchField label="Zoeken" placeholder="Move of omschrijving" value={f.q} onChange={q => set({ q })} />
        <SelectField label="Type" value={f.t} onChange={t => set({ t })} options={typeOpts} />
        <SelectField label="Soort" value={f.c} onChange={c => set({ c })} options={[['', 'Alle soorten'], ['Fysiek', 'Fysiek'], ['Speciaal', 'Speciaal'], ['Status', 'Status']]} />
      </Controls>
      <Count>{rows.length} moves</Count>
      <SortTable cols={cols} rows={rows} def={{ k: 0, dir: 1 }} />
    </>
  )
}

export function Abilities() {
  const { D, open } = useData()
  const [f, set] = useFilters('abil', { q: '' })
  const users = useMemo(() => { const m = new Map(); D.dex.forEach(r => [11, 12, 13].forEach(i => { if (has(r[i])) m.set(r[i], (m.get(r[i]) || 0) + 1) })); return m }, [D])
  const q = norm(f.q)
  const rows = D.abil.filter(r => !q || norm(r[0] + ' ' + r[1]).includes(q))
  const cols = useMemo(() => [
    { h: 'Ability', v: r => r[0], r: r => <AbilLink name={r[0]} />, m: 'head' },
    { h: 'Omschrijving', v: r => r[1] || '', m: 'text' },
    { h: 'Pokémon', v: r => users.get(r[0]) || 0, n: true },
  ], [users])
  return (
    <>
      <PageHead title="Abilities" text="Uitleg van alle abilities van de Pokémon in de Pokédex en de trainerteams." />
      <Controls><SearchField label="Zoeken" placeholder="Ability of omschrijving" value={f.q} onChange={q => set({ q })} /></Controls>
      <Count>{rows.length} abilities</Count>
      <SortTable cols={cols} rows={rows} def={{ k: 0, dir: 1 }} />
    </>
  )
}
