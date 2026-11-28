import { presetFilters, useData } from '../store.jsx'
import { Card, Empty, Mon, MonSprite, PageHead, Section, Station, cx } from '../ui.jsx'
import { TrainerCard, parseGym } from './Gyms.jsx'

const naarGym = (sel, ronde) => { presetFilters('gym', { sel, ronde }); location.hash = 'gyms' }
const naarTrainers = l => { presetFilters('trainers', { q: '', b: '', l, s: '' }); location.hash = 'trainers' }

/* Trainers per locatie als losse kaarten (één kaart per trainer-ID). */
function trainersOp(D, loc) {
  const g = []; let k = ''
  D.trainers.filter(r => r[1] === loc).forEach(r => { if (r[11] !== k) { g.push([]); k = r[11] } g[g.length - 1].push(r) })
  return g
}

/* Zelfde naam meerdere keren (drie Betonwerkers) → één naam met aantal. */
const telNamen = groepen => [...groepen.reduce((m, rows) => m.set(rows[0][2], (m.get(rows[0][2]) || 0) + 1), new Map())]

/* De vogelquest als lijn: elke vogel een halte met het aantal badges waarna hij open is. */
function Vogels() {
  const { D } = useData()
  const x = D.extra?.vogels
  if (!x) return null
  const plekken = Object.keys(x.plekken)
  const vogels = plekken.map(loc => ({ loc, r: D.wild.find(r => r[1] === loc && r[2] === 'Eenmalig') })).filter(v => v.r)
  const beloning = D.items.find(r => r[1] === x.beloning && r[4] === 'Krijg je van iemand')
  const overig = D.wild.filter(r => r[2] === 'Eenmalig' && !plekken.includes(r[1]))
  return (
    <>
      <Section title={x.titel} text={x.tekst} />
      <ol className="m-0 grid list-none gap-3.5 p-0 md:grid-cols-3">
        {vogels.map(({ loc, r }, i) => {
          const tr = trainersOp(D, loc)
          return (
            <li key={loc} className="relative flex flex-col">
              <span aria-hidden className={cx('absolute top-[21px] h-1.5 max-md:hidden', i === 0 ? 'left-1/2 -right-[7px]' : i === vogels.length - 1 ? '-left-[7px] right-1/2' : '-inset-x-[7px]')} style={{ background: 'var(--line-route)' }} />
              <div className="relative flex justify-center pb-3 max-md:justify-start"><Station size={48}>{r[0]}</Station></div>
              <Card className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-[88px] shrink-0 place-items-center rounded-xl bg-soft"><MonSprite name={r[3]} a={r[4]} b={r[5]} size={80} /></span>
                  <div className="min-w-0">
                    <h3 className="text-[1.375rem] font-extrabold leading-tight"><Mon name={r[3]} /></h3>
                    <p className="mt-0.5 font-semibold tabular-nums">Lv {r[6]}</p>
                    <p className="text-[14.5px] text-muted">{loc}</p>
                  </div>
                </div>
                <p className="text-[15px]">{x.plekken[loc]}</p>
                {tr.length > 0 && (
                  <p className="mt-auto text-[14px] text-muted">Onderweg: {telNamen(tr).map(([naam, n], j) => (
                    <span key={naam}>{j > 0 && ', '}<button type="button" onClick={() => naarTrainers(loc)} className="font-semibold text-ink underline decoration-line underline-offset-[3px] hover:decoration-knoop">{naam}</button>{n > 1 && <span className="tabular-nums"> ({n}×)</span>}</span>
                  ))}</p>
                )}
              </Card>
            </li>
          )
        })}
      </ol>
      {beloning && (
        <div className="mt-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl bg-enamel px-4 py-3 text-enamel-ink">
          <b className="text-sign">Na Moltres</b><span>{beloning[2]} van Willemien. <span className="text-enamel-muted">{beloning[5]}</span></span>
        </div>
      )}
      {overig.length > 0 && (
        <p className="mt-3 text-[14.5px] text-muted">Ook eenmalig: {overig.map((r, i) => <span key={r[1] + r[3]}>{i > 0 && ', '}<Mon name={r[3]} /> (Lv {r[6]}, {r[1]})</span>)}.</p>
      )}
    </>
  )
}

function Zorin() {
  const { D } = useData()
  const x = D.extra?.zorin
  if (!x) return null
  const tr = trainersOp(D, x.plek)
  const beloning = D.items.find(r => r[1] === x.plek)
  return (
    <>
      <Section title={x.titel} text={x.tekst} />
      {beloning && (
        <div className="mb-3.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl bg-enamel px-4 py-3 text-enamel-ink">
          <b className="text-sign">Beloning</b><span>{beloning[2]}. <span className="text-enamel-muted">{beloning[5]}</span></span>
        </div>
      )}
      <div className="flex flex-col gap-3.5">
        {tr.length ? tr.map(rows => <TrainerCard key={rows[0][11]} rows={rows} />) : <Empty>Geen trainer gevonden.</Empty>}
      </div>
    </>
  )
}

/* Postgame: per gymleider de rematch en de starter die je bij de eerste winst krijgt. */
function Postgame() {
  const { D } = useData()
  const x = D.extra?.postgame
  if (!x) return null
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
      <Section title={x.titel} text={x.tekst} />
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

export default function Extra() {
  return (
    <>
      <PageHead title="Extra's" text="Wat je naast de gymroute kunt doen: de drie weervogels, het geheime grotje van Big Zorin en alles na de Champion." />
      <Vogels />
      <Zorin />
      <Postgame />
      <p className="mt-10 text-[14.5px] text-muted">Startopties, coaches en andere tips staan op <a href="#start" className="font-semibold text-ink underline decoration-line underline-offset-[3px] hover:decoration-knoop">Start</a>.</p>
    </>
  )
}
