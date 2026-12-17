import { useState, type CSSProperties } from 'react'
import { useData } from '../data'
import { MONTHS, SEASONS, fmt, yearsOf } from '../stats'
import { Status, useYear } from '../ui'
import { CountUp, Meter, cascade } from '../motion'
import type { Result } from '../types'

type Agg = { km: number; elev: number; people: number }

// Сумма по набору месяцев одного года (времена года считаются внутри календарного года: зима = янв, фев, дек)
const aggregate = (rs: Result[], months: number[]): Agg => {
  const m = rs.filter((r) => months.includes(r.month))
  return {
    km: m.reduce((s, r) => s + r.km, 0),
    elev: m.reduce((s, r) => s + (r.elevation ?? 0), 0),
    people: new Set(m.filter((r) => r.km > 0).map((r) => r.memberId)).size,
  }
}

export function Stats() {
  const { members, results } = useData()
  const { year, select } = useYear(yearsOf(results))
  const [open, setOpen] = useState<string | null>(null)
  const rs = results.filter((r) => r.year === year)

  const byMonth = MONTHS.map((_, i) => aggregate(rs, [i + 1]))
  const bySeason = SEASONS.map((s) => ({ ...s, ...aggregate(rs, s.months) }))
  const totalKm = byMonth.reduce((s, m) => s + m.km, 0)
  const totalElev = byMonth.reduce((s, m) => s + m.elev, 0)
  const people = new Set(rs.filter((r) => r.km > 0).map((r) => r.memberId)).size
  const max = Math.max(1, ...byMonth.map((m) => m.km))

  // по участникам: в общей таблице только итоги за год, разбор по месяцам и временам года открывается по клику на имя
  const byPerson = members
    .map((member) => {
      const mine = rs.filter((r) => r.memberId === member.id)
      const months = MONTHS.map((_, i) => aggregate(mine, [i + 1]))
      return {
        member,
        km: months.reduce((s, v) => s + v.km, 0),
        elev: months.reduce((s, v) => s + v.elev, 0),
        months,
        seasons: SEASONS.map((s) => ({ ...s, ...aggregate(mine, s.months) })),
        active: months.filter((v) => v.km > 0).length,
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
          <div><b><CountUp value={totalKm} /></b><span>км проехал клуб</span></div>
          <div><b><CountUp value={totalElev} /></b><span>м набора высоты</span></div>
          <div><b><CountUp value={people} /></b><span>участников катались</span></div>
        </div>

        <h2 className="h3">Километры по месяцам</h2>
        <div className="chart" role="img" aria-label="Километры клуба по месяцам">
          {byMonth.map((m, i) => (
            <div key={i} className="col" style={{ ['--i' as string]: i } as CSSProperties}>
              <div className="track">
                <div className="barv" style={{ height: `${(m.km / max) * 100}%` }}>
                  <i className="fill" />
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

        <h2 className="h3">По временам года</h2>
        <p className="note">Времена года считаются внутри одного года {year}: зима — январь, февраль и декабрь {year}.</p>
        <div className="scroll">
          <table>
            <thead><tr><th className="l">Время года</th><th>Пробег, км</th><th>Набор, м</th><th>Участников</th></tr></thead>
            <tbody>
              {bySeason.map((s) => (
                <tr key={s.name}><td className="l">{s.name} <small>{s.hint}</small></td><td>{s.km ? fmt(s.km) : ''}</td><td>{s.elev ? fmt(s.elev) : ''}</td><td>{s.people || ''}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="h3">По участникам</h2>
        <p className="note">Все поездки за {year} год. Нажмите на имя, чтобы увидеть пробег по месяцам и временам года.</p>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>#</th><th className="l">Участник</th><th>Пробег, км</th><th>Набор, м</th><th>Месяцев</th></tr>
            </thead>
            <tbody>
              {byPerson.map((p, i) => {
                const isOpen = open === p.member.id
                return [
                  <tr key={p.member.id} className="casc" style={cascade(i)}>
                    <td>{i + 1}</td>
                    <td className="l">
                      <button type="button" className="who" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.member.id)}>{p.member.name}</button>
                    </td>
                    <td className="pts">{fmt(p.km)}<Meter part={p.km / (byPerson[0]?.km || 1)} /></td>
                    <td>{fmt(p.elev)}</td>
                    <td>{p.active}</td>
                  </tr>,
                  isOpen && (
                    <tr key={`${p.member.id}-d`} className="detail">
                      <td colSpan={5}>
                        <div className="detailgrid">
                          <div>
                            <h4>По месяцам, {year}</h4>
                            <table>
                              <thead><tr><th className="l">Месяц</th><th>Пробег, км</th><th>Набор, м</th></tr></thead>
                              <tbody>
                                {p.months.map((m, mi) => m.km || m.elev ? (
                                  <tr key={mi}><td className="l">{MONTHS[mi]}</td><td>{fmt(m.km)}</td><td>{fmt(m.elev)}</td></tr>
                                ) : null)}
                              </tbody>
                            </table>
                          </div>
                          <div>
                            <h4>По временам года, {year}</h4>
                            <table>
                              <thead><tr><th className="l">Время года</th><th>Пробег, км</th><th>Набор, м</th></tr></thead>
                              <tbody>
                                {p.seasons.map((s) => (
                                  <tr key={s.name}><td className="l">{s.name} <small>{s.hint}</small></td><td>{s.km ? fmt(s.km) : ''}</td><td>{s.elev ? fmt(s.elev) : ''}</td></tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ),
                ]
              })}
            </tbody>
          </table>
        </div>
      </Status>
    </main>
  )
}
