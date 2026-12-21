import { useState } from 'react'
import { BASE, norm, useData, useFilters, useOpslag } from '../store.jsx'
import { BadgePill, Card, Controls, Count, Empty, Mon, MonSprite, PageHead, SearchField, Section, SelectField, badgeOpts } from '../ui.jsx'

/* De figuur zoals hij in de wereld staat. Een Pokémon als figuur (species-…) gebruikt zijn eigen sprite. */
function NpcSprite({ npc, size = 72 }) {
  const [weg, setWeg] = useState(false)
  if (npc.sprite.startsWith('species-')) return <MonSprite name={npc.naam === 'Kuilvoer' ? 'Conkeldurr' : npc.naam} size={size} />
  return (
    <span aria-hidden className="grid shrink-0 place-items-center overflow-hidden rounded-xl bg-soft" style={{ width: size, height: size }}>
      {!weg && <img src={`${BASE}sprites/npcs/${npc.sprite}.png`} alt="" loading="lazy" onError={() => setWeg(true)} className="pixel object-contain" style={{ width: size - 12, height: size - 12 }} />}
    </span>
  )
}

/* Eén plek: gewoon noemen. Veel plekken (elk Pokécenter): een zin met de lijst erachter. */
function Waar({ npc }) {
  if (npc.waar.length <= 3) return <>{npc.waar.join(', ')}</>
  return (
    <details>
      <summary className="w-fit cursor-pointer hover:text-knoop">{npc.in || 'Te vinden'} op {npc.waar.length} plekken</summary>
      <p className="mt-0.5">{npc.waar.join(', ')}</p>
    </details>
  )
}

function Helpers({ lijst }) {
  return (
    <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr))]">
      {lijst.map(h => (
        <Card key={h.naam} className="flex items-start gap-4 p-4">
          <NpcSprite npc={h} size={80} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <h3 className="text-[1.125rem] font-extrabold leading-tight">{h.naam}</h3><BadgePill b={h.badge} />
            </div>
            <p className="text-[14.5px] font-semibold text-water">{h.rol}</p>
            <p className="mt-1.5 text-[15px]">{h.tekst}</p>
            <p className="mt-1.5 text-[14.5px]"><b>{h.kost}</b></p>
            <div className="mt-0.5 text-[14.5px] text-muted"><Waar npc={h} /></div>
          </div>
        </Card>
      ))}
    </div>
  )
}

function Missies({ lijst }) {
  const { dexMap } = useData()
  const [klaar, set] = useOpslag('ov-missies', [])
  const af = Array.isArray(klaar) ? klaar : []
  return (
    <>
      <Card className="overflow-hidden">
        <ul className="m-0 list-none divide-y divide-line p-0">
          {lijst.map(m => {
            const aan = af.includes(m.vlag)
            return (
              <li key={m.vlag} className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-3.5 py-3 md:grid-cols-[64px_minmax(0,1fr)_minmax(0,13rem)_auto]">
                {m.spoiler ? <span aria-hidden className="grid size-16 place-items-center rounded-xl bg-soft text-[1.75rem] font-extrabold text-muted">?</span> : <NpcSprite npc={m} size={64} />}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><h3 className="text-[1.125rem] font-extrabold leading-tight">{m.naam}</h3><BadgePill b={m.badge} /></div>
                  <p className="mt-0.5 text-[15px]">{m.tekst}</p>
                  {!m.spoiler && <p className="text-[14.5px] text-muted">{m.waar.join(', ')}</p>}
                  {m.spoiler && <p className="text-[14.5px]"><a href="#postgame" className="font-semibold underline decoration-knoop/45 decoration-[1.5px] hover:text-knoop">Na de League</a></p>}
                </div>
                <p className="text-[14.5px] max-md:col-span-2">
                  <span className="text-muted md:hidden">Beloning: </span>
                  {[...m.beloning, 'Bottle Cap'].map((b, i) => <span key={b}>{i > 0 && ', '}{dexMap.has(b) ? <>ei met <Mon name={b} /></> : <b>{b}</b>}</span>)}
                </p>
                <label className="flex min-h-8 cursor-pointer items-center gap-2 text-[14.5px] font-semibold max-md:col-span-2">
                  <input type="checkbox" checked={aan} onChange={() => set(aan ? af.filter(v => v !== m.vlag) : [...af, m.vlag])} className="size-5 accent-[var(--knoop)]" aria-label={`Gedaan: ${m.naam}`} />Gedaan
                </label>
              </li>
            )
          })}
        </ul>
      </Card>
      <p className="mt-3 max-w-[70ch] text-[15px]">De Bottle Cap haal je op bij de VVV-medewerker in een Pokécenter. Heb je alle {lijst.length} missies gedaan, dan krijg je een Gold Bottle Cap.</p>
    </>
  )
}

