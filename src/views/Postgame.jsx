import { useState } from 'react'
import { LuEye } from 'react-icons/lu'
import { naarGym, naarWinkel, useData } from '../store.jsx'
import { BadgePill, Card, Mon, MonSprite, PageHead, Section, Sprong, Station, Strook, TrainerSprite, cx } from '../ui.jsx'
import { TrainerCard, parseGym } from './Gyms.jsx'
import { knopVol } from './Plan.jsx'

/* Per gymleider de rematch en de starter die je bij de eerste winst krijgt. */
function Rematches() {
  const { D } = useData()
  const x = D.extra.postgame
  const gs = D.gyms.map((g, sel) => ({ g, sel, p: parseGym(g) })).filter(o => o.g.rematch)
  const starter = city => D.items.find(r => r[1] === city + ' – Gym' && r[4] === 'Postgame-beloning')
  const gerard = D.items.filter(r => r[1] === 'Hoonhorst – School' && r[4] === 'Postgame-beloning')
  const th = 'whitespace-nowrap border-b border-line bg-soft px-3 py-2 text-left text-[13px] font-semibold'
  const td = 'border-b border-line px-3 py-2 align-middle'
  const rij = ({ g, sel, p }) => {
    const s = p.kind === 'gym' ? starter(p.city) || null : undefined
    const lv = (g.rematchSub.match(/Lv [\d-]+/) || [''])[0]
    return (
      <tr key={sel} className="[&:last-child>td]:border-b-0">
        <td className={td}><button type="button" onClick={() => naarGym(sel, 1)} className="flex items-center gap-2.5 text-left">
          <Station line={p.kind === 'gym' ? 'route' : 'league'} size={30}>{p.kind === 'gym' ? p.n : p.kind === 'e4' ? 'E' + p.n : 'C'}</Station>
          <span><span className="font-semibold underline decoration-line underline-offset-[3px] hover:decoration-knoop">{p.leader}</span><span className="block text-[13px] tabular-nums text-muted sm:hidden">{lv}</span></span></button></td>
        <td className={cx(td, 'whitespace-nowrap tabular-nums max-sm:hidden')}>{lv}</td>
        {s !== undefined && <td className={td}>{s ? <span className="flex items-center gap-2"><MonSprite name={s[2]} size={32} /><Mon name={s[2]} /></span> : <span className="text-muted">—</span>}</td>}
      </tr>
    )
  }
  return (
    <>
      <Section title="Rematches en starters" text={x.tekst} className="!mt-0" />
      <div className="grid items-start gap-3.5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <table className="w-full border-collapse text-[14.5px]">
            <thead><tr><th className={th}>Gymleider</th><th className={cx(th, 'max-sm:hidden')}>Rematch</th><th className={th}>Eerste winst</th></tr></thead>
            <tbody>{gs.filter(o => o.p.kind === 'gym').map(rij)}</tbody>
          </table>
        </Card>
        <div className="flex flex-col gap-3.5">
          <Card className="overflow-hidden">
            <table className="w-full border-collapse text-[14.5px]">
              <thead><tr><th className={th}>League</th><th className={cx(th, 'max-sm:hidden')}>Ronde 2</th></tr></thead>
              <tbody>{gs.filter(o => o.p.kind !== 'gym').map(rij)}</tbody>
            </table>
          </Card>
          {gerard.length > 0 && (
            <Card className="p-4">
              <h3 className="text-[1.125rem] font-extrabold">Meester Gerard, na Justin ronde 2</h3>
              <p className="mt-0.5 text-[14.5px] text-muted">Je kiest er één, in de school van Hoonhorst.</p>
              <ul className="m-0 mt-3 flex list-none flex-wrap gap-x-5 gap-y-2 p-0">
                {gerard.map(r => <li key={r[2]} className="flex items-center gap-2"><MonSprite name={r[2]} size={40} /><span><Mon name={r[2]} /> <span className="text-[13px] tabular-nums text-muted">Lv {r[3]}</span></span></li>)}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}

/* De stenen die je in de wereld vindt; de Pokémon komt uit de omschrijving van het item. */
function Mega() {
  const { D, dexMap } = useData()
  const x = D.extra.mega
  const stenen = D.items.map(r => ({ r, mon: (String(r[5]).match(/^This stone enables (.+) to Mega Evolve/) || [])[1] })).filter(s => s.mon)
  const winkel = 'Pokémon League – Mega-stenen'
  return (
    <>
      <Section title={x.titel} text={x.tekst} />
      <Card className="overflow-hidden">
        <ul className="m-0 grid list-none p-0 sm:grid-cols-2 xl:grid-cols-3">
          {stenen.map(({ r, mon }) => (
            <li key={r[2]} className="flex items-center gap-3 border-b border-line px-3.5 py-3">
              <MonSprite name={mon} size={56} />
              <div className="min-w-0 flex-1"><b>{r[2]}</b><p className="text-[14.5px] text-muted">{dexMap.has(mon) ? <>voor <Mon name={mon} className="!text-ink" />, </> : `voor ${mon}, `}{r[1]}</p></div>
              <BadgePill b={r[0]} />
            </li>
          ))}
        </ul>
        <p className="px-3.5 py-3 text-[14.5px]"><Sprong onClick={() => naarWinkel(winkel)}>Alle {D.shops.filter(r => r[1] === winkel).length} stenen in de League-winkel</Sprong></p>
      </Card>
    </>
  )
}

function Slotbaas() {
  const { D } = useData()
  const x = D.extra.slotbaas
  const [open, setOpen] = useState(false)
  const rows = D.trainers.filter(r => r[11] === x.trainer)
  return (
    <>
      <Section title={x.titel} text={open ? undefined : x.spoiler} />
      {!open ? <button type="button" onClick={() => setOpen(true)} className={knopVol}><LuEye aria-hidden />Toon de slotbaas (spoiler)</button> : (
        <>
          <Card className="mb-3.5 flex flex-wrap items-start gap-5 p-4 sm:p-5">
            <span className="grid size-[136px] shrink-0 place-items-center rounded-xl bg-soft"><TrainerSprite name="Gerard" size={128} /></span>
            <div className="min-w-0 flex-1 basis-64">
              <h3 className="text-[1.75rem] font-extrabold leading-tight">Meester Gerard</h3>
              <p className="mt-1 max-w-[65ch]">{x.tekst}</p>
              <h4 className="mt-3 font-extrabold">Eerst doen</h4>
              <ul className="m-0 mt-1 list-disc pl-5">{x.nodig.map(n => <li key={n}>{n}</li>)}</ul>
              <p className="mt-1 text-[14.5px] text-muted">Praat met Gerard als je niet weet wat er nog ontbreekt.</p>
            </div>
          </Card>
          <Strook label="Eerste winst" className="mb-3.5">Shiny Charm</Strook>
          <TrainerCard rows={rows} />
        </>
      )}
    </>
  )
}

export default function Postgame() {
  return (
    <>
      <PageHead title="Na de League" text="Wat er opengaat als je Champion bent: rematches met nieuwe teams, Mega Evolutie en nog één laatste gevecht." />
      <Rematches />
      <Mega />
      <Slotbaas />
    </>
  )
}
