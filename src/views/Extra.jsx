import { useState } from 'react'
import { LuEye } from 'react-icons/lu'
import { naarTrainers, naarWild, naarWinkel, trainersWaar, useData } from '../store.jsx'
import { BadgePill, Card, Mon, PageHead, Section, Sprong, Strook, TrainerSprite, cx } from '../ui.jsx'
import { Team, TrainerCard, TrainerTeam } from './Gyms.jsx'
import { knopVol } from './Plan.jsx'

/* Plekken als rijen: wat je er doet links, wat er te halen valt rechts (uit de itemlijst). */
function Plekken({ lijst }) {
  const { D } = useData()
  const isSteen = r => /Mega Evolve/.test(r[5] || '')
  return (
    <Card className="overflow-hidden">
      <ul className="m-0 list-none divide-y divide-line p-0">
        {lijst.map(e => {
          const items = D.items.filter(r => r[1] === e.naam && r[4] !== 'Postgame-beloning' && !/^Verstopt|^Besboom/.test(r[4])).sort((a, b) => isSteen(b) - isSteen(a))
          const n = trainersWaar(D, r => r[1] === e.naam && r[11] !== D.extra.slotbaas.trainer).length
          return (
            <li key={e.naam} className="grid gap-x-8 gap-y-2.5 px-4 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
              <div>
                <h3 className="text-[1.125rem] font-extrabold">{e.naam} <span className="ml-1 text-[14.5px] font-semibold text-muted">{e.open}</span></h3>
                <p className="mt-0.5 max-w-[65ch]">{e.tekst}</p>
                <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[14.5px]">
                  <Sprong onClick={() => naarWild(e.naam)}>Wilde Pokémon</Sprong>
                  {n > 0 && <Sprong onClick={() => naarTrainers(e.naam)}>{n} trainer{n > 1 ? 's' : ''}</Sprong>}
                </p>
              </div>
              {items.length > 0 && (
                <ul className="m-0 list-none self-start p-0 text-[14.5px] leading-relaxed">
                  {items.map((r, i) => <li key={i}><b>{r[2]}</b>{r[3] > 1 && <span className="tabular-nums"> ({r[3]}×)</span>} <span className="text-muted">{isSteen(r) ? 'Mega-steen' : r[4] === 'Krijg je van iemand' ? 'cadeau' : 'item ball'}</span></li>)}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function Geheim() {
  const { D } = useData()
  const x = D.extra.geheim
  return (
    <>
      <Section title={x.titel} text={x.tekst} />
      <div className="grid items-start gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr))]">
        {x.lijst.map(g => {
          const rows = D.trainers.filter(r => r[11] === g.trainer)
          return (
            <Card key={g.naam} className="overflow-hidden">
              <div className="flex items-start gap-4 p-4">
                <span className="grid size-[88px] shrink-0 place-items-center rounded-xl bg-soft"><TrainerSprite name={g.sprite} size={80} /></span>
                <div className="min-w-0">
                  <h3 className="text-[1.375rem] font-extrabold leading-tight">{g.naam}</h3>
                  <p className="text-[14.5px] text-muted">{g.plek}. {g.open}.</p>
                  <p className="mt-1.5 text-[15px]">{g.tekst}</p>
                </div>
              </div>
              <Strook label="Beloning" className="!rounded-none">{g.beloning.map((b, i) => <span key={b}>{i > 0 && ' en '}{b === 'Spiritomb' ? <>een ei met <Mon name="Spiritomb" className="!text-enamel-ink" /></> : b}</span>)}</Strook>
              {rows.length > 0 && <TrainerTeam rows={rows} />}
            </Card>
          )
        })}
      </div>
    </>
  )
}

function Cafes() {
  const { D } = useData()
  const x = D.extra.cafes
  const winkel = 'Zwolle – BP-winkel'
  const waren = D.shops.filter(r => r[1] === winkel)
  /* Opeenvolgende badges met hetzelfde aantal BP samennemen; de laatste trede is na de League. */
  const treden = []
  x.bp.slice(0, 8).forEach((bp, i) => { const t = treden.at(-1); t?.bp === bp ? (t.tot = i + 1) : treden.push({ van: i + 1, tot: i + 1, bp }) })
  const kop = 'border-b border-line bg-soft px-3.5 py-2.5 text-[1.125rem] font-extrabold'
  const rij = 'flex items-baseline justify-between gap-4 border-b border-line px-3.5 py-2 last:border-b-0'
  return (
    <>
      <Section title={x.titel} text={x.tekst} />
      <div className="grid items-start gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        <Card className="overflow-hidden"><h3 className={kop}>De zes cafés</h3>
          <ul className="m-0 list-none p-0">{x.lijst.slice().sort((a, b) => a.badge - b.badge).map(c => <li key={c.naam} className={cx(rij, 'items-center')}><span><b>{c.naam}</b><span className="block text-[14px] text-muted">{c.plaats}</span></span><BadgePill b={c.badge} /></li>)}</ul>
        </Card>
        <Card className="overflow-hidden"><h3 className={kop}>BP per winst</h3>
          <ul className="m-0 list-none p-0">
            {treden.map(t => <li key={t.van} className={rij}><span>{t.van} {t.tot - t.van > 1 ? 'tot' : 'en'} {t.tot} badges</span><b className="tabular-nums">{t.bp} BP</b></li>)}
            <li className={rij}><span>Na de League</span><b className="tabular-nums">{x.bp[8]} BP</b></li>
          </ul>
        </Card>
        <Card className="overflow-hidden"><h3 className={kop}>BP-winkel, Grote Markt in Zwolle</h3>
          <ul className="m-0 list-none p-0">{waren.map(r => <li key={r[2]} className={rij}><span className="font-semibold">{r[2]}</span><b className="whitespace-nowrap tabular-nums">{r[3]}</b></li>)}</ul>
          <p className="border-t border-line px-3.5 py-2.5 text-[14.5px]"><Sprong onClick={() => naarWinkel(winkel)}>Bekijk met omschrijvingen</Sprong></p>
        </Card>
      </div>
    </>
  )
}

function Duo() {
  const { D } = useData()
  const x = D.extra.duo
  const [finale, setFinale] = useState(false)
  return (
    <>
      <Section title={x.titel} text={x.tekst} />
      {x.partners.map(p => {
        const tegen = trainersWaar(D, r => p.tegen.includes(r[11]))
        /* Het tweede duogevecht is de finale van het verhaal. */
        if (tegen[0]?.[0][0] === 8 && !finale) return <button key={p.naam} type="button" onClick={() => setFinale(true)} className={knopVol}><LuEye aria-hidden />Toon het duogevecht van de finale (spoiler)</button>
        return (
          <section key={p.naam} className="mb-8">
            <div className="mb-3 flex items-center gap-3"><TrainerSprite name={p.naam} size={80} />
              <div><h3 className="text-[1.375rem] font-extrabold leading-tight">Samen met {p.naam}</h3><p className="text-[14.5px] text-muted">{tegen[0]?.[0][1]}. Dit team brengt {p.naam} mee.</p></div></div>
            <Team team={p.team} />
            <h4 className="mb-2.5 mt-5 text-[1.125rem] font-extrabold">Jullie tegenstanders</h4>
            <div className="grid items-start gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr))]">
              {tegen.map(rows => <TrainerCard key={rows[0][11]} rows={rows} level={5} />)}
            </div>
          </section>
        )
      })}
    </>
  )
}

export default function Extra() {
  const { D } = useData()
  const { wadden, gebieden } = D.extra
  return (
    <>
      <PageHead title="Extra's" text="Alles naast de gymroute: eilanden, cafés, verborgen trainers en de duogevechten met je rivalen." />
      <Section title={wadden.titel} text={wadden.tekst} className="!mt-0" />
      <Plekken lijst={wadden.eilanden} />
      <Section title={gebieden.titel} text={gebieden.tekst} />
      <Plekken lijst={gebieden.lijst} />
      <Cafes />
      <Geheim />
      <Duo />
    </>
  )
}
