import { useData } from '../data'
import { MONTHS, fmt, yearsOf } from '../stats'
import { Status, useYear } from '../ui'

export function Stats() {
  const { members, results } = useData()
  const { year, select } = useYear(yearsOf(results))
  const rs = results.filter((r) => r.year === year)

  const byMonth = MONTHS.map((_, i) => {
    const m = rs.filter((r) => r.month === i + 1)
    return {
      km: m.reduce((s, r) => s + r.km, 0),
      elev: m.reduce((s, r) => s + (r.elevation ?? 0), 0),
      people: new Set(m.filter((r) => r.km > 0).map((r) => r.memberId)).size,
    }
  })
  const totalKm = byMonth.reduce((s, m) => s + m.km, 0)
  const totalElev = byMonth.reduce((s, m) => s + m.elev, 0)
  const people = new Set(rs.filter((r) => r.km > 0).map((r) => r.memberId)).size
  const max = Math.max(1, ...byMonth.map((m) => m.km))

  // по участникам: пробег и набор за год (все поездки) и пробег по месяцам
  const byPerson = members
    .map((member) => {
      const mine = rs.filter((r) => r.memberId === member.id)
      const months = MONTHS.map((_, i) => mine.filter((r) => r.month === i + 1).reduce((s, r) => s + r.km, 0))
      return {
        member,
        km: months.reduce((s, v) => s + v, 0),
        elev: mine.reduce((s, r) => s + (r.elevation ?? 0), 0),
        months,
        active: months.filter((v) => v > 0).length,
      }
    })
    .filter((p) => p.km > 0 || p.elev > 0)
    .sort((a, b) => b.km - a.km || a.member.name.localeCompare(b.member.name, 'ru'))

  return (
    <main className="page wide">
      <h1 className="title">Статистика клуба</h1>
      <p className="sub">Общие километры и набор высоты</p>
      <div className="bar">{select}</div>
      <Status>
        <div className="cards">
          <div><b>{fmt(totalKm)}</b><span>км проехал клуб</span></div>
          <div><b>{fmt(totalElev)}</b><span>м набора высоты</span></div>
          <div><b>{people}</b><span>участников катались</span></div>
        </div>

        <h2 className="h3">Километры по месяцам</h2>
        <div className="chart" role="img" aria-label="Километры клуба по месяцам">
          {byMonth.map((m, i) => (
            <div key={i} className="col">
              <div className="track">
                <div className="barv" style={{ height: `${(m.km / max) * 100}%` }}>
                  {m.km > 0 && <span className="val">{fmt(m.km)}</span>}
                </div>
              </div>
              <span className="mon">{MONTHS[i]}</span>
            </div>
          ))}
        </div>

        <div className="scroll">
          <table>
            <thead><tr><th className="l">Месяц</th><th>Пробег, км</th><th>Набор, м</th><th>Участников</th></tr></thead>
            <tbody>
              {byMonth.map((m, i) => m.km || m.elev ? (
                <tr key={i}><td className="l">{MONTHS[i]}</td><td>{fmt(m.km)}</td><td>{fmt(m.elev)}</td><td>{m.people}</td></tr>
              ) : null)}
            </tbody>
          </table>
        </div>

        <h2 className="h3">По участникам</h2>
        <p className="note">Все поездки за {year} год. Справа пробег по месяцам, км.</p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>#</th><th className="l">Участник</th><th>Пробег, км</th><th>Набор, м</th><th>Месяцев</th>
                {MONTHS.map((m) => <th key={m} className="mcol">{m}</th>)}
              </tr>
            </thead>
            <tbody>
              {byPerson.map((p, i) => (
                <tr key={p.member.id}>
                  <td>{i + 1}</td>
                  <td className="l">{p.member.name}</td>
                  <td className="pts">{fmt(p.km)}</td>
                  <td>{fmt(p.elev)}</td>
                  <td>{p.active}</td>
                  {p.months.map((v, mi) => <td key={mi} className="mcol">{v ? fmt(v) : ''}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>
    </main>
  )
}
