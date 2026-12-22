import { Children, useEffect, useMemo, useState } from 'react'
import {
  LuFlame, LuDroplet, LuZap, LuLeaf, LuSnowflake, LuSwords, LuSkull, LuMountain, LuFeather,
  LuBrain, LuBug, LuGem, LuGhost, LuMoon, LuShield, LuSparkles, LuCircle, LuWind, LuChevronUp, LuChevronDown, LuSlidersHorizontal,
} from 'react-icons/lu'
import { BASE, has, useData } from './store.jsx'

export const TC = {
  Normal: '#A8A8A0', Fire: '#F0652B', Water: '#4A88E8', Electric: '#F5C518', Grass: '#4CAF50', Ice: '#6FD0DE',
  Fighting: '#C23B2B', Poison: '#A04BC8', Ground: '#D2AC5E', Flying: '#8A9CEB', Psychic: '#F2568A', Bug: '#93AD1E',
  Rock: '#B3A465', Ghost: '#6E5CB0', Dragon: '#5B3FD6', Dark: '#5C4B44', Steel: '#8299A8', Fairy: '#EA8CC4',
}
const TI = {
  Normal: LuCircle, Fire: LuFlame, Water: LuDroplet, Electric: LuZap, Grass: LuLeaf, Ice: LuSnowflake,
  Fighting: LuSwords, Poison: LuSkull, Ground: LuMountain, Flying: LuFeather, Psychic: LuBrain, Bug: LuBug,
  Rock: LuGem, Ghost: LuGhost, Dragon: LuWind, Dark: LuMoon, Steel: LuShield, Fairy: LuSparkles,
}
export const tyc = t => TC[t] || '#888'
const lum = h => {
  const n = parseInt(h.slice(1), 16)
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
  return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255)
}
/* Tekstkleur op een typekleur: wit of donker, wat het meeste contrast geeft. */
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
export const fg = h => (ratio(lum(h), 1) >= ratio(lum(h), lum('#1a1a14')) ? '#fff' : '#1a1a14')
const cx = (...a) => a.filter(Boolean).join(' ')

export function TypeChip({ t, compact }) {
  if (!has(t)) return null
  const c = tyc(t), I = TI[t] || LuCircle
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md py-px pl-1.5 pr-2 text-[13px] font-bold leading-[1.45]"
      style={{ background: c, color: fg(c) }} title={t}>
      <I aria-hidden className="size-3.5" />{compact ? <span className="sr-only">{t}</span> : t}
    </span>
  )
}
export const Types = ({ a, b, compact }) => (
  <span className="inline-flex flex-wrap gap-1"><TypeChip t={a} compact={compact} /><TypeChip t={b} compact={compact} /></span>
)

/* Sprite met vaste plek: toont je eigen afbeelding uit public/sprites, anders een typeembleem. */
export function Sprite({ nr, name, a, b, size = 56, className, file: forced }) {
  const { sprites } = useData()
  const file = forced || sprites?.[nr]
  /* Fout onthouden per bestand: React hergebruikt dit component bij een ander team, een booleaanse vlag bleef dan hangen. */
  const [badFile, setBad] = useState(null)
  const bad = badFile === file
  const c1 = tyc(a), c2 = has(b) ? tyc(b) : c1
  const I = TI[a] || LuCircle
  const box = { width: size, height: size }
  if (file && !bad) {
    return <img src={BASE + 'sprites/' + file} alt={name} width={size} height={size} loading="lazy" onError={() => setBad(file)}
      className={cx('pixel shrink-0 object-contain', className)} style={box} />
  }
  return (
    <span aria-hidden className={cx('relative inline-grid shrink-0 place-items-center overflow-hidden rounded-[22%]', className)}
      style={{ ...box, background: `linear-gradient(135deg, ${c1}, ${c2})`, color: fg(c1) }}>
      <I className="absolute -bottom-[14%] -right-[10%] opacity-25" style={{ width: size * 0.78, height: size * 0.78 }} />
      <span className="relative font-extrabold leading-none" style={{ fontSize: size * 0.5 }}>{String(name || '?')[0]}</span>
    </span>
  )
}
/* Sprite op naam: Pokédex eerst, anders de extra sprites uit teams en wilde Pokémon (names.json). */
export function MonSprite({ name, size = 40, className, a, b }) {
  const { dexMap, spriteNames } = useData()
  const d = dexMap.get(name)
  if (d) return <Sprite nr={d[0]} name={name} a={d[2]} b={d[3]} size={size} className={className} />
  const file = spriteNames?.[name]
  return file ? <Sprite file={file} name={name} a={a} b={b} size={size} className={className} />
    : <span className="inline-block shrink-0" style={{ width: size, height: size }} />
}

