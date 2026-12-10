import { Fragment } from 'react'
import { has, useData, useFilters } from '../store.jsx'
import { AbilLink, BadgePill, Card, Mon, MoveList, Move, MonSprite, Pill, Section, PageHead, Station, TrainerSprite, Types, useWide, cx } from '../ui.jsx'

export function parseGym(g) {
  const p = g.title.split(' · '), s = (g.sub || '').split(' · ')
  if (/^Gym/.test(p[0])) return { kind: 'gym', n: +p[0].replace('Gym ', ''), leader: p[1], city: p[2], focus: s[0], badge: s[1], cap: (s[2] || '').replace('cap ', '') }
  if (/^Elite/.test(p[0])) return { kind: 'e4', n: +p[0].slice(-1), leader: p[1], city: 'Leagueweg', focus: 'Elite Four', cap: '65' }
  return { kind: 'champ', leader: p[1], city: 'Leagueweg', focus: 'Champion', cap: '65' }
}
const label = p => (p.kind === 'gym' ? p.n : p.kind === 'e4' ? 'E' + p.n : 'C')

const isReward = t => t[0] === 'Na de badge'
/* "252 Spe" niet over twee regels breken: vaste spatie tussen getal en stat. */
const spread = s => s.replace(/(\d+) (\w+)/g, '$1\u00a0$2')

