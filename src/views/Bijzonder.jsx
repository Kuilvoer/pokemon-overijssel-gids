import { naarTrainers, trainersWaar, useData, useOpslag } from '../store.jsx'
import { Card, Mon, MonSprite, PageHead, Section, Sprong, Station, Strook, Types, cx } from '../ui.jsx'

/* Zelfde naam meerdere keren (drie keer Team Beton) → één naam met aantal. */
const telNamen = groepen => [...groepen.reduce((m, rows) => m.set(rows[0][2], (m.get(rows[0][2]) || 0) + 1), new Map())]

function Gevangen({ naam, lijst, set }) {
  const aan = lijst.includes(naam)
  return (
    <label className="flex min-h-8 cursor-pointer items-center gap-2 text-[14.5px] font-semibold">
      <input type="checkbox" checked={aan} onChange={() => set(aan ? lijst.filter(n => n !== naam) : [...lijst, naam])} className="size-5 accent-[var(--knoop)]" aria-label={`${naam} gevangen`} />Gevangen
    </label>
  )
}

/* De vogelquest als lijn: elke vogel een halte met het aantal badges waarna hij open is. */
function Vogels({ vang }) {
  const { D } = useData()
  const x = D.extra.vogels
  const vogels = Object.keys(x.plekken).map(loc => ({ loc, r: D.wild.find(r => r[1] === loc && ['Terugkerend', 'Eenmalig'].includes(r[2])) })).filter(v => v.r)
  const beloning = D.items.find(r => r[1] === x.beloning && r[4] === 'Krijg je van iemand')
  return (
    <>
      <Section title={x.titel} text={x.tekst} />
      <ol className="m-0 grid list-none gap-3.5 p-0 md:grid-cols-3">
        {vogels.map(({ loc, r }, i) => {
          const tr = telNamen(trainersWaar(D, t => t[1] === loc && t[11] !== D.extra.slotbaas.trainer))
          return (
            <li key={loc} className="relative flex flex-col">
              <span aria-hidden className={cx('absolute top-[21px] h-1.5 max-md:hidden', i === 0 ? 'left-1/2 -right-[7px]' : i === vogels.length - 1 ? '-left-[7px] right-1/2' : '-inset-x-[7px]')} style={{ background: 'var(--line-wereld)' }} />
              <div className="relative flex justify-center pb-3 max-md:justify-start"><Station line="wereld" size={48}>{r[0]}</Station></div>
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
                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  {tr.length > 0 && <p className="text-[14px]"><span className="text-muted">Trainers: </span><Sprong onClick={() => naarTrainers(loc)}>{tr.map(([n, k]) => (k > 1 ? `${n} (${k}×)` : n)).join(', ')}</Sprong></p>}
                  <Gevangen naam={r[3]} {...vang} />
                </div>
              </Card>
            </li>
          )
        })}
      </ol>
      {beloning && <Strook label="Na Moltres" className="mt-3.5">{beloning[2]} van Willemien. <span className="text-enamel-muted">{beloning[5]}</span></Strook>}
    </>
  )
}

export default function Bijzonder() {
  const { D } = useData()
  const x = D.extra.bijzonder
  const [lijst, set] = useOpslag('ov-gevangen', [])
  const vang = { lijst: Array.isArray(lijst) ? lijst : [], set }
  const rijen = x.lijst.map(b => ({ ...b, r: D.wild.find(r => r[3] === b.naam && r[2] === 'Terugkerend') })).filter(b => b.r)
  return (
    <>
      <PageHead title="Bijzondere Pokémon" text="Je ziet ze gewoon op de kaart staan. Loop erheen en druk op A. Ze hebben allemaal 31 IV's in elke stat." />
      <Section title="Dertien op een vaste plek" text="Versla je er een of vlucht je, dan staat hij er de volgende dag weer." className="!mt-0" />
      <Card className="overflow-hidden">
        <ul className="m-0 list-none divide-y divide-line p-0">
          {rijen.map(({ naam, plek, open, tekst, r }) => (
            <li key={naam} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-3.5 py-3 md:grid-cols-[72px_minmax(0,13rem)_minmax(0,1fr)_auto]">
              <MonSprite name={naam} a={r[4]} b={r[5]} size={72} />
              <div className="min-w-0">
                <h3 className="text-[1.125rem] font-extrabold leading-tight"><Mon name={naam} /> <span className="whitespace-nowrap text-[15px] font-semibold tabular-nums">Lv {r[6]}</span></h3>
                <div className="mt-1"><Types a={r[4]} b={r[5]} /></div>
              </div>
              <div className="min-w-0 max-md:col-span-2">
                <p><b>{r[1]}</b>, {plek[0].toLowerCase() + plek.slice(1)}. <span className="text-muted">{open}.</span></p>
                {tekst && <p className="mt-0.5 text-[14.5px]">{tekst}</p>}
              </div>
              <div className="max-md:col-span-2"><Gevangen naam={naam} {...vang} /></div>
            </li>
          ))}
        </ul>
      </Card>
      <p className="mt-3 max-w-[70ch] text-[15px]">{x.weer}</p>
      <Vogels vang={vang} />
    </>
  )
}