/* Gymleider, Elite Four of Champion, uit de ROM (sprites/trainers). */
export function TrainerSprite({ name, size = 128, className }) {
  const { trainerSprites } = useData()
  const file = trainerSprites?.[name]
  const [badFile, setBad] = useState(null)
  const bad = badFile === file
  if (!file || bad) return <span aria-hidden className={cx('inline-block shrink-0 rounded-lg bg-soft', className)} style={{ width: size, height: size }} />
  return <img src={BASE + 'sprites/trainers/' + file} alt={name} width={size} height={size} onError={() => setBad(file)}
    className={cx('pixel shrink-0 object-contain', className)} style={{ width: size, height: size }} />
}

export const Pill = ({ tone, children }) => (
  <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-px text-[12.5px] font-semibold',
    tone === 'cap' ? 'border-enamel bg-enamel font-extrabold text-sign dark:border-enamel-line'
      : tone === 'g' ? 'border-knoop bg-knoop text-white dark:text-paper' : tone === 'y' ? 'border-sign bg-sign text-[#0d2633]'
      : tone === 'b' ? 'border-water bg-water text-white dark:text-paper' : 'border-line bg-soft')}>{children}</span>
)
export const BadgePill = ({ b }) => <Pill tone="g">{b === 0 ? 'Start' : b === 9 ? 'Na de League' : `${b} badge${b > 1 ? 's' : ''}`}</Pill>

const linkCls = 'cursor-pointer text-left font-semibold underline decoration-knoop/45 decoration-[1.5px] underline-offset-[3px] hover:text-knoop hover:decoration-knoop'
export function Mon({ name, className }) {
  const { open } = useData()
  return <button type="button" onClick={() => open('mon', name)} className={cx(linkCls, className)}>{name}</button>
}
export function AbilLink({ name }) {
  const { open } = useData()
  return has(name) ? <button type="button" onClick={() => open('abil', name)} className={linkCls}>{name}</button> : <span className="text-muted">—</span>
}
export function Move({ name }) {
  const { open, moveMap } = useData()
  const m = moveMap.get(name)
  return (
    <button type="button" onClick={() => open('move', name)} title={m ? `${m[1]}, ${m[2]}. ${m[6]}` : name}
      className="press inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-card py-[3px] pl-2 pr-2.5 text-[13.5px] font-medium transition-colors hover:border-knoop">
      <span className="size-2.5 shrink-0 rounded-full" style={{ background: m ? tyc(m[1]) : 'var(--muted)' }} />{name}
    </button>
  )
}
export const MoveList = ({ list }) => (
  <div className="flex flex-wrap gap-1.5">{(Array.isArray(list) ? list : String(list || '').split(/,\s*/)).filter(has).map(m => <Move key={m} name={m} />)}</div>
)
export function Linkified({ text }) {
  const { linkRe } = useData()
  if (!has(text)) return <span className="text-muted">—</span>
  const out = []; let i = 0, m; linkRe.lastIndex = 0
  while ((m = linkRe.exec(text))) {
    if (m.index > i) out.push(text.slice(i, m.index))
    out.push(<Mon key={m.index} name={m[0]} />); i = m.index + m[0].length
  }
  if (i < text.length) out.push(text.slice(i))
  return <>{out}</>
}

/* Station op de lijnenkaart. line: 'route' | 'league' | 'wereld'; active: gevulde overstapcirkel. */
export const Station = ({ children, line = 'route', active, size = 40, className }) => (
  <span className={cx('station', line === 'league' && 'league', active && 'overstap', className)}
    style={{ width: size, height: size, fontSize: Math.round(size * 0.36), '--c': line === 'league' ? 'var(--line-naslag)' : `var(--line-${line})` }}>{children}</span>
)

/* Beloningsbalk: geel label op email. */
export const Strook = ({ label, children, className }) => (
  <div className={cx('flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl bg-enamel px-4 py-3 text-enamel-ink', className)}>
    <b className="text-sign">{label}</b><span>{children}</span>
  </div>
)
/* Knop die eruitziet als link, voor sprongen met filters. */
export const Sprong = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className={linkCls}>{children}</button>
)

