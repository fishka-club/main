import { races, rides, type Race } from '../events'

const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const parts = (iso: string) => ({ d: Number(iso.slice(8, 10)), m: Number(iso.slice(5, 7)) - 1 })

function DateBox({ r }: { r: Race }) {
  const a = parts(r.date)
  const b = r.dateEnd ? parts(r.dateEnd) : null
  return (
    <div className="datebox" aria-label={`${a.d} ${MON[a.m]}${b ? `–${b.d} ${MON[b.m]}` : ''}`}>
      <b>{b ? `${a.d}–${b.d}` : a.d}</b>
      <span>{MON[a.m]}</span>
    </div>
  )
}

export function Events() {
  const today = new Date().toISOString().slice(0, 10)
  return (
    <main className="page wide">
      <h1 className="title">Мероприятия</h1>
      <p className="sub">Выезды и гонки 2027</p>

      <h2 className="h3">{rides.title}</h2>
      <div className="ride">
        <p><b>{rides.when}.</b> {rides.text}</p>
        {rides.groupUrl && <a className="btn" href={rides.groupUrl} target="_blank" rel="noopener noreferrer">Открыть группу</a>}
      </div>

      <h2 className="h3">Гонки</h2>
      <ul className="races">
        {races.map((r) => (
          <li key={r.name} className={(r.dateEnd ?? r.date) < today ? 'past' : ''}>
            <DateBox r={r} />
            <div className="rinfo">
              <h3>{r.name}</h3>
              <p>{r.place}</p>
              {r.distances && <p className="dist">Дистанции: {r.distances}</p>}
              {r.kind && <p className="kind">{r.kind}</p>}
              <a href={r.url} target="_blank" rel="noopener noreferrer">Подробности и регистрация ↗</a>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
