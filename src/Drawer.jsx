import { Fragment, useEffect, useRef } from 'react'
import { LuArrowLeft, LuX } from 'react-icons/lu'
import { has, useData, useFilters } from './store.jsx'
import { AbilLink, Linkified, Mon, Pill, Sprite, ToggleField, TypeChip, Types, cx, tyc } from './ui.jsx'
import { DEX_INIT, LearnTable, SN, useZwak, verschil, winst, zwakRij } from './views/Reference.jsx'
import { PlekDetail } from './views/Kaart.jsx'

const pct = c => Math.round(c * 100) + '%'
const Sec = ({ title, children }) => <section><h3 className="mb-2 text-[1.375rem] font-extrabold">{title}</h3>{children}</section>
const Tbl = ({ children }) => <div className="max-h-[420px] overflow-auto rounded-xl border border-line bg-card"><table className="w-full border-collapse text-sm">{children}</table></div>
const th = 'sticky top-0 border-b border-line bg-soft px-3 py-1.5 text-left text-[13px] font-semibold'
const td = 'border-b border-line px-3 py-1.5'

function Trainers({ name }) {
  const { trainBy, gymUse } = useData()
  const t = trainBy.get(name) || [], g = gymUse.get(name) || []
  if (!t.length && !g.length) return null
  return (
    <Sec title="Bij trainers">
      {g.length > 0 && <p className="mb-2">Gyms en League: {g.map(x => `${x.title.split(' · ').slice(0, 2).join(' ').replace(/^(Gym \d) (.*)$/, '$1, $2')} (Lv ${x.lv})`).join(', ')}</p>}
      {t.length > 0 && <Tbl><thead><tr><th className={th}>Trainer</th><th className={th}>Locatie</th><th className={cx(th, 'text-right')}>Lv</th></tr></thead>
        <tbody>{t.map((r, i) => <tr key={i}><td className={td}>{r[2]}</td><td className={cx(td, 'text-[13.5px] text-muted')}>{r[1]}</td><td className={cx(td, 'text-right tabular-nums')}>{r[5]}</td></tr>)}</tbody></Tbl>}
    </Sec>
  )
}

