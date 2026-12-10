import { useData } from '../data'
import { Status, useYear } from '../ui'

const surname = (full: string) => full.trim().split(/\s+/)[0]
const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export function Awards() {
  const { members, races, badges, results } = useData()
  const years = [...new Set([...races.map((r) => r.year), ...results.map((r) => r.year)])].sort((a, b) => b - a)
  const { year, select } = useYear(years)
  const rows = members
    .map((m) => ({
      name: m.name,
      races: races.filter((r) => r.memberId === m.id && r.year === year).sort((a, b) => a.date.localeCompare(b.date)),
      badges: badges.filter((b) => b.memberId === m.id && (!b.date || b.date.startsWith(String(year)))).map((b) => b.badge),
    }))
    .filter((r) => r.races.length || r.badges.length)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  return (
    <main className="page">
      <h1 className="title">Награды</h1>
      <div className="bar">{select}</div>
      <Status>
        {rows.length === 0 ? <p>Наград за этот период пока нет.</p> : (
          <div className="scroll">
            <table>
              <thead><tr><th className="l">Участник</th><th className="l">Место в гонках</th><th className="l">Значки</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name}>
                    <td className="l">{surname(r.name)}</td>
                    <td className="l">{r.races.length ? r.races.map((x) => <span key={x.date + x.stage} className="chip">{MEDAL[x.place] ?? ''} {x.stage}: {x.place} место</span>) : '—'}</td>
                    <td className="l">{r.badges.length ? r.badges.map((b) => <span key={b} className="chip">{b}</span>) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Status>
    </main>
  )
}
