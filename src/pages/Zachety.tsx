import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useData } from '../data'
import { regulation } from '../regulation'
import { MONTHS, fmt, points, standings, yearsOf } from '../stats'

const SIDE = [
  { to: '/zachety', label: 'Регламент', end: true },
  { to: '/zachety/rating', label: 'Рейтинг' },
  { to: '/zachety/interim', label: 'Промежуточные итоги' },
  { to: '/zachety/year', label: 'Итоги года' },
]

export function Zachety() {
  return (
    <div className="layout">
      <aside className="side">
        <h2>Зачеты</h2>
        {SIDE.map((s) => <NavLink key={s.to} to={s.to} end={s.end}>{s.label}</NavLink>)}
      </aside>
      <div className="content">
        <h1 className="title">Зачеты</h1>
        <p className="sub">Клубный конкурс на весь год</p>
        <Outlet />
      </div>
    </div>
  )
}

function useYear() {
  const { results } = useData()
  const years = yearsOf(results)
  const [picked, setPicked] = useState<number | null>(null)
  const year = picked ?? years[0] ?? new Date().getFullYear()
  const select = (
    <label className="period">
      Текущий период:
      <select value={year} onChange={(e) => setPicked(Number(e.target.value))}>
        {(years.length ? years : [year]).map((y) => <option key={y} value={y}>Январь – Декабрь {y}</option>)}
      </select>
    </label>
  )
  return { year, select }
}

function Status({ children }: { children?: React.ReactNode }) {
  const { loading, error } = useData()
  if (loading) return <p>Загрузка…</p>
  if (error) return <p className="err">Не удалось загрузить данные: {error}</p>
  return <>{children}</>
}

export function RegulationPage() {
  return (
    <>
      <h2 className="tag">Регламент</h2>
      <p><b>{regulation.intro}</b></p>
      <p>{regulation.lead}</p>
      <ul className="rules">{regulation.rules.map((r) => <li key={r}>{r}</li>)}</ul>
    </>
  )
}

const MEDAL = ['🥇', '🥈', '🥉']

export function RatingPage() {
  const { members, results } = useData()
  const { year, select } = useYear()
  const rows = standings(members, results, year)
  return (
    <>
      <div className="bar"><h2 className="tag">Рейтинг</h2>{select}</div>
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

export function InterimPage() {
  const { members, results } = useData()
  const { year, select } = useYear()
  const rows = standings(members, results, year)
  const cell = (id: string, m: number) => {
    const rs = results.filter((r) => r.memberId === id && r.year === year && r.month === m)
    return rs.length ? fmt(rs.reduce((s, r) => s + points(r), 0)) : '—'
  }
  return (
    <>
      <div className="bar"><h2 className="tag">Промежуточные итоги</h2>{select}</div>
      <Status>
        <p className="note">Очки по месяцам.</p>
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

export function YearPage() {
  const { members, results } = useData()
  const thisYear = new Date().getFullYear()
  const years = yearsOf(results).filter((y) => y < thisYear)
  return (
    <>
      <h2 className="tag">Итоги года</h2>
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
    </>
  )
}
