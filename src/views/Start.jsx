import { BASE, presetFilters, useData } from '../store.jsx'
import { Card, Mon, Pill, Section, Station, TC, TypeChip, tyc } from '../ui.jsx'
import { VolgendDoel, useVoortgang } from './Plan.jsx'

/* De gymlijn: koraal langs acht gyms, geel naar de League. Elke halte opent dat team. */
function Route() {
  const { routeRows } = useData()
  return (
    <ol className="m-0 flex list-none overflow-x-auto p-0 pb-3 pt-1 [scrollbar-width:thin]">
      {routeRows.map((r, i) => {
        const league = r[0] === 'League'
        return (
          <li key={r[0]} className="relative min-w-[112px] flex-1">
            <span aria-hidden className={'absolute top-[19px] h-1.5 ' + (i === 0 ? 'left-1/2 right-0' : league ? 'left-0 right-1/2' : 'inset-x-0')}
              style={{ background: league ? 'var(--line-naslag)' : 'var(--line-route)' }} />
            <a href="#gyms" onClick={() => presetFilters('gym', { sel: i })} className="press group flex flex-col items-center px-1.5 text-center no-underline">
              <Station line={league ? 'league' : 'route'} active={league} size={44}>{league ? 'L' : i + 1}</Station>
              <b className="mt-2 text-[15px] font-extrabold leading-tight group-hover:text-knoop group-hover:underline">{r[1]}</b>
              <small className="text-[13px] leading-snug text-muted">{league ? r[2] : r[3]}</small>
              <span className="mt-1.5"><Pill tone="cap">cap {r[5]}</Pill></span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}

/* Aantal Pokémon per type: de balk volgt de typekleur, elke balk heeft een eigen label en waarde. */
function TypeSpread() {
  const { D } = useData()
  const counts = Object.keys(TC).map(t => [t, D.dex.filter(r => r[2] === t || r[3] === t).length]).sort((a, b) => b[1] - a[1])
  const max = counts[0][1]
  return (
    <Card className="p-4">
      <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-1.5 p-0 sm:grid-cols-2">
        {counts.map(([t, n]) => (
          <li key={t}>
            <a href="#pokedex" onClick={() => presetFilters('dex', { t, q: '' })}
              className="grid grid-cols-[104px_1fr_32px] items-center gap-3 rounded-md px-1 py-0.5 no-underline hover:bg-soft" title={`${n} Pokémon met type ${t}`}>
              <TypeChip t={t} />
              <span className="h-2.5 rounded-r-[4px] bg-soft"><span className="block h-full rounded-r-[4px]" style={{ width: `${(n / max) * 100}%`, background: tyc(t) }} /></span>
              <b className="text-right text-sm tabular-nums">{n}</b>
            </a>
          </li>
        ))}
      </ul>
    </Card>
  )
}

const WAAR = [
  ['stappen', 'Stappenplan', 'Het verhaal op volgorde, met level cap en je eigen voortgang'],
  ['gyms', 'Gyms & League', 'Teams van alle 8 gymleiders, de Elite Four en de Champion, ook de rematches'],
  ['trainers', 'Trainers', 'Alle andere trainers per locatie, met items en moves'],
  ['extra', "Extra's", 'Waddeneilanden, cafés, verborgen trainers en duogevechten'],
  ['postgame', 'Na de League', 'Rematches, Mega Evolutie en de slotbaas'],
  ['kaart', 'Kaart', 'De hele wereld uit de game, met items op hun plek'],
  ['wild', 'Wilde Pokémon', 'Gras, surfen en vissen per locatie, met levels en kansen'],
  ['bijzonder', 'Bijzondere Pokémon', 'Dertien Pokémon op een vaste plek en de drie weervogels'],
  ['items', 'Items', 'Item balls, verstopte items, cadeaus en gymbeloningen'],
  ['winkels', 'Winkels', 'Wat elke Poké Mart verkoopt, en de BP-winkel'],
  ['pokedex', 'Pokédex', 'Types, stats en abilities van alle Pokémon die je kunt krijgen'],
  ['leersets', 'Leersets', 'Level-up moves per Pokémon'],
  ['tms', "TM's en HM's", 'Waar je ze krijgt'],
  ['moves', 'Moves', 'Type, kracht, nauwkeurigheid en PP'],
  ['abilities', 'Abilities', 'Uitleg van alle abilities'],
]
const HERO = [640, 1024, 1600, 2400]

export default function Start() {
  const { D, tips, jos, versie } = useData()
  const voortgang = useVoortgang()
  const trainers = new Set(D.trainers.map(r => r[11])).size
  const facts = [[D.dex.length, 'Pokémon'], [trainers, 'trainers'], [new Set(D.wild.map(r => r[1])).size, 'vangplekken'], [D.moves.length, 'moves']]
  return (
    <>
      <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <img src={`${BASE}img/titel-1024.webp`} srcSet={HERO.map(w => `${BASE}img/titel-${w}.webp ${w}w`).join(', ')}
          sizes="(min-width: 1024px) 56vw, 100vw" width="2752" height="1536" fetchPriority="high"
          alt="Titelscherm van Pokémon Overijssel Version: het logo boven een pixel-zonsondergang met een molen aan de rivier"
          className="pixel aspect-[2752/1536] w-full rounded-2xl bg-enamel object-cover" />
        <div className="max-lg:order-3">
          <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-[2.25rem]">Alles uit versie {versie} op één plek</h1>
          <p className="mt-3 max-w-[48ch] text-[1.125rem]">Teams, wilde Pokémon, items, winkels en de volledige Pokédex. Gemaakt om naast je emulator open te hebben.</p>
          <p className="mt-2 text-[15px] text-muted">Een game van Rody Damman. Gegevens uit de game zelf.</p>
          <dl className="mt-5 grid grid-cols-4 divide-x divide-line rounded-xl border border-line bg-card">
            {facts.map(([n, l]) => (
              <div key={l} className="flex flex-col-reverse px-3 py-2.5 max-sm:px-2">
                <dt className="mt-1 text-[13px] text-muted">{l}</dt>
                <dd className="text-[1.375rem] font-extrabold leading-none tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:col-span-2 max-lg:order-2">
          <Section title="De route langs acht gyms" text="Het level cap is het hoogste level tot de volgende badge. Kies een halte voor het team." className="max-lg:!mt-1" />
          <Route />
        </div>
      </section>

      <div className="mt-8"><VolgendDoel {...voortgang} link /></div>

      <Section title={`Nieuw in versie ${versie}`} />
      <ul className="m-0 grid list-none gap-x-10 p-0 md:grid-cols-2">
        {D.extra.nieuw.map(([kop, tekst, view]) => (
          <li key={kop} className="border-t border-line py-3.5">
            <h3 className="text-[1.125rem] font-extrabold"><a href={`#${view}`} className="underline decoration-knoop/45 decoration-[1.5px] hover:text-knoop hover:decoration-knoop">{kop}</a></h3>
            <p className="mt-0.5 max-w-[60ch]">{tekst}</p>
          </li>
        ))}
      </ul>
      <details className="mt-4 border-t border-line pt-3.5">
        <summary className="w-fit cursor-pointer font-semibold hover:text-knoop">Ook veranderd in {versie}</summary>
        <ul className="m-0 mt-2 max-w-[70ch] list-disc pl-5">{D.extra.ooknieuw.map(t => <li key={t} className="mt-1">{t}</li>)}</ul>
      </details>

      <Section title="Handig om te weten" />
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(290px,1fr))]">
        {tips.map(r => (
          <Card key={r[0]} className="px-4 py-3.5"><h3 className="mb-1 text-[1.125rem] font-extrabold">{r[0]}</h3><p className="text-[15px]">{r[1]}</p></Card>
        ))}
      </div>

      <Section title="Jos Bovenmars, trainingsteams" text="Kies een stat, versla het team en je Pokémon krijgen alleen die EV's." />
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
        {jos.map(r => (
          <Card key={r[0]} className="px-4 py-3.5">
            <h3 className="mb-2 text-[1.125rem] font-extrabold">{r[0]}</h3>
            <div className="flex flex-wrap gap-x-3 gap-y-1">{r[1].split(/,\s*/).map(n => <Mon key={n} name={n} className="font-medium" />)}</div>
          </Card>
        ))}
      </div>

      <Section title="Pokémon per type" text="Een Pokémon met twee types telt bij allebei mee. Klik een type voor de lijst." />
      <TypeSpread />

      <Section title="Wat staat waar" />
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
        {WAAR.map(([h, t, d]) => (
          <a key={h} href={`#${h}`} className="block rounded-xl border border-line bg-card px-4 py-3.5 no-underline transition-colors hover:border-knoop">
            <b className="block text-[1.125rem] font-extrabold">{t}</b><span className="text-[14.5px] text-muted">{d}</span>
          </a>
        ))}
      </div>
    </>
  )
}