function MonDetail({ name }) {
  const { dexMap, abilMap, wildBy, learnBy } = useData()
  const r0 = dexMap.get(name)
  const zwakMap = useZwak()
  const [f, set] = useFilters('dex', DEX_INIT)
  const learn = learnBy.get(name)
  if (!r0) return (<><h2 className="text-[2.25rem] font-extrabold leading-tight">{name}</h2><p className="text-muted">Deze Pokémon staat niet in de Pokédex van de gids, maar komt wel voor bij trainers.</p><Trainers name={name} />{learn && <Sec title="Leerset"><LearnTable rows={learn} /></Sec>}</>)
  const wild = wildBy.get(name) || []
  const zwak = zwakMap.get(name)
  const r = f.z ? zwakRij(r0, zwak) : r0          // met ZWAK+ aan: stats, types en abilities als Radical Red
  const a = tyc(r[2]), b = has(r[3]) ? tyc(r[3]) : a
  const ex = winst(r0, r)
  const plus = verschil(r0, r)
  const anders = i => r[i] !== r0[i]
  return (
    <>
      <div className="-mx-[18px] -mt-[18px] flex items-end gap-5 border-b border-line px-[18px] pb-5 pt-6" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${a} var(--tint), var(--card)), color-mix(in srgb, ${b} var(--tint), var(--card)))` }}>
        <Sprite nr={r[0]} name={name} a={r[2]} b={r[3]} size={132} />
        <div>
          <h2 className="mb-2 text-[1.75rem] font-extrabold leading-tight sm:text-[2.25rem]">{name}</h2>
          <div className="flex flex-wrap items-center gap-2"><Types a={r[2]} b={r[3]} /><span className="text-[15px] font-semibold tabular-nums text-ink/75">#{String(r[0]).padStart(3, '0')}</span></div>
        </div>
      </div>
      <Sec title="Basisstats">
        {SN.map((s, i) => (
          <div key={s} className="mb-1.5 grid grid-cols-[64px_36px_1fr] items-center gap-2.5 text-[14.5px]">
            <span>{s}</span><b className="text-right tabular-nums">{r[4 + i]}{r[4 + i] < r0[4 + i] && <span className="sr-only"> (was {r0[4 + i]})</span>}</b>
            <span className="flex h-3 overflow-hidden rounded-full bg-soft">
              <i className="block h-full" style={{ width: `${Math.min(100, (r[4 + i] - ex[i]) / 2)}%`, background: 'var(--knoop)' }} />
              {ex[i] > 0 && <i className="block h-full rounded-r-full border-l-2 border-card" style={{ width: `${ex[i] / 2}%`, background: 'var(--boost)' }} />}
            </span>
          </div>
        ))}
        <div className="mt-2 grid grid-cols-[64px_36px_1fr] gap-2.5 border-t border-line pt-2 font-semibold"><span>Totaal</span><b className="text-right tabular-nums">{r[10]}</b>
          {plus !== 0 && <span className="tabular-nums text-boost-ink">{plus > 0 ? '+' : '−'}{Math.abs(plus)} door ZWAK+</span>}</div>
        {zwak && (
          <div className="mt-3 flex flex-wrap items-center gap-2.5 rounded-lg border border-line bg-card px-3 py-2 text-[14px]">
            <Pill tone="y">ZWAK+</Pill>
            <span className="flex-1">Met de startoptie ZWAK+ krijgt {name} de stats, types en abilities uit Radical Red.
              {f.z && (anders(2) || anders(3)) && <span className="block text-[13px] text-muted">Type zonder ZWAK+: {[r0[2], r0[3]].filter(has).join(' / ')}</span>}</span>
            <ToggleField label="Toon met ZWAK+" value={f.z} onChange={z => set({ z })} />
          </div>
        )}
      </Sec>
      <Sec title="Abilities">
        <dl className="grid gap-2">
          {[[11, 'Ability'], [12, 'Ability'], [13, 'Verborgen ability']].filter(([i]) => has(r[i])).map(([i, l]) => (
            <div key={i} className="rounded-lg border border-line bg-card px-3 py-2"><dt className="font-semibold"><AbilLink name={r[i]} /> <span className="ml-1.5"><Pill>{l}</Pill></span>
              {anders(i) && <span className="ml-1.5"><Pill tone="y">ZWAK+</Pill></span>}</dt><dd className="mt-0.5 text-sm text-muted">{abilMap.get(r[i])}{anders(i) && has(r0[i]) && <> · zonder ZWAK+: {r0[i]}</>}</dd></div>
          ))}
        </dl>
      </Sec>
      <Sec title="Evolutie">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1"><dt className="text-muted">Van</dt><dd><Linkified text={r[14]} /></dd><dt className="text-muted">Naar</dt><dd><Linkified text={r[15]} /></dd></dl>
      </Sec>
      <Sec title="Waar te krijgen">
        <p className="mb-2.5">{r[16]}</p>
        {wild.length > 0 && <Tbl><thead><tr><th className={th}>Locatie</th><th className={th}>Methode</th><th className={th}>Lv</th><th className={cx(th, 'text-right')}>Kans</th><th className={th}>Badges</th></tr></thead>
          <tbody>{wild.map((w, i) => <tr key={i}><td className={td}>{w[1]}</td><td className={cx(td, 'text-[13.5px] text-muted')}>{w[2]}</td><td className={cx(td, 'tabular-nums')}>{w[6] === w[7] ? w[6] : `${w[6]}–${w[7]}`}</td><td className={cx(td, 'text-right tabular-nums')}>{w[8] == null ? '—' : pct(w[8])}</td><td className={td}>{w[0] === 9 ? 'League' : w[0]}</td></tr>)}</tbody></Tbl>}
      </Sec>
      <Trainers name={name} />
      {learn && <Sec title="Leerset"><LearnTable rows={learn} /></Sec>}
    </>
  )
}

function MoveDetail({ name }) {
  const { D, moveMap, learnBy } = useData()
  const m = moveMap.get(name)
  const by = D.learn.filter(r => r[2] === name), tm = D.tms.filter(r => r[1] === name)
  const used = D.trainers.filter(r => String(r[10] || '').split(/,\s*/).includes(name)).length + D.gyms.reduce((n, g) => n + g.team.filter(t => t.slice(7, 11).includes(name)).length, 0)
  return (
    <>
      <div><h2 className="mb-2 text-[2.25rem] font-extrabold leading-tight">{name}</h2><div className="flex flex-wrap items-center gap-2">{m && <TypeChip t={m[1]} />}<Pill>Move</Pill></div></div>
      {m ? (<><div className="flex flex-wrap gap-2.5">{[[m[3], 'Kracht'], [m[4], 'Nauwkeurigheid'], [m[5], 'PP'], [m[2], 'Soort']].map(([v, l]) => (
        <div key={l} className="min-w-[96px] rounded-xl border border-line bg-card px-3.5 py-2.5"><b className="block text-[1.75rem] font-extrabold leading-none tabular-nums">{v}</b><span className="text-[13.5px] text-muted">{l}</span></div>))}</div>
        <p className="text-[17px]">{m[6]}</p></>) : <p className="text-muted">Geen gegevens over deze move in de gids.</p>}
      {tm.length > 0 && <Sec title="TM of HM"><dl className="grid grid-cols-[auto_1fr] gap-x-3">{tm.map(t => <Fragment key={t[0]}><dt className="font-extrabold">{t[0]}</dt><dd>{t[7]}</dd></Fragment>)}</dl></Sec>}
      <Sec title="Gebruikt door trainers"><p>{used} keer in een team van een trainer, gymleider of League-lid.</p></Sec>
      <Sec title={`Geleerd door ${new Set(by.map(r => r[0])).size} Pokémon`}>
        <div className="flex flex-wrap gap-x-2 gap-y-1.5">{by.map((r, i) => <span key={i} className="rounded-lg border border-line bg-card px-2 py-0.5"><Mon name={r[0]} className="!font-medium !no-underline" /><small className="ml-1.5 text-muted">{r[1] === 0 ? 'evolutie' : 'Lv ' + r[1]}</small></span>)}</div>
      </Sec>
    </>
  )
}

function AbilDetail({ name }) {
  const { D, abilMap } = useData()
  const list = D.dex.filter(r => r[11] === name || r[12] === name || r[13] === name)
  return (
    <>
      <div><h2 className="mb-2 text-[2.25rem] font-extrabold leading-tight">{name}</h2><Pill>Ability</Pill></div>
      <p className="text-[17px]">{abilMap.get(name) || 'Geen uitleg beschikbaar.'}</p>
      <Sec title={`${list.length} Pokémon in de Pokédex`}>
        <div className="flex flex-wrap gap-x-2 gap-y-1.5">{list.map(r => <span key={r[1]} className="rounded-lg border border-line bg-card px-2 py-0.5"><Mon name={r[1]} className="!font-medium !no-underline" />{r[13] === name && r[11] !== name && r[12] !== name && <small className="ml-1.5 text-muted">verborgen</small>}</span>)}</div>
      </Sec>
    </>
  )
}

export default function Drawer() {
  const { detail, back, close } = useData()
  const cur = detail[detail.length - 1]
  const ref = useRef(null), lastFocus = useRef(null), last = useRef(null)
  if (cur) last.current = cur
  const shown = cur || last.current /* inhoud blijft staan terwijl het paneel wegschuift */
  const closeBtn = useRef(null)
  /* Focus gaat de drawer in en komt bij sluiten terug; de pagina eronder scrollt niet mee. */
  useEffect(() => {
    if (cur) {
      if (!lastFocus.current) lastFocus.current = document.activeElement
      ref.current?.scrollTo(0, 0)
      closeBtn.current?.focus({ preventScroll: true })
    } else if (lastFocus.current) { lastFocus.current.focus?.({ preventScroll: true }); lastFocus.current = null }
    document.documentElement.style.overflow = cur ? 'hidden' : ''
  }, [cur])
  useEffect(() => {
    const k = e => { if (e.key === 'Escape' && cur) close() }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [cur, close])
  const btn = 'press inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-line bg-card px-3.5 py-1.5 font-semibold transition-colors hover:border-knoop'
  return (
    <>
      <div onClick={close} className={cx('fixed inset-0 z-50 bg-[#081b26]/55 transition-opacity', cur ? 'opacity-100 duration-[280ms] ease-[var(--ease-out)]' : 'pointer-events-none opacity-0 duration-200 ease-[var(--ease-in-out)]')} />
      <aside ref={ref} role="dialog" aria-modal="true" aria-label="Details" aria-hidden={!cur} inert={!cur}
        className={cx('fixed inset-y-0 right-0 z-[60] w-full max-w-[640px] overflow-auto overscroll-contain border-l border-line bg-paper transition-[translate] will-change-[translate]', cur ? 'translate-x-0 shadow-[-16px_0_40px_-20px_rgba(8,27,38,.5)] duration-[280ms] ease-[var(--ease-out)]' : 'translate-x-[102%] duration-200 ease-[var(--ease-in-out)]')}>
        <div className="sticky top-0 z-10 flex justify-between gap-2 border-b border-line bg-paper px-3.5 py-2.5">
          <button type="button" onClick={back} className={cx(btn, detail.length < 2 && 'invisible')}><LuArrowLeft aria-hidden />Terug</button>
          <button ref={closeBtn} type="button" onClick={close} className={btn}><LuX aria-hidden />Sluiten</button>
        </div>
        <div className="flex flex-col gap-5 p-[18px] pb-16">
          {shown?.kind === 'mon' && <MonDetail key={shown.name} name={shown.name} />}
          {shown?.kind === 'move' && <MoveDetail key={shown.name} name={shown.name} />}
          {shown?.kind === 'plek' && <PlekDetail key={shown.name} name={shown.name} />}
          {shown?.kind === 'abil' && <AbilDetail key={shown.name} name={shown.name} />}
        </div>
      </aside>
    </>
  )
}
