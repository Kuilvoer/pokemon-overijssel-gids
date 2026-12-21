import { Fragment, useState } from 'react'
import { LuCheck, LuEye, LuEyeOff } from 'react-icons/lu'
import { naarGym, naarWild, useData, useOpslag } from '../store.jsx'
import { Mon, MonSprite, PageHead, Pill, Sprong, Station, cx } from '../ui.jsx'

const knop = 'press inline-flex items-center gap-2 rounded-lg border-[1.5px] px-3.5 py-1.5 text-[15px] font-semibold'
export const knopVol = cx(knop, 'border-knoop bg-knoop text-white hover:opacity-90 dark:text-paper')
export const knopLijn = cx(knop, 'border-[var(--field-line)] bg-card hover:border-knoop')

/* Voortgang is het aantal gehaalde stappen; het verhaal is lineair, dus één getal is genoeg. */
export function useVoortgang() {
  const { D } = useData()
  const stappen = D.extra.route.stappen
  const [n, set] = useOpslag('ov-stap', 0)
  const klaar = Number.isInteger(n) ? Math.min(Math.max(n, 0), stappen.length) : 0
  return { stappen, klaar, set }
}

/* Volgend doel: waar je heen moet en tot welk level je mag trainen. Ook op Start. */
export function VolgendDoel({ stappen, klaar, set, link }) {
  const s = stappen[klaar]
  const verborgen = s?.spoiler
  return (
    <div className="rounded-xl bg-enamel px-4 py-4 text-enamel-ink sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-[1.375rem] font-extrabold leading-tight">{s ? <>Volgend doel: <span className="text-sign">{s.titel.replace('Gym ', 'Gym\u00a0')}</span></> : 'Alles gehaald'}</h2>
          <p className="mt-1 text-enamel-muted">{!s ? 'Je hebt elke stap van Pokémon Overijssel afgerond.' : verborgen ? s.spoiler : `${s.plek}. ${s.tekst}`}</p>
          <p className="mt-2 text-[14.5px] font-semibold tabular-nums">{klaar} van {stappen.length} stappen{s?.cap ? `, level cap ${s.cap}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {s && <button type="button" onClick={() => set(klaar + 1)} className={cx(knop, 'border-sign bg-sign text-[#0d2633]')}><LuCheck aria-hidden />Stap gehaald</button>}
          {link ? <a href="#stappen" className={cx(knop, 'border-enamel-line bg-enamel-2 text-enamel-ink no-underline')}>Hele stappenplan</a>
            : klaar > 0 && <button type="button" onClick={() => set(klaar - 1)} className={cx(knop, 'border-enamel-line bg-enamel-2 text-enamel-ink')}>Stap terug</button>}
        </div>
      </div>
    </div>
  )
}

export default function Plan() {
  const { D, dexMap } = useData()
  const { stappen, klaar, set } = useVoortgang()
  const [spoilers, setSpoilers] = useState(false)
  /* Kaarten die met een badge opengaan. Eilanden, ruïne en plekken met een eigen stap (opent) vragen meer dan een badge. */
  const apart = new Set([...D.extra.wadden.eilanden.map(e => e.naam), 'Ruïne (zandgroeve)', ...D.extra.gebieden.lijst.map(g => g.naam), ...D.wild.map(r => r[1]).filter(l => /^Victory Road|^Bellingeweer/.test(l)), ...stappen.flatMap(s => s.opent || [])])
  const nieuw = b => [...new Set(D.wild.filter(r => r[0] === b && r[8] != null && !apart.has(r[1])).map(r => r[1]))]
  return (
    <>
      <PageHead title="Stappenplan" text="Het hele verhaal op volgorde. Vink de stap aan die je als laatste hebt gehaald; de stappen ervoor gaan vanzelf mee. Je voortgang blijft in deze browser staan." />
      <VolgendDoel stappen={stappen} klaar={klaar} set={set} />
      <button type="button" aria-pressed={spoilers} onClick={() => setSpoilers(v => !v)} className={cx(knopLijn, 'mt-4')}>
        {spoilers ? <LuEyeOff aria-hidden /> : <LuEye aria-hidden />}{spoilers ? 'Verberg spoilers' : 'Toon spoilers van de finale'}
      </button>
      <ol className="m-0 mt-6 list-none p-0">
        {stappen.map((s, i) => {
          const af = i < klaar, nu = i === klaar, dicht = s.spoiler && !spoilers && !af
          const geel = s.league || s.postgame, kleur = geel ? 'var(--line-naslag)' : 'var(--line-route)'
          const open = s.gym ? nieuw(s.gym) : s.opent || []
          return (
            <li key={s.titel} className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-x-3 pb-7 sm:gap-x-5 [&:last-child]:pb-0">
              {i < stappen.length - 1 && <span aria-hidden className="absolute -bottom-3 left-[19px] top-5 w-1.5" style={{ background: stappen[i + 1].league || stappen[i + 1].postgame ? 'var(--line-naslag)' : 'var(--line-route)' }} />}
              <div className="flex justify-center">
                {s.gym || s.league ? <Station line={geel ? 'league' : 'route'} active={nu} size={40} className="self-start">{s.gym || 'L'}</Station>
                  : <span aria-hidden className="relative z-10 mt-2 size-6 rounded-full border-[5px] bg-card" style={{ borderColor: kleur, background: nu ? 'var(--ink)' : undefined }} />}
              </div>
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-6 gap-y-2 pt-1">
                <div className="min-w-0 max-w-[65ch] flex-1 basis-72">
                  <h2 className="text-[1.125rem] font-extrabold leading-snug">{s.gym ? <Sprong onClick={() => naarGym(s.gym - 1)}>{s.titel}</Sprong> : s.league ? <Sprong onClick={() => naarGym(8)}>{s.titel}</Sprong>
                    : s.postgame ? <a href="#postgame" className="underline decoration-knoop/45 decoration-[1.5px] hover:text-knoop">{s.titel}</a> : s.titel}</h2>
                  {!dicht && <p className="text-[14.5px] text-muted">{s.plek}</p>}
                  <p className="mt-1">{dicht ? s.spoiler : s.tekst}</p>
                  {open.length > 0 && <p className="mt-1.5 text-[14.5px]"><span className="text-muted">{s.gym ? 'Na de badge open: ' : 'Daarna open: '}</span>{open.map((l, j) => <Fragment key={l}><span className="whitespace-nowrap"><Sprong onClick={() => naarWild(l)}>{l}</Sprong>{j < open.length - 1 && ','}</span> </Fragment>)}</p>}
                  {!dicht && s.mons && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14.5px]">
                      <span className="text-muted">Daarna te vangen:</span>
                      {s.mons.map(m => <span key={m} className="inline-flex items-center gap-1.5"><MonSprite name={m} a={dexMap.get(m)?.[2]} size={40} /><Mon name={m} /></span>)}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {s.cap && <Pill tone="cap">cap {s.cap}</Pill>}
                  <label className="flex min-h-8 cursor-pointer items-center gap-2 text-[14.5px] font-semibold">
                    <input type="checkbox" checked={af} onChange={() => set(af ? i : i + 1)} className="size-5 accent-[var(--knoop)]" aria-label={`Gehaald: ${s.titel}`} />Gehaald
                  </label>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      {klaar > 0 && <button type="button" onClick={() => set(0)} className={cx(knopLijn, 'mt-8')}>Opnieuw beginnen</button>}
    </>
  )
}