/* Team: tabel op brede schermen, kaarten op mobiel. */
export function Team({ team }) {
  const mons = team.filter(t => !isReward(t))
  const th = 'whitespace-nowrap border-b border-line bg-soft px-3 py-2 text-left text-[13px] font-semibold'
  const td = 'border-b border-line px-3 py-2.5 align-middle'
  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-line bg-card max-md:hidden">
        <table className="w-full border-collapse text-[14.5px]">
          <thead><tr><th className={th}>Pokémon</th><th className={cx(th, 'text-right')}>Lv</th><th className={th}>Type</th><th className={th}>Item · ability · nature</th><th className={th}>Moves</th></tr></thead>
          <tbody>
            {mons.map((t, i) => (
              <tr key={i} className="[&:last-child>td]:border-b-0">
                <td className={td}><div className="flex items-center gap-2.5"><MonSprite name={t[0]} a={t[2]} b={t[3]} size={48} /><Mon name={t[0]} /></div></td>
                <td className={cx(td, 'text-right font-extrabold tabular-nums')}>{t[1]}</td>
                <td className={td}><div className="flex flex-col items-start gap-1"><Types a={t[2]} b={t[3]} /></div></td>
                <td className={cx(td, 'text-[13.5px]')}><div>{has(t[4]) ? t[4] : <span className="text-muted">geen item</span>}</div><div>{has(t[5]) ? <><AbilLink name={t[5]} /> <span className="text-muted">· {t[6]}</span></> : <span className="text-muted">{t[6]}</span>}</div>{has(t[11]) && <div className="mt-0.5 text-[12.5px] tabular-nums text-muted">{spread(t[11])}</div>}</td>
                <td className={cx(td, 'min-w-[240px]')}><MoveList list={t.slice(7, 11)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-2.5 md:hidden">
        {mons.map((t, i) => (
          <Card key={i} className="flex flex-col gap-2.5 p-3.5">
            <div className="flex items-center gap-3">
              <MonSprite name={t[0]} a={t[2]} b={t[3]} size={56} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2"><Mon name={t[0]} className="text-[1.125rem]" /><span className="font-extrabold tabular-nums">Lv {t[1]}</span></div>
                <div className="mt-1"><Types a={t[2]} b={t[3]} /></div>
              </div>
            </div>
            <p className="text-[13.5px]">{has(t[4]) ? t[4] : <span className="text-muted">geen item</span>}{has(t[5]) && <> <span className="text-muted">·</span> <AbilLink name={t[5]} /></>} <span className="text-muted">· {t[6]}</span></p>
            {has(t[11]) && <p className="-mt-1.5 text-[12.5px] tabular-nums text-muted">{spread(t[11])}</p>}
            <MoveList list={t.slice(7, 11)} />
          </Card>
        ))}
      </div>
    </>
  )
}

/* Kieslijn: gyms op koraal, Elite Four en Champion op geel. De gekozen halte wordt een overstapcirkel. */
function Picker({ gs, sel, set }) {
  return (
    <div role="group" aria-label="Kies een gym" className="-mx-1 mb-6 flex overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin]">
      {gs.map((x, i) => {
        const lg = x.kind !== 'gym', next = gs[i + 1]
        return (
          <div key={i} className="relative min-w-[78px] flex-1">
            {next && <span aria-hidden className="absolute left-1/2 right-[-50%] top-[17px] h-1.5" style={{ background: next.kind !== 'gym' ? 'var(--line-naslag)' : 'var(--line-route)' }} />}
            <button type="button" aria-pressed={i === sel} onClick={() => set({ sel: i })}
              className="press group relative flex w-full flex-col items-center gap-1.5 rounded-lg px-1 pb-1 text-center">
              <Station line={lg ? 'league' : 'route'} active={i === sel} size={40}>{label(x)}</Station>
              <span className={cx('text-[13px] leading-tight', i === sel ? 'font-extrabold' : 'font-semibold text-muted group-hover:text-ink')}>{x.kind === 'gym' ? x.city : x.leader}</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function TrainerTeam({ rows }) {
  const wide = useWide()
  /* Item en ability delen één kolom, alleen als iemand er een heeft; anders vallen de moves uit de kaart. */
  const item = rows.some(r => has(r[8])), abil = rows.some(r => has(r[9]))
  if (!wide) return (
    <ul className="m-0 list-none divide-y divide-line p-0">
      {rows.map((r, i) => (
        <li key={i} className="flex flex-col gap-2 px-3.5 py-3">
          <div className="flex items-center gap-2.5"><MonSprite name={r[4]} a={r[6]} b={r[7]} size={40} />
            <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2"><Mon name={r[4]} /><b className="tabular-nums">Lv {r[5]}</b></div><div className="mt-0.5"><Types a={r[6]} b={r[7]} compact /></div></div>
          </div>
          {(has(r[8]) || has(r[9])) && <p className="text-[13.5px]">{has(r[8]) && r[8]}{has(r[8]) && has(r[9]) && <span className="text-muted"> · </span>}{has(r[9]) && <AbilLink name={r[9]} />}</p>}
          <MoveList list={r[10]} />
        </li>
      ))}
    </ul>
  )
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead><tr>{['Pokémon', 'Lv', 'Type', (item || abil) && (!abil ? 'Item' : !item ? 'Ability' : 'Item · ability'), 'Moves'].filter(Boolean).map(h => <th key={h} className={cx('whitespace-nowrap border-b border-line bg-soft/60 px-2.5 py-1.5 text-[13px] font-semibold', h === 'Lv' ? 'text-right' : 'text-left')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="align-top">
              <td className="border-b border-line px-2.5 py-2 last:border-0"><div className="flex items-center gap-2"><MonSprite name={r[4]} size={36} /><Mon name={r[4]} /></div></td>
              <td className="border-b border-line px-2.5 py-2 text-right tabular-nums">{r[5]}</td>
              <td className="border-b border-line px-2.5 py-2"><div className="flex flex-col items-start gap-1"><Types a={r[6]} b={r[7]} /></div></td>
              {(item || abil) && <td className="border-b border-line px-2.5 py-2 text-[13.5px]">{has(r[8]) && <div className="text-muted">{r[8]}</div>}{has(r[9]) && <AbilLink name={r[9]} />}</td>}
              <td className="min-w-[130px] border-b border-line px-2.5 py-2"><MoveList list={r[10]} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function TrainerCard({ rows, level = 3 }) {
  const H = `h${level}`
  const f = rows[0]
  return (
    <Card className="overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line bg-soft px-3.5 py-2.5">
        <H className="text-[1.125rem] font-extrabold">{f[2]}</H>
        <span className="flex flex-wrap gap-1.5">
          {f[3] === 'Gym' && <Pill tone="y">Gymtrainer</Pill>}{f[3] === 'Verhaal' && <Pill tone="b">Verhaal</Pill>}
          {has(f[12]) && f[12].split(' · ').map(n => <Pill key={n}>{n}</Pill>)}
          <Pill>{f[1]}</Pill><BadgePill b={f[0]} />
        </span>
      </header>
      <TrainerTeam rows={rows} />
    </Card>
  )
}

/* Eerste gevecht of postgame: twee segmenten, het gekozen segment krijgt de lijnkleur van de halte. */
function Ronde({ g, p, ronde, set }) {
  const tweede = p.kind === 'gym' ? 'Rematch' : 'Ronde 2'
  const line = p.kind === 'gym' ? 'var(--line-route)' : 'var(--line-naslag)'
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div role="group" aria-label="Welk gevecht" className="inline-flex rounded-lg border-[1.5px] border-[var(--field-line)] bg-card p-0.5">
        {['Eerste gevecht', tweede].map((l, i) => (
          <button key={l} type="button" aria-pressed={ronde === i} onClick={() => set({ ronde: i })}
            className={cx('press rounded-md px-3.5 py-1.5 text-[14.5px] font-semibold', ronde === i ? 'bg-enamel text-enamel-ink' : 'text-muted hover:text-ink')}
            style={ronde === i ? { boxShadow: `inset 0 0 0 2px ${line}` } : undefined}>{l}</button>
        ))}
      </div>
      {ronde === 1 && <p className="text-[14.5px] text-muted">{g.rematchSub}</p>}
    </div>
  )
}

/* Eén beloning: Pokémon met sprite en level, TM/HM met de move als link, anders de itemnaam. */
function BeloningRij({ r }) {
  const { dexMap } = useData()
  const tm = r[2].match(/^((?:TM|HM)\d+) – (.+)$/)
  const td = 'border-b border-line px-3 py-2 [tr:last-child>&]:border-b-0'
  return (
    <tr>
      <td className={td}>{dexMap.has(r[2]) ? <span className="flex items-center gap-2"><MonSprite name={r[2]} size={32} /><Mon name={r[2]} /></span>
        : tm ? <span className="flex flex-wrap items-center gap-2"><b className="tabular-nums">{tm[1]}</b><Move name={tm[2]} /></span> : <b>{r[2]}</b>}</td>
      <td className={cx(td, 'text-right tabular-nums text-muted')}>{dexMap.has(r[2]) ? 'Lv ' + r[3] : r[3] > 1 ? '×' + r[3] : ''}</td>
    </tr>
  )
}

export default function Gyms() {
  const { D } = useData()
  const [f, set] = useFilters('gym', { sel: 0, ronde: 0 })
  const gs = D.gyms.map(parseGym)
  const p = gs[f.sel], g = D.gyms[f.sel]
  const later = f.ronde === 1 && g.rematch
  const reward = later ? null : g.team.find(isReward)
  const gymLoc = p.city + ' – Gym'
  const tr = p.kind === 'gym' ? D.trainers.filter(r => r[1] === gymLoc) : []
  const byT = []; let k = ''
  tr.forEach(r => { if (r[11] !== k) { byT.push([]); k = r[11] } byT[byT.length - 1].push(r) })
  const items = p.kind === 'gym' ? D.items.filter(r => r[1] === gymLoc && r[4] !== 'Postgame-beloning') : []
  const postStarter = later && p.kind === 'gym' ? D.items.find(r => r[1] === gymLoc && r[4] === 'Postgame-beloning') : null
  const types = p.kind === 'gym' ? null : D.extra.e4types[p.leader]
  const tip = p.kind === 'gym' && !later ? D.extra.gymtips[p.n] : null
  const role = p.kind === 'gym' ? `Gymleider van ${p.city}` : p.kind === 'e4' ? `Elite Four, lid ${p.n}` : 'Champion'
  return (
    <>
      <PageHead title="Gyms & League" text="Volledige teams in volgorde, met de IV's en EV's van elke Pokémon. Na de Champion kun je iedereen opnieuw uitdagen. Kies een Pokémon, move of ability voor details." />
      <Picker gs={gs} sel={f.sel} set={set} />
      <Card className="mb-5 flex items-center gap-4 p-3.5 sm:gap-6 sm:p-5">
        <div className="grid size-[88px] shrink-0 place-items-center rounded-xl bg-soft sm:size-[136px]"><TrainerSprite name={p.leader} size={128} className="max-sm:!size-20" /></div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.75rem] font-extrabold leading-tight sm:text-[2.25rem]">{p.leader}</h2>
          <p className="mt-1 text-muted">{role}.{p.kind === 'gym' ? ` Type: ${p.focus}.` : ''}</p>
          {types && <div className="mt-2"><Types a={types[0]} b={types[1]} /></div>}
          <div className="mt-2.5 flex flex-wrap gap-2">
            {p.badge && <Pill tone="g">{p.badge}</Pill>}
            <Pill tone="cap">level cap {p.cap}</Pill>
          </div>
        </div>
      </Card>
      {tip && <p className="mb-5 max-w-[70ch]"><b>De puzzel:</b> {tip}</p>}
      {g.rematch && <Ronde g={g} p={p} ronde={later ? 1 : 0} set={set} />}
      <Team team={later ? g.rematch : g.team} />
      {postStarter && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-enamel px-4 py-3 text-enamel-ink">
          <b className="text-sign">Eerste rematchwinst</b><span className="flex items-center gap-2"><MonSprite name={postStarter[2]} size={32} /><Mon name={postStarter[2]} className="!text-enamel-ink" /> (Lv. {postStarter[3]})</span>
        </div>
      )}
      {reward && (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl bg-enamel px-4 py-3 text-enamel-ink">
          <b className="text-sign">Na de badge</b><span>{reward[1].replace(/\s+/g, ' ')}</span>
        </div>
      )}
      {p.kind === 'gym' && !later && items.length > 0 && (
        <>
          <Section title="Beloningen" text="Bij de badge krijg je de eerste, daarna kies je er één uit de andere drie." />
          <Card className="max-w-2xl overflow-hidden">
            <table className="w-full border-collapse text-[14.5px]"><tbody>
              {[['Krijg je bij de badge', items.filter(r => !r[4].startsWith('Gymbeloning'))], ['Kies er één', items.filter(r => r[4].startsWith('Gymbeloning'))]].map(([kop, rs]) => rs.length > 0 && (
                <Fragment key={kop}>
                  <tr><th colSpan={2} className="border-b border-line bg-soft px-3 py-1.5 text-left text-[13px] font-semibold">{kop}</th></tr>
                  {rs.map(r => <BeloningRij key={r[2]} r={r} />)}
                </Fragment>
              ))}
            </tbody></table>
          </Card>
        </>
      )}
      {byT.length > 0 && (
        <>
          <Section title={`Gymtrainers in ${p.city}`} text="Deze trainers staan vóór de leider." />
          <div className="grid items-start gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr))]">
            {byT.map((rows, i) => <TrainerCard key={i} rows={rows} />)}
          </div>
        </>
      )}
    </>
  )
}