function Gevers({ lijst }) {
  const { dexMap } = useData()
  const [f, set] = useFilters('npcs', { q: '', l: '', b: '' })
  const q = norm(f.q)
  const rijen = lijst.filter(g => (!f.l || g.plaats === f.l) && (!f.b || String(g.badge) === f.b) && (!q || norm([g.plaats, g.naam, g.zegt, ...g.krijg.map(k => k.naam)].join(' ')).includes(q)))
  const per = new Map(); rijen.forEach(g => { if (!per.has(g.plaats)) per.set(g.plaats, []); per.get(g.plaats).push(g) })
  return (
    <>
      <Controls>
        <SearchField label="Zoek een cadeau" placeholder="Bijvoorbeeld Lucky Egg" value={f.q} onChange={v => set({ q: v })} />
        <SelectField label="Plaats" value={f.l} onChange={l => set({ l })} options={[['', 'Alle plaatsen'], ...[...new Set(lijst.map(g => g.plaats))].map(p => [p, p])]} />
        <SelectField label="Badges" value={f.b} onChange={b => set({ b })} options={badgeOpts} />
      </Controls>
      <Count>{rijen.length} inwoners op {per.size} plekken</Count>
      {per.size === 0 && <Empty />}
      <div className="grid items-start gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr))]">
        {[...per].map(([plaats, gs]) => (
          <Card key={plaats} className="overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft px-3.5 py-2.5"><h3 className="text-[1.125rem] font-extrabold">{plaats}</h3><BadgePill b={gs[0].badge} /></header>
            <ul className="m-0 list-none divide-y divide-line p-0">
              {gs.map((g, i) => (
                <li key={i} className="flex items-center gap-3 px-3.5 py-2.5">
                  <NpcSprite npc={g} size={56} />
                  <div className="min-w-0">
                    <p className="font-semibold">{g.krijg.map((k, j) => <span key={k.naam}>{j > 0 && ', '}{dexMap.has(k.naam) ? <><Mon name={k.naam} /> <span className="text-[13px] tabular-nums text-muted">Lv {k.lv}</span></> : <>{k.naam}{k.aantal > 1 && ` (${k.aantal}×)`}</>}</span>)}
                      <span className="ml-2 text-[13px] font-normal text-muted">{g.naam ? `${g.naam}, ` : ''}{g.binnen ? 'in een huis' : 'buiten'}</span></p>
                    <p className="text-[14.5px] text-muted">“{g.zegt}”</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  )
}

export default function Npcs() {
  const { D, jos } = useData()
  const x = D.extra.npcs
  return (
    <>
      <PageHead title="NPC's" text="Wie traint je team, wie heeft een klus en wie geeft je iets? Zo zien ze eruit in de game." />
      <Section title="Helpers" text="Het badge-aantal is het moment waarop je de eerste tegenkomt." className="!mt-0" />
      <Helpers lijst={x.helpers} />
      <Section title="Teams van Jos Bovenmars" text="Kies een stat, versla het team en je Pokémon krijgen alleen die EV's." />
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
        {jos.map(([stat, teams]) => {
          const [later, vroeg] = teams.split(/\. Tot badge 3: /)
          const rij = t => <div className="flex flex-wrap gap-x-3 gap-y-1">{t.split(/,\s*/).map(n => <Mon key={n} name={n} className="font-medium" />)}</div>
          return (
            <Card key={stat} className="px-4 py-3.5">
              <h3 className="mb-2 text-[1.125rem] font-extrabold">{stat}</h3>{rij(later)}
              {vroeg && <><p className="mb-1 mt-2.5 text-[14px] text-muted">Tot badge 3</p>{rij(vroeg)}</>}
            </Card>
          )
        })}
      </div>
      <Section title="Missies" text="Vink af wat je hebt gedaan. Dat blijft in deze browser staan." />
      <Missies lijst={x.missies} />
      <Section title="Wie geeft wat" text="Praat met ze en je krijgt het meteen. Elk cadeau is er één keer." />
      <Gevers lijst={x.gevers} />
    </>
  )
}
