import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { useData } from '../data'
import { Icon } from '../icons'
import { sections, type Block } from '../content'
import { MONTHS, fmt, points, standings, yearsOf } from '../stats'
import { virusStandings, virusYears } from '../virus'

export function Zachety() {
  const { pathname } = useLocation()
  // на очень узких экранах подменю может прокручиваться: показываем активный пункт
  useEffect(() => {
    document.querySelector('.side a.active')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [pathname])
  return (
    <div className="layout">
      <aside className="side">
        <h2>Зачеты</h2>
        {sections.map((s) => (
          <NavLink key={s.key} to={`/zachety/${s.key}`}><Icon name={s.icon} />{s.title}</NavLink>
        ))}
      </aside>
      <div className="content"><Outlet /></div>
    </div>
  )
}

export function SectionLayout() {
  const { section } = useParams()
  const s = sections.find((x) => x.key === section)
  if (!s) return <Navigate to="/zachety/rating" replace />
  return (
    <>
      <h1 className="title">{s.title}</h1>
      <p className="sub">{s.subtitle}</p>
      <div className="tabs">
        {s.tabs.map((t) => <NavLink key={t.key} to={`/zachety/${s.key}/${t.key}`}>{t.label}</NavLink>)}
      </div>
      <Outlet />
    </>
  )
}

const VIEWS: Record<string, Record<string, () => ReactNode>> = {
  rating: { regulation: () => <Text k="rating" f="regulation" />, table: RatingTable, months: Months, years: Years },
  covidbike: { regulation: () => <Text k="covidbike" f="regulation" />, table: CovidTable, info: () => <Text k="covidbike" f="info" /> },
  badges: { regulation: () => <Text k="badges" f="regulation" />, table: BadgesTable, info: () => <Text k="badges" f="info" /> },
}

export function TabPage() {
  const { section = '', tab = '' } = useParams()
  const View = VIEWS[section]?.[tab]
  if (!View) return <Navigate to={`/zachety/${section}/regulation`} replace />
  return <View />
}

function Text({ k, f }: { k: string; f: 'regulation' | 'info' }) {
  const blocks: Block[] = sections.find((s) => s.key === k)![f]
  return (
    <div className="text">
      {blocks.map((b, i) => Array.isArray(b)
        ? <ul key={i}>{b.map((x) => <li key={x}>{x}</li>)}</ul>
        : <p key={i}>{b}</p>)}
    </div>
  )
}

function useYear(years: number[]) {
  const [picked, setPicked] = useState<number | null>(null)
  const year = picked ?? years[0] ?? new Date().getFullYear()
  const select = (
    <label className="period">
      Период:
      <select value={year} onChange={(e) => setPicked(Number(e.target.value))}>
        {(years.length ? years : [year]).map((y) => <option key={y} value={y}>Январь – Декабрь {y}</option>)}
      </select>
    </label>
  )
  return { year, select }
}

function Status({ children }: { children?: ReactNode }) {
  const { loading, error } = useData()
  if (loading) return <p>Загрузка…</p>
  if (error) return <p className="err">Не удалось загрузить данные: {error}</p>
  return <>{children}</>
}

const MEDAL = ['🥇', '🥈', '🥉']

function RatingTable() {
  const { members, results } = useData()
  const { year, select } = useYear(yearsOf(results))
  const rows = standings(members, results, year)
  return (
    <>
      <div className="bar">{select}</div>
      <Status>
        {rows.length === 0 ? <p>За этот период результатов пока нет.</p> : (
          <div className="scroll">
            <table>
              <thead><tr><th>#</th><th></th><th className="l">Участник</th><th>Пробег, км</th><th>Набор, м</th><th>Очки</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.member.id}>
                    <td>{i + 1}</td><td>{MEDAL[i] ?? ''}</td><td className="l">{r.member.name}</td>
                    <td>{fmt(r.km)}</td><td>{fmt(r.elevation)}</td><td className="pts">{fmt(r.points)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Status>
    </>
  )
}

function Months() {
  const { members, results } = useData()
  const { year, select } = useYear(yearsOf(results))
  const rows = standings(members, results, year)
  const cell = (id: string, m: number) => {
    const rs = results.filter((r) => r.memberId === id && r.year === year && r.month === m)
    return rs.length ? fmt(rs.reduce((s, r) => s + points(r), 0)) : '—'
  }
  return (
    <>
      <div className="bar">{select}<span className="note">Очки по месяцам</span></div>
      <Status>
        <div className="scroll">
          <table className="matrix">
            <thead><tr><th className="l">Участник</th>{MONTHS.map((m) => <th key={m}>{m}</th>)}<th>Всего</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.member.id}>
                  <td className="l">{r.member.name}</td>
                  {MONTHS.map((_, i) => <td key={i}>{cell(r.member.id, i + 1)}</td>)}
                  <td className="pts">{fmt(r.points)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>
    </>
  )
}

function Years() {
  const { members, results } = useData()
  const thisYear = new Date().getFullYear()
  const years = yearsOf(results).filter((y) => y < thisYear)
  return (
    <Status>
      {years.length === 0 ? <p>Итоги появятся после завершения первого сезона.</p> : years.map((y) => (
        <section key={y} className="podium">
          <h3>{y}</h3>
          <ol>
            {standings(members, results, y).slice(0, 3).map((r, i) => (
              <li key={r.member.id}><span>{MEDAL[i]}</span> {r.member.name}<b>{fmt(r.points)}</b></li>
            ))}
          </ol>
        </section>
      ))}
    </Status>
  )
}

const dm = (iso: string) => iso.slice(8, 10) + '.' + iso.slice(5, 7)

function CovidTable() {
  const { members, transfers, vaccines } = useData()
  const { year, select } = useYear(virusYears(transfers))
  const rows = virusStandings(members, transfers, vaccines, year)
  const name = (id?: string | null) => members.find((m) => m.id === id)?.name ?? '—'
  const log = transfers.filter((t) => t.date.startsWith(String(year))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10)
  const carriers = rows.filter((r) => r.carrier).map((r) => r.member.name)
  return (
    <>
      <div className="bar">{select}{carriers.length > 0 && <span className="carrier">Сейчас значок у: <b>{carriers.join(', ')}</b></span>}</div>
      <Status>
        {rows.length === 0 ? <p>В этом сезоне значок ещё не выдавали.</p> : (
          <div className="scroll">
            <table>
              <thead><tr><th>#</th><th className="l">Участник</th><th>Дней болел</th><th>Заразил</th><th>Макс. здоров, дн</th><th>Вакцин</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.member.id}>
                    <td>{i + 1}</td>
                    <td className="l">{r.member.name}{r.carrier && ' 🦠'}</td>
                    <td className="pts">{r.sickDays}</td><td>{r.infected}</td><td>{r.maxHealthy}</td><td>{r.vaccines}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {log.length > 0 && (
          <>
            <h3 className="h3">Последние передачи</h3>
            <ul className="log">
              {log.map((t, i) => <li key={i}><span>{dm(t.date)}</span> {t.from ? name(t.from) : 'выдача значка'} → <b>{name(t.to)}</b></li>)}
            </ul>
          </>
        )}
      </Status>
    </>
  )
}

function BadgesTable() {
  const { members, badges } = useData()
  const rows = members
    .map((m) => ({ m, list: badges.filter((b) => b.memberId === m.id).map((b) => b.badge) }))
    .filter((r) => r.list.length)
    .sort((a, b) => b.list.length - a.list.length || a.m.name.localeCompare(b.m.name, 'ru'))
  return (
    <Status>
      {rows.length === 0 ? <p>Значки пока никому не выданы.</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th className="l">Участник</th><th className="l">Значки</th><th>Всего</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.m.id}>
                  <td className="l">{r.m.name}</td>
                  <td className="l">{r.list.map((b, i) => <span key={i} className="chip">{b}</span>)}</td>
                  <td className="pts">{r.list.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Status>
  )
}