export function PageHead({ title, text }) {
  return (
    <header className="mb-6 flex max-w-[70ch] flex-col gap-1.5">
      <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-[2.25rem]">{title}</h1>
      <p className="text-muted">{text}</p>
    </header>
  )
}
export const Section = ({ title, text, className }) => (
  <div className={cx('mb-3.5 mt-10 flex flex-wrap items-baseline gap-x-4 gap-y-1', className)}>
    <h2 className="text-[1.375rem] font-extrabold">{title}</h2>{text && <p className="text-[14.5px] text-muted">{text}</p>}
  </div>
)
export const Card = ({ className, children, ...p }) => (
  <div className={cx('rounded-xl border border-line bg-card shadow-[0_6px_18px_-12px_rgba(13,38,51,.35)]', className)} {...p}>{children}</div>
)
export const Empty = ({ children = 'Niets gevonden. Pas je filters aan.' }) => (
  <div className="col-span-full rounded-xl border-[1.5px] border-dashed border-line px-4 py-10 text-center text-muted">{children}</div>
)

const fieldCls = 'min-w-0 rounded-lg border-[1.5px] border-[var(--field-line)] bg-paper px-3 py-2 placeholder:text-muted outline-none focus:border-knoop focus:ring-3 focus:ring-knoop/25'
/* Filters: op mobiel alleen het zoekveld, de rest achter één knop, zodat de resultaten in beeld blijven. */
export function Controls({ children }) {
  const wide = useWide()
  const [open, setOpen] = useState(false)
  const [first, ...rest] = Children.toArray(children)
  const box = 'mb-4 grid grid-cols-2 gap-2.5 rounded-xl border border-line bg-card p-3.5 md:flex md:flex-wrap md:gap-3'
  if (wide || !rest.length) return <div className={box}>{children}</div>
  const active = rest.filter(c => c.props.value && !/^Sorteren/.test(c.props.label)).length
  return (
    <div className={box}>
      {first}
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className="press col-span-2 inline-flex items-center justify-center gap-2 rounded-lg border-[1.5px] border-[var(--field-line)] py-2 text-[14px] font-semibold">
        <LuSlidersHorizontal aria-hidden className="size-4" />{open ? 'Verberg filters' : 'Filters'}{active > 0 && <span className="rounded-full bg-knoop px-1.5 text-[12px] text-white dark:text-paper">{active}</span>}
      </button>
      {open && rest}
    </div>
  )
}
export function SearchField({ label, value, onChange, placeholder }) {
  return (
    <label className="col-span-2 flex min-w-0 flex-col gap-1 md:min-w-[240px] md:flex-[1_1_240px]">
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      <input type="search" className={fieldCls} value={value || ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
    </label>
  )
}
/* Aan/uit-schakelaar met zichtbaar label: een echte checkbox (toetsenbord, schermlezer), getekend als schakelaar. */
export function ToggleField({ label, value, onChange, hint }) {
  return (
    <label className="flex min-w-0 cursor-pointer flex-col gap-1 md:min-w-[120px]">
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      <span className="flex h-[42px] items-center gap-2.5">
        <input type="checkbox" role="switch" checked={!!value} onChange={e => onChange(e.target.checked)} className="peer sr-only" />
        <span aria-hidden className="relative h-6 w-11 shrink-0 rounded-full border-[1.5px] border-[var(--field-line)] bg-soft transition-colors duration-200 peer-checked:border-knoop peer-checked:bg-knoop peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)] after:absolute after:left-[2px] after:top-[2px] after:size-[17px] after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-200 after:ease-[var(--ease-out)] peer-checked:after:translate-x-[20px]" />
        <span className="whitespace-nowrap text-[14px]">{value ? 'Aan' : 'Uit'}{hint && <span className="ml-1.5 text-[13px] text-muted">{hint}</span>}</span>
      </span>
    </label>
  )
}
export function SelectField({ label, value, onChange, options }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 md:min-w-[150px]">
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      <select className={fieldCls} value={value || ''} onChange={e => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}
export const badgeOpts = [['', 'Alle badges'], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [String(n), n === 9 ? 'Na de League' : n === 0 ? 'Start (0 badges)' : `Na ${n} badge${n > 1 ? 's' : ''}`])]
export const optsOf = (arr, i, all) => [['', all], ...[...new Set(arr.map(r => r[i]))].filter(has).sort((a, b) => String(a).localeCompare(String(b), 'nl')).map(v => [v, v])]
export const typeOpts = [['', 'Alle types'], ...Object.keys(TC).map(t => [t, t])]
export const Count = ({ children }) => <p className="mb-3.5 text-sm tabular-nums text-muted">{children}</p>

/* Tabel met sorteerbare kolommen. cols: {h, v(row), r?(row), n?, c?} */
export function SortTable({ cols, rows, def }) {
  const [s, setS] = useState(def || { k: -1, dir: 1 })
  const sorted = useMemo(() => {
    if (s.k < 0) return rows
    const c = cols[s.k]
    return rows.slice().sort((a, b) => {
      const x = c.v(a), y = c.v(b), na = typeof x === 'number', nb = typeof y === 'number'
      if (na && nb) return (x - y) * s.dir
      if (na) return -1
      if (nb) return 1
      return String(x).localeCompare(String(y), 'nl') * s.dir
    })
  }, [rows, s, cols])
  const wide = useWide()
  if (!rows.length) return <Empty />
  const show = (c, r) => (c.r ? c.r(r) : c.v(r))
  if (!wide) {
    const head = cols.filter(c => c.m === 'head'), text = cols.filter(c => c.m === 'text'), facts = cols.filter(c => !c.m)
    return (
      <>
        <label className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-muted">Sorteren op
          <select className={fieldCls + ' flex-1 text-ink'} value={s.k} onChange={e => { const k = +e.target.value; setS({ k, dir: cols[k].n ? -1 : 1 }) }}>
            {cols.map((c, i) => <option key={i} value={i}>{c.h}</option>)}
          </select>
        </label>
        <ul className="m-0 grid list-none gap-2 p-0">
          {sorted.slice(0, 200).map((r, ri) => <StackRow key={ri} head={head.map((c, i) => <span key={i}>{show(c, r)}</span>)}
            facts={facts.map(c => [c.h, show(c, r)]).filter(([, v]) => has(v))} text={text.map(c => c.v(r)).filter(has).join(' ')} />)}
        </ul>
        {sorted.length > 200 && <p className="mt-3 text-center text-sm text-muted">De eerste 200 van {sorted.length}. Zoek of filter voor de rest.</p>}
      </>
    )
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card">
      <table className="w-full border-collapse text-[14.5px]">
        <thead>
          <tr>{cols.map((c, i) => (
            <th key={i} aria-sort={s.k === i ? (s.dir > 0 ? 'ascending' : 'descending') : 'none'}
              className={cx('whitespace-nowrap border-b border-line bg-soft px-3 py-1.5 text-[13px] font-semibold', c.n ? 'text-right' : 'text-left')}>
              <button type="button" className="inline-flex min-h-6 min-w-6 items-center gap-1 font-semibold hover:text-knoop"
                onClick={() => setS(p => p.k === i ? { k: i, dir: -p.dir } : { k: i, dir: c.n ? -1 : 1 })}>
                {c.h}{s.k === i && (s.dir > 0 ? <LuChevronUp aria-hidden className="size-3.5" /> : <LuChevronDown aria-hidden className="size-3.5" />)}
              </button>
            </th>))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, ri) => (
            <tr key={ri} className="hover:bg-soft/60">
              {cols.map((c, i) => (
                <td key={i} className={cx('border-b border-line px-3 py-2 align-top last:border-b-0', c.n && 'text-right tabular-nums', c.c)}>{c.r ? c.r(r) : c.v(r)}</td>
              ))}
            </tr>))}
        </tbody>
      </table>
    </div>
  )
}
/* true vanaf md (768px): tabel. Daaronder gestapelde rijen, zodat cijfers niet buiten beeld vallen. */
export function useWide() {
  const q = '(min-width: 768px)'
  const [w, setW] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => setW(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return w
}
/* Gestapelde rij: kop (naam, type), cijfers als 'Label waarde', tekst eronder. */
export const StackRow = ({ head, facts, text }) => (
  <li className="rounded-xl border border-line bg-card px-3.5 py-3">
    <div className="flex flex-wrap items-center gap-2">{head}</div>
    {facts?.length > 0 && <dl className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-0.5 text-[13.5px]">
      {facts.map(([l, v], i) => <div key={i} className="flex gap-1"><dt className="text-muted">{l}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}
    </dl>}
    {text && <p className="mt-1.5 text-[13.5px] text-muted">{text}</p>}
  </li>
)
export { cx }
