import { useEffect, useRef } from 'react'
import { LuExternalLink } from 'react-icons/lu'
import { BASE, naarGym, naarTrainers, naarWild, naarWinkel, trainersWaar, useData } from '../store.jsx'
import { Mon, MonSprite, PageHead, Pill, Sprong, cx } from '../ui.jsx'

const proc = (n, van) => `${(n / van) * 100}%`
const kort = naam => (naam.match(/^Route (\d+)/) || [])[1]

/* De hele wereld in één afbeelding, met op elke plek een knop. Op smalle schermen schuif je de kaart. */
export default function Kaart() {
  const { D, kaart, open } = useData()
  const eilanden = new Set(D.extra.wadden.eilanden.map(e => e.naam))
  const vak = useRef(null)
  /* Begin op mobiel bij Hoonhorst, waar het spel begint. */
  useEffect(() => {
    const el = vak.current, h = kaart?.plekken.find(p => p.naam === 'Hoonhorst')
    if (el && h) el.scrollLeft = ((h.x + h.w / 2) / kaart.w) * el.scrollWidth - el.clientWidth / 2
  }, [kaart])
  return (
    <>
      <PageHead title="Kaart" text="De hele wereld, getekend uit de game zelf. Kies een plek om hem groot te zien, met de items en de wilde Pokémon die er zitten." />
      {!kaart ? <p className="text-muted">De kaart kon niet worden geladen. Vernieuw de pagina.</p> : (
        <>
          <div ref={vak} tabIndex={0} role="region" aria-label="Wereldkaart" className="overflow-x-auto rounded-xl bg-enamel p-3 sm:p-5">
            <div className="relative min-w-[980px]" style={{ aspectRatio: `${kaart.w} / ${kaart.h}` }}>
              <img src={`${BASE}kaart/wereld.webp`} width={kaart.w * 4} height={kaart.h * 4} className="absolute inset-0 size-full"
                alt="Kaart van Overijssel in de game: Zwolle links, Ommen en de Lemelerberg rechts, Raalte en de Leagueweg onderaan, de Waddeneilanden bovenaan" />
              {kaart.plekken.map(p => {
                const route = kort(p.naam)
                const los = eilanden.has(p.naam)
                return (
                  <button key={p.naam} type="button" aria-label={p.naam} title={p.naam} onClick={() => open('plek', p.naam)}
                    className="group absolute rounded-[3px] outline-offset-0 hover:z-10 hover:shadow-[0_0_0_3px_var(--line-naslag)] focus-visible:z-10 focus-visible:outline-sign"
                    style={{ left: proc(p.x, kaart.w), top: proc(p.y, kaart.h), width: proc(p.w, kaart.w), height: proc(p.h, kaart.h) }}>
                    <span aria-hidden className={cx('pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full border border-enamel-line bg-enamel font-bold leading-tight text-enamel-ink group-hover:bg-sign group-hover:text-[#0d2633]',
                      los ? 'top-full mt-1.5 whitespace-nowrap border-transparent px-1 text-[11.5px]' : 'top-1/2 -translate-y-1/2 whitespace-nowrap py-0.5', !los && (route ? 'min-w-6 px-1.5 text-center text-[12.5px]' : 'px-2.5 text-[13px]'))}>
                      {route || (p.naam === 'Schiermonnikoog' ? 'Schier' : p.naam)}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <p className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[14.5px]">
            <span className="text-muted">Een getal is een route. De Waddeneilanden liggen in het spel verder weg; je komt er met de boot vanuit Zwolle.</span>
            <a href={`${BASE}kaart/wereld.webp`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold underline decoration-knoop/45 decoration-[1.5px] hover:text-knoop"><LuExternalLink aria-hidden />Open de kaart als afbeelding</a>
          </p>
        </>
      )}
    </>
  )
}

/* Detailpaneel van één plek: de kaart met genummerde items, daarna wat er leeft en wie er staat. */
export function PlekDetail({ name }) {
  const { D, kaart } = useData()
  const p = kaart?.plekken.find(x => x.naam === name)
  if (!p) return null
  const items = D.items.filter(r => r[1] === name).map(r => ({ r, pos: r[4].match(/\(x (\d+), y (\d+)\)/) }))
  const opKaart = items.filter(i => i.pos), rest = items.filter(i => !i.pos && i.r[4] !== 'Postgame-beloning')
  const binnen = [...new Set(D.items.filter(r => r[1].startsWith(name + ' – ') && !r[1].endsWith('Gym') && r[4] !== 'Postgame-beloning').map(r => r[1]))]
  const aantalBinnen = D.items.filter(r => binnen.includes(r[1]) && r[4] !== 'Postgame-beloning').length
  const wild = [...new Map(D.wild.filter(r => r[1] === name).map(r => [r[3], r])).values()]
  const tr = trainersWaar(D, r => r[1] === name && r[11] !== D.extra.slotbaas.trainer).length
  const gym = D.gyms.findIndex(g => g.title.startsWith('Gym') && g.title.endsWith('· ' + name))
  const winkels = [...new Set(D.shops.filter(r => r[1].startsWith(name + ' – ')).map(r => r[1]))]
  const verstopt = r => r[4].startsWith('Verstopt')
  const kop = 'mb-2 text-[1.375rem] font-extrabold'
  return (
    <>
      <div>
        <h2 className="text-[1.75rem] font-extrabold leading-tight sm:text-[2.25rem]">{name}</h2>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5">
          {gym >= 0 && <Sprong onClick={() => naarGym(gym)}>Gym {gym + 1}</Sprong>}
          {wild.length > 0 && <Sprong onClick={() => naarWild(name)}>Vangkansen</Sprong>}
          {tr > 0 && <Sprong onClick={() => naarTrainers(name)}>{tr} trainer{tr > 1 ? 's' : ''}</Sprong>}
          {winkels.map(w => <Sprong key={w} onClick={() => naarWinkel(w)}>{w.replace(name + ' – ', '')}</Sprong>)}
        </p>
      </div>
      <div>
        <div className="relative" style={{ aspectRatio: `${p.w} / ${p.h}` }}>
          <img src={`${BASE}kaart/${p.bestand}`} alt={`Kaart van ${name}`} width={p.w * 16} height={p.h * 16} className="absolute inset-0 size-full rounded-lg border border-line" />
          {opKaart.map(({ r, pos }, i) => (
            <span key={i} aria-hidden title={r[2]} className={cx('absolute grid size-[22px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-[12px] font-extrabold leading-none shadow-[0_2px_6px_-1px_rgba(8,27,38,.7)]', verstopt(r) ? 'bg-[#b8322e] text-white' : 'bg-sign text-[#0d2633]')}
              style={{ left: proc(+pos[1] + 0.5, p.w), top: proc(+pos[2] + 0.5, p.h) }}>{i + 1}</span>
          ))}
        </div>
        <p className="mt-2 text-[14.5px]"><a href={`${BASE}kaart/${p.bestand}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold underline decoration-knoop/45 decoration-[1.5px] hover:text-knoop"><LuExternalLink aria-hidden />Open op volle grootte</a></p>
      </div>
      {(opKaart.length > 0 || rest.length > 0 || aantalBinnen > 0) && (
        <section>
          <h3 className={kop}>Items</h3>
          <ul className="m-0 list-none divide-y divide-line rounded-xl border border-line bg-card p-0">
            {opKaart.map(({ r }, i) => (
              <li key={i} className="flex items-center gap-3 px-3 py-2"><span className={cx('grid size-[22px] shrink-0 place-items-center rounded-full text-[12px] font-extrabold leading-none', verstopt(r) ? 'bg-[#b8322e] text-white' : 'bg-sign text-[#0d2633]')}>{i + 1}</span>
                <b className="flex-1">{r[2]}</b><span className="text-[14px] text-muted">{verstopt(r) ? 'verstopt' : r[4].startsWith('Besboom') ? 'besboom' : 'item ball'}</span></li>
            ))}
            {rest.map(({ r }, i) => <li key={'r' + i} className="flex items-center gap-3 px-3 py-2"><span className="w-[22px] shrink-0" /><b className="flex-1">{r[2]}</b><span className="text-[14px] text-muted">{r[4] === 'Krijg je van iemand' ? 'cadeau' : r[4]}</span></li>)}
          </ul>
          {aantalBinnen > 0 && <p className="mt-2 text-[14.5px] text-muted">In de gebouwen hier {aantalBinnen === 1 ? 'ligt of krijg je nog 1 item' : `vind je nog ${aantalBinnen} items`}. Zoek op de pagina <a href="#items" className="font-semibold text-ink underline">Items</a>.</p>}
        </section>
      )}
      {wild.length > 0 && (
        <section>
          <h3 className={kop}>Wilde Pokémon <Pill>{wild.length}</Pill></h3>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-3 gap-y-1 p-0">
            {wild.map(r => <li key={r[3]} className="flex min-w-0 items-center gap-2"><MonSprite name={r[3]} a={r[4]} b={r[5]} size={40} /><Mon name={r[3]} /></li>)}
          </ul>
        </section>
      )}
    </>
  )
}
